# Social copy for the 2026-11-29 post

Medium URL: [MEDIUM_URL]

## LinkedIn

Most "redaction" tools are blocklists wearing a privacy label: scan for things that look like secrets, strip what the pattern catches, ship the rest. That fails exactly where it matters, because a command line with a password tacked on the end, or a registry value holding an API token, doesn't share one regex-friendly shape with anything else.

soc-incident-response-pipeline's `cli.py --redact` does the opposite. It's an allowlist, not a blocklist: a closed set of field names that are known-safe or get pseudonymised, and anything not on that list is silently dropped, not scanned, not partially masked. Dropped.

What that buys you, with real output this week:

- file_hash and a public IP survive untouched, because they're the actual threat indicators already going to VirusTotal and AbuseIPDB
- user, host, and a private IP get replaced with a keyed HMAC token, stable across a whole corpus so you can still correlate two alerts naming the same compromised host
- a field nobody thought to allowlist — I tried a command_line with a password in it and a registry value with a live-looking API token — just isn't in the output. Not masked. Absent.
- 33/33 tests still pass against main, unchanged for 44 days now, so this isn't new code, it's a piece of the project that's been running quietly since week one and never got its own writeup

Full technical breakdown, with the real allowlist logic and the actual dropped-field demo: [MEDIUM_URL]

Repo: https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline — issues and PRs welcome, especially a field-specific scrubber for command_line that keeps the binary name and drops the flags.

#cybersecurity #soc #python #privacy #incidentresponse

## X / Bluesky thread

1/ Most redaction tools are blocklists: scan for secret-shaped strings, strip what matches, ship the rest.

soc-incident-response-pipeline's `--redact` flag does the opposite. An allowlist of field names. Anything not named is dropped. Not masked. Gone.

2/ The allowlist has 4 rules:
- known-safe fields (file_hash, rule_name...) pass through
- user/host get a keyed HMAC token
- IPs: public kept (it's the indicator), private tokenized
- anything else: dropped, full stop

3/ Tried it myself: added a command_line with a password and a registry_value with a fake API token to a sample alert, then ran --redact.

Both fields: gone from the output.
"hunter2" in the result? False.
The token string? False.

4/ Why this matters for a SOC pipeline specifically: alert fields are attacker-influenced strings. A blocklist needs a new pattern for every new shape a secret can take. An allowlist needs nothing added to stay safe against a shape nobody's seen yet — it just doesn't ship unknown fields.

5/ Same salt in, same token out, every time — so a whole corpus of redacted alerts stays internally consistent. Two alerts naming the same host still show the same token. You can still correlate cases without ever seeing the real hostname.

6/ 33/33 tests still green, main unchanged for 44 days. This has been running since week one of the project and never got its own post until now.

Full writeup: [MEDIUM_URL]
Repo: https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline

Looking for a second pair of eyes on a field-specific command_line scrubber if anyone wants a first contribution. #infosec #opensource
