# Metadata for the 2026-11-29 post

## Inputs used

| Field | Value |
|---|---|
| Repo / branch | `Mangesh-Bhattacharya/soc-incident-response-pipeline` / `main` (`d4df8bf`, unchanged since 2026-10-16) |
| Audience | Security engineers, SOC automation builders, people evaluating the repo's redaction/privacy posture before sharing alert data |
| Tone | Technical, direct |
| Length | About 1,510 words (by `wc -w`) |
| Focus | Deep dive on `cli.py --redact` / `src/socpipeline/redact.py`, an allowlist-based pseudonymisation tool mentioned in passing in the 2026-10-11 and 2026-11-08 posts but never covered on its own. Chosen because `main` has had zero human commits for 44 days and this week's only real activity (4 new Dependabot PRs, opened 2026-11-29) is the same category of change the 2026-11-22 post already covered in depth. |
| Real numbers / output used | `pytest tests/ -v` → 33 passed (6 in `test_redact.py`); `ruff check .` → all checks passed; `python cli.py --help` (real `--redact` flag text); `python cli.py --alert examples/sample_splunk_alert.json --dry-run --redact` with `REDACT_SALT` fixed → real tokens (`host-35f7a3cd02`, `user-b27d8aea6c`, `ip-83cda6ffe5`); a standalone script importing `redact_alert` directly, adding `command_line` and `registry_value` fields with embedded secrets, confirming both fields are dropped and neither secret string appears in the serialized output; PR #85 (`httpx`) and PR #88 (`vite`) checked via the GitHub API for `created_at` to confirm this week's Dependabot batch is genuinely new (both created 2026-11-29T18:2x, base `d4df8bf`) |
| Prior posts checked to avoid overlap | 2026-10-09/10/11 (fail-closed fix, Claude skill, weekly roundup), 2026-10-18 (blog-agent workflow meta-post, PR #46, still open), 2026-11-08 (calibration harness deep dive), 2026-11-22 (Dependabot/CI machinery deep dive). All four `blog/weekly-*` branches confirmed via `git ls-remote`. |

## Title variants

1. An Allowlist, Not a Blocklist: How soc-incident-response-pipeline Decides What Leaves Your Laptop (primary)
2. What `--redact` Actually Keeps: A Field-Level Allowlist for SOC Alerts
3. Dropped by Default, Not Leaked by Default: Inside the Pipeline's Redaction Tool

**Tags:** cybersecurity, soc, privacy, python, incident-response

**Excerpt:** A deep dive on `cli.py --redact`, the allowlist-based pseudonymisation tool in soc-incident-response-pipeline: why it drops unknown fields by default instead of trying to pattern-match secrets, how it decides what counts as a threat indicator versus internal data, and a real demonstration that a credential-bearing field nobody allowlisted never makes it into the output.

## Images (rendered, committed under `docs/blogs/images/`)

| File | Placement | Caption | Alt text |
|---|---|---|---|
| `2026-11-29-hero.png` | Below the title, before TL;DR | An allowlist, not a blocklist, for alerts: file_hash and src_ip kept, user and host tokenized, command_line dropped entirely. | Dark hero graphic with the title "An allowlist, not a blocklist, for alerts," field-name chips color-coded kept/tokenized/dropped, and a shield labeled SAFE_FIELDS plus HMAC tokens keyed to REDACT_SALT. |
| `2026-11-29-allowlist-flow.png` | In "How it works", above the field-type code block | Four field types, four rules: SAFE_FIELDS pass through, user/host get an HMAC token, IPs split on public vs private, everything else is dropped. | Flow diagram: an "alert dict" box branching into five labeled outcomes (SAFE_FIELDS, PSEUDONYMISED_FIELDS, IP_FIELDS, file_path, anything else), each annotated with its real handling rule. |
| `2026-11-29-redaction-demo.png` | In "How it works", after the Python demo snippet | Real run: command_line and registry_value added to the sample alert, both dropped entirely, neither "hunter2" nor the embedded API token present anywhere in the redacted output. | Field-by-field before/after table for the bundled sample alert plus two injected secret-bearing fields, with two result tiles confirming both secrets are absent from the output. |
| `2026-11-29-test-stats.png` | In "How it works", last image | Run just now against unchanged main: 33 tests passed overall, 6 of them in test_redact.py, ruff clean, and 4 new Dependabot PRs opened today. | Four stat tiles (33 passed, 6 passed, ruff clean, 4 new PRs) plus the exact command line used and a note about the random-salt fallback. |

Source for all four: `docs/blogs/images/src/2026-11-29-cards.html`, rendered with `scripts/render_blog_graphics_2026-11-29.py` (Playwright + the preinstalled Chromium at `/opt/pw-browsers/chromium`, via `CHROMIUM_PATH`), following the pattern in `scripts/render_blog_graphics.py`. Each was screenshotted at its own SVG element id and re-viewed with an image read before committing; the hero's legend row and the flow diagram's title/arrow overlap were both caught that way and fixed before the final render.

## Where to post

| Channel | Notes |
|---|---|
| LinkedIn | Full post text works as-is; lead with the TL;DR framing (zero commits, so a deep dive on an unexplored piece). Post the hero image as the preview card. |
| X / Bluesky | Use the thread in the companion `-social.md` file; first post is the hook (allowlist vs blocklist), not the full TL;DR. |
| Hacker News (Show HN) | Title as "Show HN: An allowlist-based redaction tool for SOC alerts (drops unknown fields by default)". Check [HN's Show HN guidelines](https://news.ycombinator.com/showhn.html) first — this is the fifth post about the same repo in about seven weeks, so weigh a new Show HN against commenting on a prior thread if one is still active. |
| r/netsec, r/cybersecurity, r/blueteamsec | Check each subreddit's self-promotion rules before posting. Lead with the allowlist-vs-blocklist design decision, not "I wrote a blog post" — r/netsec in particular wants the technical content up front. |
| Claude / Anthropic developer community | Lower priority this week — this post is about the redaction module, not the Claude skill (PR #37, already merged and covered in the Oct 10/11 posts), so only post if the thread is specifically about handling sensitive data in agent-run tools. |
| n8n community forum | Skip this week; the redaction tool is Python-CLI-specific and has no n8n equivalent node, so it is tangential to that community. |

## Reader comment reply templates

**"Why not just use a secrets-scanning tool like gitleaks or truffleHog instead?"**
> Those are blocklists: they ship with patterns for known secret shapes (AWS keys, API token formats) and get better over time as new patterns are added. `redact.py` solves a narrower, different problem — a SOC alert's fields are closed and known ahead of time, so an allowlist of field *names* is a stronger guarantee than a blocklist of value *shapes* for this specific use case. I'd still run a secrets scanner over anything before it leaves the building; this isn't a replacement for one.

**"What happens if I add a new enrichment field and forget to allowlist it?"**
> It silently disappears from `--redact` output, which is the safe failure direction, but it does mean a contributor could lose a legitimate field without an error telling them why. That's a real gap — a one-line "N field(s) dropped: [...]" line on `--redact` would close it, and would be a reasonable first PR.

**"Does `--redact` protect me if I just paste raw alert JSON into ChatGPT or another model instead of a bug report?"**
> The mechanism is identical whatever the destination — anything not on the allowlist is gone before it leaves the function, regardless of where the redacted JSON ends up next. But I'd still treat "I ran `--redact`" as a lower bar than "I reviewed what I'm about to paste," especially for a field on the allowlist that happens to contain something it shouldn't.

## Publishing

No Medium integration token is configured in this repository, so this is a draft file only. Paste it into Medium's editor or import it from a gist. Medium's own API for new integration tokens is no longer issued to new applications, so a publishing script (attempted once, in PR #36, never merged) would need to confirm current availability before relying on it.
