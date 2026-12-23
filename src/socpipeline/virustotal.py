"""VirusTotal file-hash reputation lookups (API v3)."""
from __future__ import annotations

import os
import re
from dataclasses import dataclass

import requests

VT_BASE_URL = "https://www.virustotal.com/api/v3/files"
REQUEST_TIMEOUT = 15
# MD5 (32), SHA1 (40) or SHA256 (64) hex only. The hash comes from an
# untrusted alert and is interpolated into the request URL path, so anything
# else (e.g. "../../users/me") must never reach the API with our key attached.
_HASH_RE = re.compile(r"(?:[0-9a-fA-F]{32}|[0-9a-fA-F]{40}|[0-9a-fA-F]{64})\Z")


def _is_count(value: object) -> bool:
    return isinstance(value, int) and not isinstance(value, bool) and value >= 0


@dataclass
class VirusTotalResult:
    file_hash: str
    found: bool
    malicious: int = 0
    suspicious: int = 0
    harmless: int = 0
    undetected: int = 0
    reputation: int = 0
    type_description: str | None = None
    error: str | None = None

    @property
    def total_engines(self) -> int:
        return self.malicious + self.suspicious + self.harmless + self.undetected

    def to_dict(self) -> dict:
        return {
            "file_hash": self.file_hash,
            "found": self.found,
            "malicious": self.malicious,
            "suspicious": self.suspicious,
            "harmless": self.harmless,
            "undetected": self.undetected,
            "reputation": self.reputation,
            "type_description": self.type_description,
            "error": self.error,
        }


def check_file_hash(file_hash: str, api_key: str | None = None) -> VirusTotalResult:
    """Look up a file hash (MD5/SHA1/SHA256) on VirusTotal.

    Requires the `VT_API_KEY` environment variable, or pass `api_key` explicitly.
    A hash VirusTotal has never seen returns `found=False` rather than raising.
    """
    api_key = api_key or os.environ.get("VT_API_KEY")
    if not api_key:
        return VirusTotalResult(file_hash=file_hash, found=False, error="VT_API_KEY not configured")
    if not isinstance(file_hash, str) or not _HASH_RE.fullmatch(file_hash):
        return VirusTotalResult(
            file_hash=file_hash, found=False, error="file_hash is not an MD5/SHA1/SHA256 hex digest"
        )

    try:
        response = requests.get(
            f"{VT_BASE_URL}/{file_hash}",
            headers={"x-apikey": api_key},
            timeout=REQUEST_TIMEOUT,
        )
    except requests.RequestException as exc:
        return VirusTotalResult(file_hash=file_hash, found=False, error=str(exc))

    if response.status_code == 404:
        return VirusTotalResult(file_hash=file_hash, found=False)
    if response.status_code != 200:
        return VirusTotalResult(
            file_hash=file_hash, found=False, error=f"VirusTotal returned HTTP {response.status_code}"
        )

    # A malformed 200 body is an enrichment failure, not a clean verdict:
    # return an error so scoring fails closed and a human sees the alert.
    try:
        body = response.json()
    except ValueError:
        return VirusTotalResult(file_hash=file_hash, found=False, error="VirusTotal returned invalid JSON")
    # Every level must be present and a dict: a missing or empty stats block
    # would otherwise default to zero detections, i.e. a silent clean verdict.
    data = body.get("data") if isinstance(body, dict) else None
    payload = data.get("attributes") if isinstance(data, dict) else None
    stats = payload.get("last_analysis_stats") if isinstance(payload, dict) else None
    count_keys = ("malicious", "suspicious", "harmless", "undetected")
    counts = [stats.get(name) for name in count_keys] if isinstance(stats, dict) else []
    reputation = payload.get("reputation", 0) if isinstance(payload, dict) else None
    type_description = payload.get("type_description") if isinstance(payload, dict) else None
    if (
        len(counts) != 4
        or not all(_is_count(count) for count in counts)
        or not (isinstance(reputation, int) and not isinstance(reputation, bool))
        or not (type_description is None or isinstance(type_description, str))
    ):
        return VirusTotalResult(file_hash=file_hash, found=False, error="VirusTotal returned a malformed payload")
    return VirusTotalResult(
        file_hash=file_hash,
        found=True,
        malicious=stats.get("malicious", 0),
        suspicious=stats.get("suspicious", 0),
        harmless=stats.get("harmless", 0),
        undetected=stats.get("undetected", 0),
        reputation=payload.get("reputation", 0),
        type_description=payload.get("type_description"),
    )
