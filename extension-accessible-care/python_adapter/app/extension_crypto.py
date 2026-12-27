from __future__ import annotations

import base64
from dataclasses import dataclass
from datetime import datetime
import hashlib
import json
import os
from typing import Any
from zoneinfo import ZoneInfo

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF


@dataclass(frozen=True)
class BackupKeyRecord:
    key_id: str
    root_secret: bytes
    created_at_iso: str
    active: bool


class BackupKeyManager:
    def __init__(self, initial_key_id: str = "ext-k1", initial_secret: bytes | None = None) -> None:
        self._keys: dict[str, BackupKeyRecord] = {}
        root = initial_secret if initial_secret is not None else os.urandom(32)
        now_iso = datetime.now(ZoneInfo("Asia/Kolkata")).isoformat(timespec="seconds")
        self._keys[initial_key_id] = BackupKeyRecord(
            key_id=initial_key_id,
            root_secret=root,
            created_at_iso=now_iso,
            active=True,
        )
        self._active_key_id = initial_key_id

    @property
    def active_key_id(self) -> str:
        return self._active_key_id

    def rotate_key(self, new_key_id: str, new_secret: bytes | None = None) -> str:
        prev = self._keys.get(self._active_key_id)
        if prev:
            self._keys[self._active_key_id] = BackupKeyRecord(
                key_id=prev.key_id,
                root_secret=prev.root_secret,
                created_at_iso=prev.created_at_iso,
                active=False,
            )
        now_iso = datetime.now(ZoneInfo("Asia/Kolkata")).isoformat(timespec="seconds")
        self._keys[new_key_id] = BackupKeyRecord(
            key_id=new_key_id,
            root_secret=new_secret if new_secret is not None else os.urandom(32),
            created_at_iso=now_iso,
            active=True,
        )
        self._active_key_id = new_key_id
        return new_key_id

    def derive_family_aes256_key(self, key_id: str, family_id: str, salt: bytes) -> bytes:
        rec = self._keys.get(key_id)
        if not rec:
            raise KeyError(f"Unknown key_id: {key_id}")
        hkdf = HKDF(
            algorithm=hashes.SHA256(),
            length=32,
            salt=salt,
            info=f"caresetu-aes256-gcm-backup:{family_id}:{key_id}".encode("utf-8"),
        )
        return hkdf.derive(rec.root_secret)


def create_aes256_backup(
    *,
    key_manager: BackupKeyManager,
    family_id: str,
    actor_id: str,
    payload: dict[str, Any],
) -> dict[str, Any]:
    key_id = key_manager.active_key_id
    salt = os.urandom(16)
    nonce = os.urandom(12)
    aes_key = key_manager.derive_family_aes256_key(key_id, family_id, salt)

    created_at_iso = datetime.now(ZoneInfo("Asia/Kolkata")).isoformat(timespec="seconds")
    backup_id = f"bkp-{hashlib.sha256(nonce + family_id.encode('utf-8')).hexdigest()[:12]}"
    aad = f"{family_id}|{backup_id}|{key_id}|aes-256-gcm-v1".encode("utf-8")

    plaintext = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode("utf-8")
    ciphertext = AESGCM(aes_key).encrypt(nonce, plaintext, aad)
    plaintext_sha256 = hashlib.sha256(plaintext).hexdigest()

    return {
        "backup_id": backup_id,
        "algorithm": "AES-256-GCM+HKDF-SHA256",
        "key_id": key_id,
        "family_id": family_id,
        "exported_by": actor_id,
        "created_at_iso": created_at_iso,
        "salt_b64": base64.b64encode(salt).decode("ascii"),
        "nonce_b64": base64.b64encode(nonce).decode("ascii"),
        "ciphertext_b64": base64.b64encode(ciphertext).decode("ascii"),
        "plaintext_sha256": plaintext_sha256,
    }


def restore_aes256_backup_isolated(
    *,
    key_manager: BackupKeyManager,
    expected_family_id: str,
    bundle: dict[str, Any],
) -> dict[str, Any]:
    if bundle.get("family_id") != expected_family_id:
        raise PermissionError("Cross-family backup restore rejected.")
    if bundle.get("algorithm") != "AES-256-GCM+HKDF-SHA256":
        raise ValueError("Unsupported backup cipher suite.")

    key_id = str(bundle["key_id"])
    backup_id = str(bundle["backup_id"])
    salt = base64.b64decode(bundle["salt_b64"])
    nonce = base64.b64decode(bundle["nonce_b64"])
    ciphertext = base64.b64decode(bundle["ciphertext_b64"])
    aes_key = key_manager.derive_family_aes256_key(key_id, expected_family_id, salt)
    aad = f"{expected_family_id}|{backup_id}|{key_id}|aes-256-gcm-v1".encode("utf-8")

    try:
        plaintext = AESGCM(aes_key).decrypt(nonce, ciphertext, aad)
    except InvalidTag as exc:
        raise PermissionError("Backup authentication tag failed (tampered payload or wrong key).") from exc

    digest = hashlib.sha256(plaintext).hexdigest()
    if digest != bundle.get("plaintext_sha256"):
        raise PermissionError("Backup SHA-256 integrity mismatch.")

    restored = json.loads(plaintext.decode("utf-8"))
    return {
        "isolated_restore": True,
        "family_id": expected_family_id,
        "backup_id": backup_id,
        "key_id": key_id,
        "sha256_verified": True,
        "data": restored,
    }
