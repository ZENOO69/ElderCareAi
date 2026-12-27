from __future__ import annotations

from datetime import datetime
import threading
from typing import Any, Literal
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, Field

from app.extension_crypto import (
    BackupKeyManager,
    create_aes256_backup,
    restore_aes256_backup_isolated,
)


class ExtActor(BaseModel):
    uid: str
    member_id: str
    family_id: str
    role: Literal["older_adult", "caregiver", "caretaker"]
    active: bool = True
    consent_scopes: set[str] = Field(default_factory=set)


class DoseConfirmRequest(BaseModel):
    operation_id: str = Field(min_length=4, max_length=120)
    expected_schedule_version: int = Field(ge=1)
    outcome: Literal["taken", "skipped"]


class InviteRedeemRequest(BaseModel):
    code: str = Field(min_length=4, max_length=64)
    member_name: str = Field(min_length=2, max_length=100)


class VitalCreateRequest(BaseModel):
    elder_id: str
    bp_systolic: int = Field(ge=50, le=260)
    bp_diastolic: int = Field(ge=30, le=180)
    heart_rate_bpm: int = Field(ge=25, le=240)
    spo2_percent: int = Field(ge=50, le=100)
    origin: Literal["manual", "imported", "wearable", "simulated"] = "manual"
    consented: bool = True


class IncidentResponseRequest(BaseModel):
    action: Literal["seen", "acknowledge", "i_am_coming", "arrived_reported", "missed_arrival", "resolve"]
    eta_minutes: int | None = Field(default=None, ge=1, le=240)


class ExtensionSandboxState:
    def __init__(self) -> None:
        self.lock = threading.Lock()
        self.key_manager = BackupKeyManager()
        self.members: dict[str, ExtActor] = {
            "cg-a1": ExtActor(
                uid="uid-syn-cg-a1",
                member_id="cg-a1",
                family_id="fam-a-sharma",
                role="caregiver",
                consent_scopes={
                    "view_schedule",
                    "manage_tasks",
                    "view_medical_card",
                    "edit_medical_card",
                    "manage_stock",
                    "export_backup",
                },
            ),
            "cg-a2": ExtActor(
                uid="uid-syn-cg-a2",
                member_id="cg-a2",
                family_id="fam-a-sharma",
                role="caregiver",
                consent_scopes={"view_schedule", "manage_tasks", "view_medical_card", "manage_stock"},
            ),
            "elder-a1": ExtActor(
                uid="uid-syn-elder-a1",
                member_id="elder-a1",
                family_id="fam-a-sharma",
                role="older_adult",
                consent_scopes={"view_schedule"},
            ),
            "ct-a1": ExtActor(
                uid="uid-syn-ct-a1",
                member_id="ct-a1",
                family_id="fam-a-sharma",
                role="caretaker",
                consent_scopes={"view_schedule", "manage_tasks"},
            ),
            "cg-b1": ExtActor(
                uid="uid-syn-cg-b1",
                member_id="cg-b1",
                family_id="fam-b-deshmukh",
                role="caregiver",
                consent_scopes={"view_schedule", "manage_tasks", "view_medical_card", "export_backup"},
            ),
        }
        self.invites: dict[str, dict[str, Any]] = {
            "SHARMA-JOIN-2026": {
                "family_id": "fam-a-sharma",
                "role": "caregiver",
                "expires_at": "2026-12-28T23:59:59+05:30",
                "status": "active",
                "redeemed_by": None,
            },
            "EXPIRED-CODE-2025": {
                "family_id": "fam-a-sharma",
                "role": "caregiver",
                "expires_at": "2025-12-20T00:00:00+05:30",
                "status": "expired",
                "redeemed_by": None,
            },
        }
        self.medicines: dict[str, dict[str, Any]] = {
            "med-a1-morning": {
                "medicine_id": "med-a1-morning",
                "family_id": "fam-a-sharma",
                "elder_id": "elder-a1",
                "name": "Synthetic Vitamin D3",
                "stock_units": 12,
                "schedule_version": 1,
            },
            "med-a1-evening": {
                "medicine_id": "med-a1-evening",
                "family_id": "fam-a-sharma",
                "elder_id": "elder-a1",
                "name": "Synthetic Calcium Citrate",
                "stock_units": 3,
                "schedule_version": 1,
            },
        }
        self.occurrences: dict[str, dict[str, Any]] = {
            "med-a1-morning__2026-12-27__morning__v1__Asia-Kolkata": {
                "occurrence_id": "med-a1-morning__2026-12-27__morning__v1__Asia-Kolkata",
                "medicine_id": "med-a1-morning",
                "family_id": "fam-a-sharma",
                "elder_id": "elder-a1",
                "local_date": "2026-12-27",
                "time_zone": "Asia/Kolkata",
                "schedule_version": 1,
                "status": "scheduled",
                "stock_effect_applied": False,
                "operation_ids": [],
            },
            "med-a1-evening__2026-12-27__evening__v1__Asia-Kolkata": {
                "occurrence_id": "med-a1-evening__2026-12-27__evening__v1__Asia-Kolkata",
                "medicine_id": "med-a1-evening",
                "family_id": "fam-a-sharma",
                "elder_id": "elder-a1",
                "local_date": "2026-12-27",
                "time_zone": "Asia/Kolkata",
                "schedule_version": 1,
                "status": "scheduled",
                "stock_effect_applied": False,
                "operation_ids": [],
            },
        }
        self.medical_cards: dict[str, dict[str, Any]] = {
            "elder-a1": {
                "elder_id": "elder-a1",
                "family_id": "fam-a-sharma",
                "blood_group": "O+",
                "allergies": "Penicillin (synthetic)",
                "share_with_responders": True,
                "revoked": False,
            },
            "elder-b1": {
                "elder_id": "elder-b1",
                "family_id": "fam-b-deshmukh",
                "blood_group": "B+",
                "allergies": "Private Family B",
                "share_with_responders": False,
                "revoked": False,
            },
        }
        self.vitals: list[dict[str, Any]] = []
        self.incidents: dict[str, dict[str, Any]] = {
            "inc-a1": {
                "incident_id": "inc-a1",
                "family_id": "fam-a-sharma",
                "elder_id": "elder-a1",
                "status": "ACTIVE",
                "responders": [],
                "follow_up_reopened_count": 0,
                "timeline": ["Alert raised"],
            }
        }
        self.tasks: list[dict[str, Any]] = [
            {
                "task_id": "ext-task-a1",
                "family_id": "fam-a-sharma",
                "title": "Warm water stretch",
                "owner_id": "cg-a1",
                "version": 1,
                "status": "open",
            },
            {
                "task_id": "ext-task-a2",
                "family_id": "fam-a-sharma",
                "title": "Evening walk",
                "owner_id": "ct-a1",
                "version": 1,
                "status": "open",
            },
        ]
        self.check_ins: dict[str, dict[str, Any]] = {}


