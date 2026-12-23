import sys
from pathlib import Path
from unittest.mock import MagicMock, patch

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from socpipeline.abuseipdb import check_ip


def test_missing_api_key_returns_error_without_network_call():
    result = check_ip("1.2.3.4", api_key=None)
    assert result.found is False
    assert "ABUSEIPDB_API_KEY" in result.error


@patch("socpipeline.abuseipdb.requests.get")
def test_known_abusive_ip(mock_get):
    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.json.return_value = {
        "data": {
            "abuseConfidenceScore": 92,
            "totalReports": 341,
            "countryCode": "RO",
            "isp": "Example Hosting SRL",
            "isTor": True,
        }
    }
    mock_get.return_value = mock_response

    result = check_ip("185.220.101.45", api_key="fake-key")

    assert result.found is True
    assert result.abuse_confidence_score == 92
    assert result.is_tor is True


@patch("socpipeline.abuseipdb.requests.get")
def test_http_error_surfaces_as_not_found(mock_get):
    mock_response = MagicMock()
    mock_response.status_code = 429
    mock_get.return_value = mock_response

    result = check_ip("1.2.3.4", api_key="fake-key")

    assert result.found is False
    assert "429" in result.error


@patch("socpipeline.abuseipdb.requests.get")
def test_invalid_ip_never_reaches_the_api(mock_get):
    for bad in ("not-an-ip", 16909060, True):
        result = check_ip(bad, api_key="test-key")
        assert result.found is False
        assert "not a valid IP" in result.error
    mock_get.assert_not_called()


@patch("socpipeline.abuseipdb.requests.get")
def test_malformed_payload_is_an_error_not_a_clean_verdict(mock_get):
    for payload in (
        ["not", "a", "dict"],
        {"data": {"abuseConfidenceScore": -100}},
        {"data": {"abuseConfidenceScore": 101}},
        {"data": {"abuseConfidenceScore": "92"}},
        {"data": {"abuseConfidenceScore": 92, "isTor": "yes"}},
        {},
        {"data": None},
        {"data": {}},
        {"data": {"totalReports": 3}},
    ):
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = payload
        mock_get.return_value = mock_response
        result = check_ip("1.2.3.4", api_key="test-key")
        assert result.found is False
        assert "malformed" in result.error


@patch("socpipeline.abuseipdb.requests.get")
def test_invalid_json_is_an_error_not_a_crash(mock_get):
    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.json.side_effect = ValueError("no json")
    mock_get.return_value = mock_response
    result = check_ip("1.2.3.4", api_key="test-key")
    assert result.found is False
    assert "invalid JSON" in result.error
