# An Allowlist, Not a Blocklist: How soc-incident-response-pipeline Decides What Leaves Your Laptop

*Draft for Medium. Companion metadata: [`2026-11-29-soc-incident-response-pipeline.meta.md`](2026-11-29-soc-incident-response-pipeline.meta.md). Social copy: [`2026-11-29-soc-incident-response-pipeline-social.md`](2026-11-29-soc-incident-response-pipeline-social.md). Images: `docs/blogs/images/2026-11-29-*.png`.*

![An allowlist, not a blocklist, for alerts: file_hash and src_ip kept, user and host tokenized, command_line dropped entirely](images/2026-11-29-hero.png)

## TL;DR

Forty-four days with no human commit to [soc-incident-response-pipeline](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline)'s `main`, and this week's four Dependabot PRs are the same kind of thing last week's post already covered, so instead of repeating that, I went deep on a piece every prior post has mentioned in passing and none has actually explained: `cli.py --redact`, the allowlist that decides what a SOC alert looks like before you paste it into a bug report, a shared corpus, or a public issue. It is not a blocklist that tries to spot and strip secrets. It is the opposite design: nothing survives unless it is named, so a field nobody thought to block — a command line, a registry value — gets dropped by default instead of leaked by default.

## What it is

- Automates a SOC analyst's first ten minutes on an alert: Splunk detects, VirusTotal and AbuseIPDB enrich, a transparent 0-100 rubric scores it, and anything at 40 or above gets a Jira ticket with the evidence attached.
- Ships three interchangeable ways to run the same logic — a Python package and CLI, an importable n8n workflow, and a FastAPI backend behind a React dashboard — all installable with one `docker compose up`.
- Scores severity with roughly forty lines of readable arithmetic instead of a model, because alert fields are attacker-controlled strings and handing a model the escalation decision hands the attacker a vote on whether anyone looks at the event.
- Ships `cli.py --redact`, built in the same PR as the fail-closed scoring fix and the calibration harness (#35, Oct 9): pseudonymise an alert's identifiers before it leaves your environment.

## Why it matters

Most redaction tooling is a blocklist dressed up as a feature: scan for things that look like secrets, strip the ones the pattern catches, ship the rest. That design fails exactly where it matters, because the things SOC alerts actually carry — a `command_line` with `--password hunter2` tacked on the end, a registry value holding an API token — do not share one regex-friendly shape. [`redact.py`](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline/blob/main/src/socpipeline/redact.py) inverts the default instead: `SAFE_FIELDS` is a closed set of field names known to be harmless, plus two more sets for fields that get pseudonymised rather than passed through. Anything not named in any of those sets is silently absent from the output — a key the author never anticipated does not get a chance to leak, it just never shows up.

That inversion has a real cost, and the module's own docstring says so rather than hiding it: a legitimate field the maintainer forgot to allowlist also disappears, same as a dangerous one. For a SOC pipeline that is the correct trade — a dropped field makes an alert slightly less complete, a leaked credential in a shared corpus is a different category of problem.

The other deliberate choice is what counts as an indicator versus what counts as internal data. `file_hash` and a *public* IP survive unchanged, because they are the actual threat indicators already sent to VirusTotal and AbuseIPDB, and stripping them would make the redacted copy useless for the review it is meant to support. A *private* IP, a username, and a hostname are not indicators of compromise, so those get a keyed HMAC token instead: `_token(kind, value, salt)` hashes `f"{kind}:{value}"` with `hmac.new(salt, ..., hashlib.sha256)`, truncated to ten hex characters. The same salt produces the same token for the same value every time, so a whole corpus stays internally consistent — two alerts naming the same host still show the same `host-xxxxxxxxxx` token — without the token being reversible without that salt.

## Install

No Docker needed for this path:

```bash
pip install -r requirements-dev.txt
cp .env.example .env   # fill in VT_API_KEY, ABUSEIPDB_API_KEY, JIRA_*, or leave blank for --dry-run
```

`--redact` is listed in `python cli.py --help`, checked against the real output rather than guessed:

```
--redact            Pseudonymise users, hosts and private IPs in the output
                     so it is safe to share (salt from REDACT_SALT, or random
                     per run). Unknown alert fields are dropped.
```

Run it for real, with a fixed salt so the tokens are reproducible across runs instead of random per invocation:

```bash
REDACT_SALT=$(python3 -c "print('a'*64)") python cli.py --alert examples/sample_splunk_alert.json --dry-run --redact
```

```
Rule:      Suspicious Outbound Connection Following Malicious File Write
Host/User: host-35f7a3cd02 / user-b27d8aea6c
Score:     0/100  (INFO)
[dry-run] Would create Jira ticket: [INFO, ENRICHMENT FAILED] Suspicious Outbound Connection Following Malicious File Write — host-35f7a3cd02
```

The would-be Jira ticket text is redacted too, not just the alert fields — `redact_result()` scrubs the ticket summary and description by substituting every value `redact_alert()` replaced, so the same token lands in both places and the original hostname appears in neither.

Full test suite, run just now against unchanged `main` (still `d4df8bf`, same commit as last week):

```bash
pytest tests/ -v   # 33 passed
ruff check .        # All checks passed!
```

## How it works

![Four field types, four rules: SAFE_FIELDS pass through, user/host get an HMAC token, IPs split on public vs private, everything else is dropped](images/2026-11-29-allowlist-flow.png)

Every key in the alert dict hits exactly one of four branches in [`redact_alert()`](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline/blob/main/src/socpipeline/redact.py):

```python
SAFE_FIELDS = frozenset({"rule_name", "search_name", "_time", "sourcetype", "index", "file_hash", "process_name"})
PSEUDONYMISED_FIELDS = {"user": "user", "host": "host"}
IP_FIELDS = ("src_ip", "dest_ip")
```

`SAFE_FIELDS` pass straight through. `PSEUDONYMISED_FIELDS` always get tokenized, no exceptions. `IP_FIELDS` branch on `ipaddress.ip_address(value).is_global`: a routable public address is kept as-is because it is the AbuseIPDB lookup key, a private one is tokenized because `10.12.4.18` tells you about your network, not the attacker. `file_path` gets a regex substitution that finds the profile-directory segment (`\Users\<name>` or `/home/<name>`) and replaces just that name with the same token `PSEUDONYMISED_FIELDS` would produce for that user — which is why `redacted["user"] in redacted["file_path"]` is a real, enforced test, not a coincidence. Anything matching none of the four branches is simply not copied into the output dict.

I reran that behavior just now with two fields the bundled sample alert does not have, to check the allowlist actually does the work rather than some unlisted exception list:

![Real run: command_line and registry_value added to the sample alert, both dropped entirely, neither "hunter2" nor the embedded API token present anywhere in the redacted output](images/2026-11-29-redaction-demo.png)

```python
alert["command_line"] = "powershell.exe -enc JABzAD0A... --user admin --password hunter2"
alert["registry_value"] = "HKCU\\Software\\Keys\\api_token=sk-live-abc123"
redacted, _ = redact_alert(alert, salt)
# "command_line" not in redacted and "registry_value" not in redacted
# "hunter2" not in json.dumps(redacted)
# "sk-live-abc123" not in json.dumps(redacted)
```

Both fields vanish, and both secrets are absent from the serialized output — not masked, just not there. That is the allowlist doing its job on inputs it was never specifically told about, which is the point of building it this way instead of as a blocklist that needs a new pattern for every new way a secret can show up.

![Run just now against unchanged main: 33 tests passed overall, 6 of them in test_redact.py, ruff clean, and 4 new Dependabot PRs opened today](images/2026-11-29-test-stats.png)

`tests/test_redact.py` has six cases, all passing: identifiers replaced and indicators kept, unknown fields dropped by default, tokens stable per salt and different across salts, the user token matching the one embedded in the file path, an empty salt rejected outright (an unkeyed hash is trivially brute-forceable, so the function raises instead), and a full pipeline result's ticket text scrubbed end to end. Thirty-three tests pass overall, the same count as every post since Oct 9, because nothing in `src/` has changed since Oct 16.

## Known limitations

From the README, still true and unrelated to this week's focus: the VirusTotal term saturates at ten engines, scoring uses absolute detection counts rather than ratios, there is no behavioural axis, there is no enrichment caching or backoff, and the n8n webhook accepts unauthenticated POSTs by default unless put behind a shared secret.

Specific to `--redact`: it is an allowlist of field *names*, not of value *shapes*, so a field on the allowlist that happens to contain something it should not (a `rule_name` someone edited to include a hostname) still passes through unchanged — this reduces exposure, it does not certify an alert as safe to publish. Without `REDACT_SALT` set, the CLI falls back to a random per-run salt and warns that tokens will not match across runs, correct behavior but easy to miss if you are piping output and not reading stderr. The ten-character HMAC truncation could theoretically collide in a large enough corpus, though for this use case (readability, not cryptographic identity) that is a lesser concern than the first two.

## Contributing

Repo: [soc-incident-response-pipeline](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline). A concrete next step on this piece: the allowlists are small and easy to extend — a `command_line` field could get a narrower, field-specific scrubber (strip flags, keep the binary name) instead of being dropped wholesale. Past that, the README's own ranked list still stands, led by a real labelled alert corpus to replace the eleven synthetic cases the calibration harness grades against.

---

Repo: https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline · Issues and PRs welcome.
