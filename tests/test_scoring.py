import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from socpipeline.abuseipdb import AbuseIPDBResult
from socpipeline.scoring import TICKET_THRESHOLD_SCORE, Severity, score_alert
from socpipeline.virustotal import VirusTotalResult


def test_no_enrichment_yields_info_severity():
    result = score_alert()
    assert result.score == 0
    assert result.severity == Severity.INFO
    assert result.should_create_ticket is False


def test_hash_not_found_and_ip_not_found_yields_info():
    vt = VirusTotalResult(file_hash="deadbeef", found=False)
    abuse = AbuseIPDBResult(ip_address="1.2.3.4", found=False)
    result = score_alert(vt, abuse)
    assert result.score == 0
    assert result.severity == Severity.INFO


def test_vt_only_alert_caps_at_high_not_critical():
    # A single source (VirusTotal alone) tops out at 60 malicious-points +
    # 10 suspicious-points = 70, which is HIGH, not CRITICAL — CRITICAL
    # requires corroboration from a second signal (e.g. AbuseIPDB too).
    vt = VirusTotalResult(file_hash="abc123", found=True, malicious=20, suspicious=10, harmless=10)
    result = score_alert(vt_result=vt)
    assert result.score == 70
    assert result.severity == Severity.HIGH
    assert result.should_create_ticket is True


def test_combined_signals_reach_critical():
    vt = VirusTotalResult(file_hash="abc123", found=True, malicious=20, harmless=10)
    abuse = AbuseIPDBResult(ip_address="185.220.101.45", found=True, abuse_confidence_score=100, is_tor=True)
    result = score_alert(vt_result=vt, abuse_result=abuse)
    assert result.score == 100  # 60 (VT capped) + 50 (abuse) + 10 (tor), capped at 100
    assert result.severity == Severity.CRITICAL


def test_abuseipdb_score_weighted_at_half():
    abuse = AbuseIPDBResult(ip_address="185.220.101.45", found=True, abuse_confidence_score=80, total_reports=200)
    result = score_alert(abuse_result=abuse)
    assert result.score == 40
    assert result.severity == Severity.MEDIUM


def test_tor_exit_node_adds_ten_points():
    abuse = AbuseIPDBResult(ip_address="185.220.101.45", found=True, abuse_confidence_score=0, is_tor=True)
    result = score_alert(abuse_result=abuse)
    assert result.score == 10
    assert any("Tor" in reason for reason in result.reasons)


def test_ticket_threshold_boundary():
    abuse = AbuseIPDBResult(
        ip_address="1.2.3.4", found=True, abuse_confidence_score=round(TICKET_THRESHOLD_SCORE / 0.5)
    )
    result = score_alert(abuse_result=abuse)
    assert result.score == TICKET_THRESHOLD_SCORE
    assert result.should_create_ticket is True


def test_enrichment_error_is_not_a_clean_verdict():
    vt = VirusTotalResult(file_hash="abc123", found=False, error="VirusTotal returned HTTP 429")
    result = score_alert(vt_result=vt)
    assert result.score == 0
    assert result.enrichment_failed is True
    assert result.should_create_ticket is True
    assert result.jira_priority == "Medium"
    assert any("VirusTotal returned HTTP 429" in reason for reason in result.reasons)
    assert not any("No indicators" in reason for reason in result.reasons)


def test_not_found_without_error_stays_suppressed():
    vt = VirusTotalResult(file_hash="abc123", found=False)  # HTTP 404: genuinely unknown
    result = score_alert(vt_result=vt)
    assert result.enrichment_failed is False
    assert result.should_create_ticket is False


def test_partial_failure_keeps_surviving_evidence_and_priority():
    vt = VirusTotalResult(file_hash="abc123", found=False, error="timed out")
    abuse = AbuseIPDBResult(ip_address="1.2.3.4", found=True, abuse_confidence_score=100, is_tor=True)
    result = score_alert(vt_result=vt, abuse_result=abuse)
    assert result.score == 60
    assert result.severity == Severity.HIGH
    assert result.jira_priority == "High"  # real evidence outranks the failure default
    assert result.enrichment_failed is True


def test_score_stays_within_documented_range():
    # Defence in depth: even a hand-built result with impossible values
    # cannot push the score below 0 (suppressed INFO) or above 100.
    vt = VirusTotalResult(file_hash="abc123", found=True, malicious=-100, suspicious=-5)
    abuse = AbuseIPDBResult(ip_address="1.2.3.4", found=True, abuse_confidence_score=-100)
    assert score_alert(vt_result=vt, abuse_result=abuse).score == 0
    abuse_high = AbuseIPDBResult(ip_address="1.2.3.4", found=True, abuse_confidence_score=10_000, is_tor=True)
    assert score_alert(abuse_result=abuse_high).score == 60
