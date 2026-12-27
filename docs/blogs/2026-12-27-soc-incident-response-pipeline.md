# A Docker Build That Finally Reproduces

*Draft for Medium. Companion metadata: [`2026-12-27-soc-incident-response-pipeline.meta.md`](2026-12-27-soc-incident-response-pipeline.meta.md)*

![A Docker build that finally reproduces, plus a full dashboard restyle and a test that keeps its own tests-passing badge honest](images/2026-12-27-hero.png)

## TL;DR

This project's Docker image used to resolve a fresh dependency tree on every build instead of installing from its own committed lockfile. That worked for months, until Node 20 went end-of-life and the combination tripped an npm arborist crash that turned the Docker CI job red on `main`. [PR #90](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline/pull/90) fixes that properly — `npm ci` from the lockfile, Node 24 instead of an EOL Node 20 — closes a real nginx header-inheritance bug along the way, and gives the dashboard a full visual restyle. It also adds a test that stops the console's own "tests passing" badge from silently drifting from reality, which it had already done once. None of it touches the scoring rubric: severity is still arithmetic, not a model guess. Repo: [soc-incident-response-pipeline](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline).

## What it is

[soc-incident-response-pipeline](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline) automates the first ten minutes of SOC alert triage:

- Splunk detects suspicious activity and fires a webhook.
- VirusTotal and AbuseIPDB enrich the file hash and source IP.
- A transparent 0–100 rubric scores the alert — no model in the loop.
- Anything that clears the threshold gets a Jira ticket with the evidence already attached.

It ships three interchangeable ways to run the same logic (a Python package and CLI, an importable n8n workflow, and a FastAPI backend behind a React dashboard), all installable with one `docker compose up`.

## Why it matters

A project whose whole pitch is that severity should be reproducible arithmetic, not a model's mood, has no business shipping from a Dockerfile that resolves a different dependency tree every time it builds. That was the actual state of `dashboard/Dockerfile` until this change: a bare `npm install` at build time, patched over with a second, hand-maintained workaround that manually force-installed a platform-specific `@rolldown/binding-linux-x64-gnu` package to work around an npm optional-dependency bug. Two stacked workarounds, neither pinned to anything reproducible.

That held for months, until Node 20 reached end-of-life in April 2026 and the base image's npm moved to 10.8, whose resolver (arborist) started crashing with `Cannot read properties of null (reading 'edgesOut')` on a fresh resolve. The Docker CI job on `main` went red with no code change behind it — exactly the failure mode a reproducible build is supposed to rule out.

The fix removes both workarounds instead of patching around the new one. `npm ci --no-audit --no-fund` installs precisely what `package-lock.json` already specifies, including the correct `@rolldown/binding-*` entry for whatever architecture is building the image, so the hand-rolled override goes away entirely. The base image moves to `node:24.23-bookworm-slim` — active LTS, and comfortably above Vite 8 / Rolldown's documented floor of Node `^20.19 || >=22.12`. Same Dockerfile, same lockfile, same image, every time it builds.

A second, unrelated bug got fixed in the same PR: nginx's static-asset `location` block (serving `.js`, `.css`, `.svg`, images, fonts) only ever set `Cache-Control`. In nginx, any `add_header` inside a `location` block silently discards every `add_header` inherited from the enclosing `server` block — it doesn't merge, it replaces. So the server-level hardening headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) were quietly absent on every cached asset response, while present everywhere else. The fix repeats all five headers explicitly in the location block, with `always`, plus a `try_files $uri =404` so a missing asset 404s instead of falling through to the SPA's `index.html`.

The rest of the PR is a full dashboard restyle: the console moved from its earlier dark theme to a cream, paper-and-monospace look (IBM Plex Sans and IBM Plex Mono, a muted olive/forest accent palette) with a new shared `Panel` wrapper component, an `AnimatedNumber` component that counts stat values up on a `framer-motion` motion value instead of re-rendering React every frame, and a real SVG icon set (`icons.tsx`) replacing emoji glyphs. Cosmetic, not structural — the pipeline nodes, the risk gauge, and the enrichment cards still animate the same precomputed scenarios, scored by the same `scoring.py` as production.

The detail that ties the PR together is a new test, `test_dashboard_claims.py`. The dashboard's hero section hardcodes a "tests passing" count as a literal number in `Hero.tsx`. It had already drifted once — the badge said 19 while the real suite had grown to 33 — and nothing caught that until someone noticed by eye. The new test runs `pytest --collect-only` in a subprocess and asserts the collected-test count matches the number baked into `Hero.tsx`. A dashboard that can't drift from its own claims is the same principle the scoring layer is built on, applied to the UI: a number a reader trusts should come from something checked, not something remembered.

## Install

Prerequisites: Docker, or Python 3.10+.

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
pip install -r requirements-dev.txt
python cli.py --alert examples/sample_splunk_alert.json --dry-run
pytest tests/ -v
```

Real output from this update's test run, nothing invented:

```
============================== 34 passed in 1.33s ==============================
```

That's 34, not 33 — `test_dashboard_claims.py` is the new one, and it is also the test that would have failed had this PR shipped the restyle without updating the badge it checks.

## How it works

```
Before: npm install (fresh resolve) -> hand-patched rolldown binding -> Node 20.18 (EOL)
          -> npm 10.8 arborist crash -> docker CI red, no code change behind it

After:  npm ci (lockfile exact)     -> binding already pinned          -> Node 24.23 (LTS)
          -> same tree every build  -> docker CI green
```

![Side by side: the old build path that silently broke itself, and the new one built from the committed lockfile](images/2026-12-27-docker-build-flow.png)

![Real pytest output: 34 tests passing in 1.33 seconds, including the one new test that checks the dashboard's own claims](images/2026-12-27-test-stats.png)

![PR #90's real diff stat: 29 files changed, 1472 insertions, 805 deletions, with the scoring and enrichment code untouched](images/2026-12-27-pr90-diff-stats.png)

| | |
|---|---|
| PR | [#90](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline/pull/90) "Fix docker CI and redesign the dashboard" |
| Merged | 2026-12-01 |
| Size | 29 files changed, 1,472 insertions(+), 805 deletions(-) |
| Touches scoring/enrichment/ticketing code | No |

## Known limitations

Still true from the README: the VirusTotal term saturates at ten engines, scoring uses absolute detection counts rather than ratios, there is no behavioural axis, there is no enrichment caching or backoff, and the n8n webhook accepts unauthenticated POSTs by default unless placed behind a shared secret.

Specific to this update: the nginx header fix was verified by reading the config and the diff, not by an automated check that curls the running container and asserts the headers are present on a cached asset response — that check doesn't exist yet, so a future edit to `nginx.conf` could reintroduce the same bug silently. The dashboard restyle is presentation only; it changes nothing about how an alert is scored or ticketed, and the five precomputed demo scenarios still run through the same `scoring.py` as the real pipeline. `test_dashboard_claims.py` only checks the one hardcoded number it was written for (the hero's test count) — if another claim gets hardcoded into the dashboard later, it will drift the same way until something is written to check it too.

## Contributing

Repo: [soc-incident-response-pipeline](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline). The concrete next step this PR leaves open: a CI check that actually boots the `docker compose` stack and curls a cached asset, asserting `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy` are all present — instead of trusting the nginx config by eye, the way this fix currently has to be trusted. Past that, the single most valuable thing this project can receive is still a real labelled corpus for the calibration harness: the bundled set is eleven synthetic cases the maintainer wrote, and `python cli.py --calibrate <your-corpus>.json` works against anything shaped like it.

---

Repo: https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline · Issues and PRs welcome.