def create_extension_router(state: ExtensionSandboxState | None = None) -> tuple[APIRouter, ExtensionSandboxState]:
    store = state or ExtensionSandboxState()
    router = APIRouter(prefix="/api/v1/ext", tags=["accessible-extension"])

    def require_actor(
        x_ext_actor_id: str | None = Header(default=None),
        x_ext_uid: str | None = Header(default=None),
    ) -> ExtActor:
        if not x_ext_actor_id or not x_ext_uid:
            raise HTTPException(status_code=401, detail="Verified actor credentials required.")
        actor = store.members.get(x_ext_actor_id)
        if not actor or not actor.active or actor.uid != x_ext_uid:
            raise HTTPException(status_code=403, detail="Member access revoked or UID mismatch.")
        return actor

    @router.post("/invites/redeem", status_code=201)
    def redeem_invite(body: InviteRedeemRequest, x_ext_uid: str = Header(...)) -> dict[str, Any]:
        with store.lock:
            code = body.code.strip().upper()
            inv = store.invites.get(code)
            if not inv:
                raise HTTPException(status_code=404, detail="Invite code not found.")
            now_ist = datetime.now(ZoneInfo("Asia/Kolkata"))
            exp = datetime.fromisoformat(inv["expires_at"])
            if inv["status"] == "expired" or exp < now_ist:
                inv["status"] = "expired"
                raise HTTPException(status_code=410, detail="Invite code expired.")
            if inv["status"] == "redeemed":
                raise HTTPException(status_code=409, detail="Invite code already redeemed.")
            inv["status"] = "redeemed"
            inv["redeemed_by"] = x_ext_uid
            return {
                "redeemed": True,
                "family_id": inv["family_id"],
                "role": inv["role"],
                "member_name": body.member_name,
            }

    @router.get("/families/{family_id}/tasks")
    def list_scoped_tasks(family_id: str, actor: ExtActor = Depends(require_actor)) -> list[dict[str, Any]]:
        if actor.family_id != family_id:
            raise HTTPException(status_code=403, detail="Cross-family access denied.")
        family_tasks = [t for t in store.tasks if t["family_id"] == family_id]
        if actor.role == "caretaker":
            return [t for t in family_tasks if t["owner_id"] == actor.member_id]
        return family_tasks

    @router.get("/families/{family_id}/medical-cards/{elder_id}")
    def get_medical_card(
        family_id: str,
        elder_id: str,
        actor: ExtActor = Depends(require_actor),
    ) -> dict[str, Any]:
        if actor.family_id != family_id:
            raise HTTPException(status_code=403, detail="Cross-family access denied.")
        if actor.role == "caretaker" or "view_medical_card" not in actor.consent_scopes:
            raise HTTPException(status_code=403, detail="Assignment alone grants no full medical access.")
        card = store.medical_cards.get(elder_id)
        if not card or card["family_id"] != family_id or card["revoked"]:
            raise HTTPException(status_code=403, detail="Medical card unavailable or sharing revoked.")
        return card

    @router.post("/families/{family_id}/medical-cards/{elder_id}/revoke")
    def revoke_medical_card(
        family_id: str,
        elder_id: str,
        actor: ExtActor = Depends(require_actor),
    ) -> dict[str, Any]:
        if actor.family_id != family_id or actor.role != "caregiver":
            raise HTTPException(status_code=403, detail="Caregiver permission required.")
        card = store.medical_cards.get(elder_id)
        if not card or card["family_id"] != family_id:
            raise HTTPException(status_code=404, detail="Medical card not found.")
        card["revoked"] = True
        card["share_with_responders"] = False
        return {"revoked": True, "elder_id": elder_id}

    @router.post("/families/{family_id}/medicines/occurrences/{occurrence_id}/confirm")
    def confirm_occurrence(
        family_id: str,
        occurrence_id: str,
        body: DoseConfirmRequest,
        actor: ExtActor = Depends(require_actor),
    ) -> dict[str, Any]:
        if actor.family_id != family_id:
            raise HTTPException(status_code=403, detail="Cross-family access denied.")
        if actor.role == "caretaker":
            raise HTTPException(status_code=403, detail="Caretakers cannot modify medication records.")
        with store.lock:
            occ = store.occurrences.get(occurrence_id)
            if not occ or occ["family_id"] != family_id:
                raise HTTPException(status_code=404, detail="Scheduled occurrence not found.")
            med = store.medicines.get(occ["medicine_id"])
            if not med:
                raise HTTPException(status_code=404, detail="Medicine not found.")
            if occ["schedule_version"] != body.expected_schedule_version:
                raise HTTPException(status_code=409, detail="Schedule version mismatch.")
            if body.operation_id in occ["operation_ids"] or (occ["status"] == body.outcome and occ["status"] in {"taken", "skipped"}):
                return {"idempotent_replay": True, "occurrence": occ, "stock_units": med["stock_units"]}
            if occ["status"] == "taken" and body.outcome == "skipped":
                raise HTTPException(status_code=409, detail="Confirmed dose cannot be overwritten silently.")

            occ["status"] = body.outcome
            occ["operation_ids"].append(body.operation_id)
            if body.outcome == "taken" and not occ["stock_effect_applied"]:
                occ["stock_effect_applied"] = True
                if med["stock_units"] > 0:
                    med["stock_units"] -= 1
            return {"idempotent_replay": False, "occurrence": occ, "stock_units": med["stock_units"]}

    @router.post("/families/{family_id}/check-ins/due")
    def ensure_due_checkin(
        family_id: str,
        elder_id: str,
        local_date: str,
        actor: ExtActor = Depends(require_actor),
    ) -> dict[str, Any]:
        if actor.family_id != family_id:
            raise HTTPException(status_code=403, detail="Cross-family access denied.")
        with store.lock:
            key = f"{family_id}:{elder_id}:{local_date}"
            existing = store.check_ins.get(key)
            if existing:
                return {"created": False, "check_in": existing}
            record = {
                "check_in_id": f"chk-{elder_id}-{local_date}",
                "family_id": family_id,
                "elder_id": elder_id,
                "local_date": local_date,
                "status": "scheduled",
            }
            store.check_ins[key] = record
            return {"created": True, "check_in": record}

    @router.post("/families/{family_id}/incidents/{incident_id}/respond")
    def respond_incident(
        family_id: str,
        incident_id: str,
        body: IncidentResponseRequest,
        actor: ExtActor = Depends(require_actor),
    ) -> dict[str, Any]:
        if actor.family_id != family_id:
            raise HTTPException(status_code=403, detail="Cross-family access denied.")
        with store.lock:
            inc = store.incidents.get(incident_id)
            if not inc or inc["family_id"] != family_id:
                raise HTTPException(status_code=404, detail="Incident not found.")
            if inc["status"] in {"RESOLVED", "CANCELLED"}:
                raise HTTPException(status_code=409, detail="Delayed update cannot reopen resolved/cancelled incident.")
            if body.action == "i_am_coming":
                inc["status"] = "HELP_ON_THE_WAY"
                if not any(r["responder_id"] == actor.member_id for r in inc["responders"]):
                    inc["responders"].append({
                        "responder_id": actor.member_id,
                        "commitment": "i_am_coming",
                        "eta_minutes": body.eta_minutes or 10,
                        "is_lead": len(inc["responders"]) == 0,
                    })
                inc["timeline"].append(f"{actor.member_id} committed i_am_coming")
            elif body.action == "missed_arrival":
                inc["follow_up_reopened_count"] += 1
                inc["status"] = "ACKNOWLEDGED"
                inc["timeline"].append("Missed arrival reopened follow-up preserving existing responders")
            elif body.action == "resolve":
                if actor.role != "caregiver":
                    raise HTTPException(status_code=403, detail="Caregiver confirmation required to resolve.")
                inc["status"] = "RESOLVED"
                inc["timeline"].append(f"Resolved by {actor.member_id}")
            return inc

    @router.post("/families/{family_id}/vitals", status_code=201)
    def add_vital(family_id: str, body: VitalCreateRequest, actor: ExtActor = Depends(require_actor)) -> dict[str, Any]:
        if actor.family_id != family_id:
            raise HTTPException(status_code=403, detail="Cross-family access denied.")
        rec = body.model_dump()
        rec["family_id"] = family_id
        rec["actor_id"] = actor.member_id
        store.vitals.append(rec)
        return rec

    @router.get("/families/{family_id}/vitals/clinical-summary")
    def get_clinical_vitals(family_id: str, actor: ExtActor = Depends(require_actor)) -> list[dict[str, Any]]:
        if actor.family_id != family_id:
            raise HTTPException(status_code=403, detail="Cross-family access denied.")
        if actor.role == "caretaker":
            raise HTTPException(status_code=403, detail="Caretaker cannot read full vitals summary.")
        return [v for v in store.vitals if v["family_id"] == family_id and v["origin"] != "simulated"]

    @router.get("/families/{family_id}/places/nearby")
    def places_nearby(
        family_id: str,
        sim_error: Literal["none", "denied_location", "quota_exceeded", "disabled_api"] = "none",
        actor: ExtActor = Depends(require_actor),
    ) -> dict[str, Any]:
        if actor.family_id != family_id:
            raise HTTPException(status_code=403, detail="Cross-family access denied.")
        if sim_error == "quota_exceeded":
            raise HTTPException(status_code=429, detail="Places quota exceeded; manual SOS remains unblocked.")
        if sim_error == "disabled_api":
            raise HTTPException(status_code=503, detail="Places API disabled for key; use direct maps links.")
        if sim_error == "denied_location":
            return {"fallback_only": True, "facilities": ["Holy Family Hospital (Household fallback)", "Pali Clinic", "24x7 Asha Pharmacy"]}
        return {"fallback_only": False, "facilities": ["Holy Family Hospital", "Pali Clinic", "24x7 Asha Pharmacy"]}

    @router.post("/families/{family_id}/backup/export")
    def export_backup(family_id: str, actor: ExtActor = Depends(require_actor)) -> dict[str, Any]:
        if actor.family_id != family_id or actor.role != "caregiver" or "export_backup" not in actor.consent_scopes:
            raise HTTPException(status_code=403, detail="Backup export requires caregiver export_backup scope.")
        payload = {
            "tasks": [t for t in store.tasks if t["family_id"] == family_id],
            "medical_card_count": sum(1 for c in store.medical_cards.values() if c["family_id"] == family_id),
        }
        return create_aes256_backup(
            key_manager=store.key_manager,
            family_id=family_id,
            actor_id=actor.member_id,
            payload=payload,
        )

    @router.post("/families/{family_id}/backup/restore-isolated")
    def restore_backup(family_id: str, bundle: dict[str, Any], actor: ExtActor = Depends(require_actor)) -> dict[str, Any]:
        if actor.family_id != family_id or actor.role != "caregiver":
            raise HTTPException(status_code=403, detail="Caregiver permission required.")
        try:
            return restore_aes256_backup_isolated(
                key_manager=store.key_manager,
                expected_family_id=family_id,
                bundle=bundle,
            )
        except (PermissionError, ValueError, KeyError) as exc:
            raise HTTPException(status_code=403, detail=str(exc)) from exc

    return router, store
