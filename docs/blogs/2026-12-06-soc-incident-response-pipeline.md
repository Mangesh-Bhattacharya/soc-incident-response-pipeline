# This Week in soc-incident-response-pipeline: A Silent Docker Build Bug, a Badge That Lied, and a Dashboard Redesign

*Draft for Medium. Companion metadata: [`2026-12-06-soc-incident-response-pipeline.meta.md`](2026-12-06-soc-incident-response-pipeline.meta.md)*

![Dark hero graphic: Docker CI fixed, dashboard redesigned, a hardcoded badge now self-checking, with a shield-and-checkmark icon](images/2026-12-06-hero.png)

## TL;DR

A single merged PR this week fixed a Docker CI job that was quietly broken by a Node version one patch release below Vite 8's floor, repaired an nginx config bug that was silently dropping security headers off every static asset, and redesigned the triage dashboard end to end. Along the way it caught its own hardcoded test-count badge lying by fourteen tests, and added a test so that can never happen again — except the README's own count still says the old number. Repo: [soc-incident-response-pipeline](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline).

## What it is

[soc-incident-response-pipeline](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline) automates the first ten minutes of SOC alert triage: Splunk detects, VirusTotal and AbuseIPDB enrich, a transparent 0-100 rubric scores, and only alerts that clear the bar get a Jira ticket with the evidence already attached. It ships three interchangeable ways to run the same logic (a Python package and CLI, an importable n8n workflow, and a FastAPI backend behind a React dashboard), all installable with one `docker compose up`.

This week's single PR (#90, "Fix docker CI and redesign the dashboard") touched 29 files, 1,472 insertions and 805 deletions, and did three distinct things:

- Fixed the `docker` CI job, which was failing because the dashboard's build image pinned a Node version below the floor its own bundler requires.
- Fixed an nginx config bug where security headers were silently dropped from every JS, CSS, and image file the dashboard serves.
- Redesigned the dashboard: new inline icon set, `framer-motion` animations, a `Panel` component, and a restyled hero, replacing hardcoded badge numbers with one that is now tested against the real suite.

## Why it matters

The Docker fix is the kind of bug that looks like someone else's problem until you read the diff's own explanation. The dashboard's `Dockerfile` pinned `node:20.18-bookworm-slim`, but Vite 8's bundler (Rolldown) ships its actual engine as a platform-specific optional dependency, `@rolldown/binding-<platform>`, and requires Node `^20.19.0 || >=22.12.0`. `20.18` is one patch release below that floor. The old workaround — a follow-up `RUN` line that manually installed `@rolldown/binding-linux-x64-gnu` by reading the version out of `node_modules/rolldown/package.json` — treated the symptom without naming the cause, and hardcoded `linux-x64`, so it would have silently produced a broken image on any other build architecture. The fix bumps to `node:24.23-bookworm-slim` and switches from a bare `npm install` to `npm ci` against the committed lockfile, which also stopped the image from resolving a fresh, non-reproducible dependency tree on every build — the actual trigger for the `docker` CI job's failure on `main`, where npm 10.8's arborist was crashing with `Cannot read properties of null (reading 'edgesOut')`.

The nginx fix is a smaller bug with a worse failure mode because it is invisible from the outside unless you check response headers by hand. nginx's `add_header` directive does not merge across scopes: any `add_header` inside a `location` block discards every `add_header` inherited from the enclosing `server` block, rather than adding to it. The dashboard's `nginx.conf` set `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy` at the server level, then added a `Cache-Control` header inside the `location` block that serves every static asset — which silently discarded all four hardening headers on every JS, CSS, SVG, and image response. The fix repeats all five headers inside the location block and drops the redundant `expires` directive, which would otherwise have emitted a second, conflicting `Cache-Control` header.

The third change is the one with a built-in trust problem, and the PR's own test suite is honest about it. The dashboard's hero section has always hardcoded how many tests pass in a `<strong>34</strong>` badge, and it had drifted before: it said `19` while the real suite had already grown to `33`. The fix is not just updating the number — it is `tests/test_dashboard_claims.py`, a test that runs `pytest --collect-only` against the full suite in a subprocess, parses the real count, and fails if it disagrees with the badge in `Hero.tsx`. That is the right fix for a marketing number that nobody has an incentive to keep current by hand. It does not, however, cover every place the number is written down — more on that below.

## Install

Prerequisites: Docker, or Python 3.10+ and Node.js 20.19+ or 22.12+ for the dashboard.

**Docker (one command)**

```bash
git clone https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline.git
cd soc-incident-response-pipeline
cp .env.example .env     # add API keys, or leave blank for demo mode
docker compose up --build
```

Open `http://localhost:8080`.

**Native**

```bash
python -m venv venv && source venv/bin/activate
pip install -r requirements-dev.txt
python cli.py --alert examples/sample_splunk_alert.json --dry-run
pytest tests/ -v
```

Real output from this week's code, with no API keys configured:

