import sys
from pathlib import Path
from unittest.mock import MagicMock, patch

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from socpipeline.virustotal import check_file_hash


def test_missing_api_key_returns_error_without_network_call():
    result = check_file_hash("deadbeef", api_key=None)
    assert result.found is False
    assert "VT_API_KEY" in result.error


@patch("socpipeline.virustotal.requests.get")
def test_known_malicious_hash(mock_get):
    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.json.return_value = {
        "data": {
            "attributes": {
                "last_analysis_stats": {"malicious": 58, "suspicious": 2, "harmless": 10, "undetected": 4},
                "reputation": -40,
                "type_description": "Win32 EXE",
            }
        }
    }
    mock_get.return_value = mock_response

    result = check_file_hash("275a021bbfb6489e54d471899f7db9d1663fc695ec2fe2a2c4538aabf651fd0f", api_key="fake-key")

    assert result.found is True
    assert result.malicious == 58
    assert result.total_engines == 74


@patch("socpipeline.virustotal.requests.get")
def test_unknown_hash_returns_not_found(mock_get):
    mock_response = MagicMock()
    mock_response.status_code = 404
    mock_get.return_value = mock_response

    result = check_file_hash("0" * 64, api_key="fake-key")

    assert result.found is False
    assert result.error is None


@patch("socpipeline.virustotal.requests.get")
def test_non_digest_hash_never_reaches_the_api(mock_get):
    # The hash comes from an untrusted alert and lands in the URL path.
    result = check_file_hash("../../users/me", api_key="test-key")
    assert result.found is False
    assert "not an MD5/SHA1/SHA256" in result.error
    mock_get.assert_not_called()


@patch("socpipeline.virustotal.requests.get")
def test_malformed_payload_is_an_error_not_a_clean_verdict(mock_get):
    for payload in (
        ["not", "a", "dict"],
        {"data": {"attributes": {"last_analysis_stats": {"malicious": "58"}}}},
        {"data": {"attributes": {"last_analysis_stats": {"malicious": -100}}}},
        {"data": {"attributes": {"last_analysis_stats": {"malicious": True}}}},
        {},
        {"data": None},
        {"data": []},
        {"data": {"attributes": {}}},
        {"data": {"attributes": {"last_analysis_stats": {}}}},
        {"data": {"attributes": {"last_analysis_stats": {"malicious": 0, "suspicious": 0}}}},
    ):
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = payload
        mock_get.return_value = mock_response
        result = check_file_hash("a" * 64, api_key="test-key")
        assert result.found is False
        assert "malformed" in result.error


@patch("socpipeline.virustotal.requests.get")
def test_invalid_json_is_an_error_not_a_crash(mock_get):
    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.json.side_effect = ValueError("no json")
    mock_get.return_value = mock_response
    result = check_file_hash("a" * 64, api_key="test-key")
    assert result.found is False
    assert "invalid JSON" in result.error
