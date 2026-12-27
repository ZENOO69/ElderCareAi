from concurrent.futures import ThreadPoolExecutor
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.extension_router import ExtensionSandboxState, create_extension_router


def _build_client() -> tuple[TestClient, ExtensionSandboxState]:
    state = ExtensionSandboxState()
    router, _ = create_extension_router(state)
    api = FastAPI()
    api.include_router(router)
    return TestClient(api), state


def test_simultaneous_invite_redemption_race_allows_only_one() -> None:
    client, _ = _build_client()

    def try_redeem(uid: str) -> int:
        res = client.post(
            "/api/v1/ext/invites/redeem",
            headers={"x-ext-uid": uid},
            json={"code": "SHARMA-JOIN-2026", "member_name": f"Joiner {uid}"},
        )
        return res.status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(try_redeem, ["uid-racer-1", "uid-racer-2"]))

    assert sorted(results) == [201, 409]
    expired = client.post(
        "/api/v1/ext/invites/redeem",
        headers={"x-ext-uid": "uid-racer-3"},
        json={"code": "EXPIRED-CODE-2025", "member_name": "Late User"},
    )
    assert expired.status_code == 410


def test_scoped_caretaker_sees_only_assigned_tasks_and_denied_medical_card() -> None:
    client, _ = _build_client()
    ct_headers = {"x-ext-actor-id": "ct-a1", "x-ext-uid": "uid-syn-ct-a1"}
    tasks_res = client.get("/api/v1/ext/families/fam-a-sharma/tasks", headers=ct_headers)
    assert tasks_res.status_code == 200
    tasks = tasks_res.json()
    assert len(tasks) == 1
    assert tasks[0]["task_id"] == "ext-task-a2"

    med_res = client.get("/api/v1/ext/families/fam-a-sharma/medical-cards/elder-a1", headers=ct_headers)
    assert med_res.status_code == 403

    vitals_res = client.get("/api/v1/ext/families/fam-a-sharma/vitals/clinical-summary", headers=ct_headers)
    assert vitals_res.status_code == 403


def test_concurrent_dose_confirmation_applies_stock_effect_once_and_skips_never_deducts() -> None:
    client, state = _build_client()
    cg_headers = {"x-ext-actor-id": "cg-a1", "x-ext-uid": "uid-syn-cg-a1"}
    occ_id = "med-a1-morning__2026-12-27__morning__v1__Asia-Kolkata"

    def send_confirm(op_id: str) -> dict:
        res = client.post(
            f"/api/v1/ext/families/fam-a-sharma/medicines/occurrences/{occ_id}/confirm",
            headers=cg_headers,
            json={"operation_id": op_id, "expected_schedule_version": 1, "outcome": "taken"},
        )
        assert res.status_code == 200
        return res.json()

    with ThreadPoolExecutor(max_workers=2) as pool:
        outcomes = list(pool.map(send_confirm, ["op-device-a", "op-device-b"]))

    assert state.medicines["med-a1-morning"]["stock_units"] == 11
    assert sorted(o["idempotent_replay"] for o in outcomes) == [False, True]

    overwrite_attempt = client.post(
        f"/api/v1/ext/families/fam-a-sharma/medicines/occurrences/{occ_id}/confirm",
        headers=cg_headers,
        json={"operation_id": "op-overwrite", "expected_schedule_version": 1, "outcome": "skipped"},
    )
    assert overwrite_attempt.status_code == 409

    evening_occ = "med-a1-evening__2026-12-27__evening__v1__Asia-Kolkata"
    skip_res = client.post(
        f"/api/v1/ext/families/fam-a-sharma/medicines/occurrences/{evening_occ}/confirm",
        headers=cg_headers,
        json={"operation_id": "op-skip-evening", "expected_schedule_version": 1, "outcome": "skipped"},
    )
    assert skip_res.status_code == 200
    assert state.medicines["med-a1-evening"]["stock_units"] == 3