```
Rule:      Suspicious Outbound Connection Following Malicious File Write
Host/User: WKS-FIN-0231 / j.alvarez
Score:     0/100  (INFO)
  - Enrichment incomplete, score reflects partial evidence and needs analyst review: VirusTotal: VT_API_KEY not configured; AbuseIPDB: ABUSEIPDB_API_KEY not configured
  ! Enrichment incomplete: treat the score as a lower bound, not a clean verdict
[dry-run] Would create Jira ticket: [INFO, ENRICHMENT FAILED] Suspicious Outbound Connection Following Malicious File Write — WKS-FIN-0231
```

**Dashboard only, without Docker** (this week's new floor applies):

```bash
cd dashboard
npm ci
npm run build
```

Real output from this exact command, run just now:

```
vite v8.3.0 building client environment for production...
✓ 439 modules transformed.
✓ built in 324ms
```

## How it works

```
Splunk alert --> normalize --> VirusTotal (hash) --> AbuseIPDB (IP) --> score_alert --> ticket?

Dockerfile:  node:20.18 (below Vite 8 floor) -->  npm install + manual binding patch -->  fragile, arch-locked
             node:24.23 (meets floor)        -->  npm ci from lockfile              -->  reproducible, arch-agnostic

nginx:  server { add_header X-Frame-Options ... }
          location ~* \.(js|css|...)$ { add_header Cache-Control ...; }   <- discards the four headers above
          location ~* \.(js|css|...)$ { add_header X-Frame-Options ...; add_header Cache-Control ...; }  <- fixed
```

![Flow diagram: the old Docker build path versus the fixed one, and the nginx header-scoping bug versus its fix](images/2026-12-06-architecture.png)

The interesting line is the test that now guards the dashboard's own claim about itself, in [`tests/test_dashboard_claims.py`](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline/blob/main/tests/test_dashboard_claims.py):

```python
def test_hero_badge_matches_real_test_count():
    assert _badge_test_count() == _collected_test_count(), (
        "Update the 'tests passing' badge in dashboard/src/components/Hero.tsx"
    )
```

It shells out to `pytest --collect-only -q` in a subprocess, regexes the collection summary, and compares it against whatever number is hardcoded in the JSX. Running the full suite just now:

```
collected 34 items
============================== 34 passed in 1.81s ==============================
```

`ruff check .` against the same commit: `All checks passed!`. 34 is also exactly what `Hero.tsx` now shows — `<strong>34</strong><span>tests passing</span>` — because the self-check test is itself one of the 34 it is counting.

![Stat graphic: 34 tests passing, ruff clean, dashboard build in 324ms across 439 modules, 29 files changed in the PR](images/2026-12-06-test-stats.png)

![Bar chart of insertions and deletions by area of the PR: dashboard styling, components, CI/Docker config, and tests](images/2026-12-06-diffstat.png)

Worth being honest about: `README.md`'s native-install section still reads "Expected: `33 passed`" after this PR, one commit after the number it is describing changed to 34. The new test closes the specific drift it was written for — the dashboard badge versus the real suite — but a hardcoded count is still a hardcoded count everywhere else it appears. The project doesn't currently have a single source of truth for "how many tests pass" that every doc and every UI reads from; it has one new check that covers one of several places the number is written down.

## Known limitations

From the README, still true this week: the VirusTotal term saturates at ten engines (`min(malicious * 6, 60)`), scoring uses absolute detection counts rather than ratios, there is no behavioural axis (forty failed logins scores the same as one), there is no enrichment caching or backoff so the fail-closed behaviour can flood the queue during a real outage, and the n8n webhook accepts unauthenticated POSTs by default unless you put it behind a shared secret.

Specific to this week: the README's test count (`33 passed`) is stale against the actual suite (`34 passed`) as of this commit — the kind of drift `test_dashboard_claims.py` was built to catch, just not in that particular file. The Node floor fix is recorded in `dashboard/package.json`'s new `engines` field and enforced at install time by `dashboard/.npmrc`'s `engine-strict=true`, but nothing in CI tests that an out-of-range Node version actually fails loudly rather than silently skipping the optional dependency again, which is the exact failure mode this PR fixed. The redesigned dashboard was verified by building it (confirmed above) and the `docker compose` boot-and-curl job already in CI; it was not separately checked against a screen reader or with `prefers-reduced-motion` set, despite new `framer-motion` entrance animations on every panel.

## Contributing

Repo: [soc-incident-response-pipeline](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline). The most immediately useful contribution that falls directly out of this week's work is small and concrete: a CI check (or even a pre-commit hook) that greps every markdown file under `docs/` and the root `README.md` for a test count and fails the build if it disagrees with `pytest --collect-only`, the same way `test_dashboard_claims.py` already does for the dashboard's own badge. Past that, the project's long-standing ask still stands: a real labelled alert corpus to replace the eleven synthetic cases in `examples/calibration_corpus.json`, scored with `python cli.py --calibrate <your-corpus>.json`.

---

Repo: https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline · Issues and PRs welcome.