def test_v8_aes256_gcm_backup_export_key_rotation_tamper_rejection_and_isolated_restore() -> None:
    client, state = _build_client()
    cg_headers = {"x-ext-actor-id": "cg-a1", "x-ext-uid": "uid-syn-cg-a1"}

    exp = client.post("/api/v1/ext/families/fam-a-sharma/backup/export", headers=cg_headers)
    assert exp.status_code == 200
    bundle = exp.json()
    assert bundle["algorithm"] == "AES-256-GCM+HKDF-SHA256"

    state.key_manager.rotate_key("ext-k2")
    restored = client.post(
        "/api/v1/ext/families/fam-a-sharma/backup/restore-isolated",
        headers=cg_headers,
        json=bundle,
    )
    assert restored.status_code == 200
    assert restored.json()["sha256_verified"] is True
    assert restored.json()["data"]["medical_card_count"] == 1

    tampered = dict(bundle)
    tampered["ciphertext_b64"] = "AAAA" + bundle["ciphertext_b64"][4:]
    bad_restore = client.post(
        "/api/v1/ext/families/fam-a-sharma/backup/restore-isolated",
        headers=cg_headers,
        json=tampered,
    )
    assert bad_restore.status_code == 403

    family_b_headers = {"x-ext-actor-id": "cg-b1", "x-ext-uid": "uid-syn-cg-b1"}
    cross_restore = client.post(
        "/api/v1/ext/families/fam-b-deshmukh/backup/restore-isolated",
        headers=family_b_headers,
        json=bundle,
    )
    assert cross_restore.status_code == 403


def test_v2_v3_v4_v5_incident_arrival_places_errors_checkin_idempotency_and_revocation() -> None:
    client, _ = _build_client()
    cg1 = {"x-ext-actor-id": "cg-a1", "x-ext-uid": "uid-syn-cg-a1"}
    cg2 = {"x-ext-actor-id": "cg-a2", "x-ext-uid": "uid-syn-cg-a2"}
    family_b = {"x-ext-actor-id": "cg-b1", "x-ext-uid": "uid-syn-cg-b1"}

    assert client.post("/api/v1/ext/families/fam-a-sharma/incidents/inc-a1/respond", headers=cg1, json={"action": "i_am_coming", "eta_minutes": 8}).status_code == 200
    assert client.post("/api/v1/ext/families/fam-a-sharma/incidents/inc-a1/respond", headers=cg2, json={"action": "i_am_coming", "eta_minutes": 15}).status_code == 200
    missed = client.post("/api/v1/ext/families/fam-a-sharma/incidents/inc-a1/respond", headers=cg1, json={"action": "missed_arrival"})
    assert missed.status_code == 200
    assert missed.json()["follow_up_reopened_count"] == 1
    assert len(missed.json()["responders"]) == 2
    assert client.post("/api/v1/ext/families/fam-a-sharma/incidents/inc-a1/respond", headers=cg1, json={"action": "resolve"}).status_code == 200
    assert client.post("/api/v1/ext/families/fam-a-sharma/incidents/inc-a1/respond", headers=cg2, json={"action": "i_am_coming"}).status_code == 409

    assert client.get("/api/v1/ext/families/fam-a-sharma/places/nearby?sim_error=quota_exceeded", headers=cg1).status_code == 429
    assert client.get("/api/v1/ext/families/fam-a-sharma/places/nearby?sim_error=disabled_api", headers=cg1).status_code == 503
    fallback = client.get("/api/v1/ext/families/fam-a-sharma/places/nearby?sim_error=denied_location", headers=cg1)
    assert fallback.status_code == 200
    assert fallback.json()["fallback_only"] is True

    first_chk = client.post("/api/v1/ext/families/fam-a-sharma/check-ins/due?elder_id=elder-a1&local_date=2026-12-27", headers=cg1)
    second_chk = client.post("/api/v1/ext/families/fam-a-sharma/check-ins/due?elder_id=elder-a1&local_date=2026-12-27", headers=cg1)
    assert first_chk.json()["created"] is True
    assert second_chk.json()["created"] is False

    client.post(
        "/api/v1/ext/families/fam-a-sharma/vitals",
        headers=cg1,
        json={"elder_id": "elder-a1", "bp_systolic": 180, "bp_diastolic": 110, "heart_rate_bpm": 120, "spo2_percent": 89, "origin": "simulated", "consented": False},
    )
    clinical = client.get("/api/v1/ext/families/fam-a-sharma/vitals/clinical-summary", headers=cg1).json()
    assert clinical == []

    assert client.get("/api/v1/ext/families/fam-a-sharma/medical-cards/elder-a1", headers=family_b).status_code == 403
    assert client.post("/api/v1/ext/families/fam-a-sharma/medical-cards/elder-a1/revoke", headers=cg1).status_code == 200
    assert client.get("/api/v1/ext/families/fam-a-sharma/medical-cards/elder-a1", headers=cg1).status_code == 403
