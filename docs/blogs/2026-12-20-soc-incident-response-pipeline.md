# The SOC Pipeline's Docker Build Was Quietly Broken — Here's the Root Cause

*Draft for Medium. Companion metadata: [`2026-12-20-soc-incident-response-pipeline.meta.md`](2026-12-20-soc-incident-response-pipeline.meta.md)*

![Root cause of a broken Docker build: Node 20.18 below the Vite 8 floor, an npm optional dependency silently skipped, fixed by pinning Node 24 and installing from the committed lockfile](images/2026-12-20-hero.png)

## TL;DR

This is a catch-up post, not a weekly one — nothing landed in this repo in the last seven days, so this covers the most recent change that never got written up: [PR #90](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline/pull/90), merged December 1. It fixed a `docker compose up --build` that had been quietly broken by a Node version one minor release below Vite 8's floor, gave the dashboard a full visual redesign, and added a test that makes the dashboard's own "tests passing" badge physically unable to drift from the real number again. Severity scoring itself is untouched. Repo: [soc-incident-response-pipeline](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline).

## What it is

[soc-incident-response-pipeline](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline) automates the first ten minutes of SOC alert triage: Splunk detects, VirusTotal and AbuseIPDB enrich, a transparent 0–100 rubric scores, and only alerts that clear the bar get a Jira ticket with the evidence already attached. It ships three interchangeable ways to run the same logic — a Python package and CLI, an importable n8n workflow, and a FastAPI backend behind a React dashboard — all installable with one `docker compose up`.

PR #90 touched none of that scoring logic. What it fixed:

- The dashboard's Docker image, which had been failing to build since a Node version pin fell below a hard dependency floor.
- `nginx.conf`, where security headers on static assets were silently being dropped by an nginx quirk.
- A hardcoded "tests passing" badge in the dashboard UI that had drifted from the real test count.
- The dashboard's entire visual layer — layout, icons, typography, motion.

## Why it matters

The interesting part isn't the fix, it's how the original build broke — a failure mode that will bite anyone building a Node-based Docker image behind a strict dependency floor. Vite 8's bundler, Rolldown, ships its actual engine as a platform-specific optional dependency (`@rolldown/binding-<platform>`). The Dockerfile was pinned to `node:20.18-bookworm-slim`, but Vite 8 requires `^20.19 || >=22.12` — one minor version below the floor. npm didn't error on the mismatch; it silently skipped installing the binding package, which only surfaced once the build tried to invoke a bundler that wasn't there. The previous fix was a workaround that read the installed Rolldown version from `node_modules` and force-installed the matching Linux x64 binding by hand — functional, but frozen to one architecture and dependent on a fresh dependency resolution every build. That non-reproducibility is what broke the CI `docker` job outright: a fresh `npm install` tripped an npm 10.8 arborist crash (`Cannot read properties of null (reading 'edgesOut')`) the hand-pinned install couldn't route around.

The fix addresses the actual floor instead of routing around it: the Dockerfile now builds on `node:24.23-bookworm-slim`, installs with `npm ci` against the committed lockfile (never a bare `npm install` in the image), and `package.json` gets an `engines` field (`"node": "^20.19.0 || >=22.12.0"`) with `engine-strict` so an unsupported Node fails fast instead of skipping a dependency silently. Installing from the lockfile means the correct `@rolldown/binding-*` entry resolves for whatever architecture is building the image, not just `linux-x64` — the old hand-pinned install is gone entirely.

A second, smaller bug is worth knowing if you run nginx behind Docker: any `add_header` in a `location` block discards every `add_header` inherited from the enclosing `server` block — replaces it, not merges with it. The asset-caching location in `nginx.conf` set `Cache-Control` locally, which silently dropped `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy` for every JS, CSS, and image the dashboard served. The fix repeats all five headers in the location block instead of assuming inheritance.

The third fix is the smallest and the most interesting as a pattern: the dashboard's hero section hardcoded a "19 tests passing" badge that had silently drifted to 19 while the real suite was at 33, then 34. `tests/test_dashboard_claims.py` now runs `pytest --collect-only` in a subprocess, reads the number out of `Hero.tsx` with a regex, and asserts they match — so the next time a test gets added without updating the badge, CI fails instead of shipping a stale marketing number. It is a small instance of a bigger idea this project already leans on for its scoring rubric: a claim a reader can check is worth more than one they have to trust.

## Install

```bash
git clone https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline.git
cd soc-incident-response-pipeline
cp .env.example .env     # add API keys, or leave blank for demo mode
docker compose up --build
```

Open `http://localhost:8080`. The `docker` build that used to fail now succeeds — confirmed by re-running it locally, outside Docker, on Node 22.23.5 (inside the `engines` field's supported range, not just on Node 24):

```
$ npm ci --no-audit --no-fund
added 36 packages in 2s

$ npm run build
✓ built in 247ms
```

Native install, Python side:

```bash
python -m venv venv && source venv/bin/activate
pip install -r requirements-dev.txt
pytest tests/ -v
```

Real output from that run, unchanged by this PR except for one new file:

```
============================== 34 passed in 1.27s ==============================
```

Thirty-four is also the number now hardcoded in `Hero.tsx` — the self-checking test above is what keeps those two numbers equal going forward. The scoring CLI itself still behaves exactly as before:

```
$ python cli.py --calibrate examples/calibration_corpus.json
Exact severity accuracy: 9/11 (82%)
Under-triaged (should ticket, did not): 0  []
Over-triaged  (should not ticket, did): 1  ['packer-false-positive']
```

## How it works

![Confirmed CI: lint, three Python versions, the dashboard build, and the docker job all green on the merge commit, pulled from the GitHub Actions API](images/2026-12-20-ci-matrix.png)

That matrix is pulled directly from `gh api repos/.../commits/69cc22b/check-runs` against the merge commit, not copied from a badge. Every job that depends on the Node fix — `dashboard` and `docker` specifically — passes.

![Test suite after the fix: 34 passing across eight files, including the new dashboard-claims check](images/2026-12-20-test-stats.png)

The PR's own description lists what was verified locally before merge: ruff, the pytest suite, `tsc`, oxlint with zero warnings, a production build, both Docker images built with `--no-cache`, a healthy compose stack, and headless Chrome checked at desktop and 390px width with no console errors. One thing it flags as *not* verified at merge time — GitHub Actions on that exact branch, since the PR was its own first CI run — is covered now: the check-run matrix above is read from the already-merged commit.

On the redesign itself: the PR's own description calls it a dark UI, but the CSS that shipped (`dashboard/src/index.css`) sets a light, paper-toned background (`#eae6dc`) with a single green accent, IBM Plex Mono and Sans typography, and muted red/amber/green severity colors — closer to a printed console readout than a dark terminal. Worth flagging as a small mismatch between the PR's own summary and what actually shipped, in the same spirit as the badge bug above: a description is a claim, and the rendered page is the thing to check it against.

## Known limitations

From the README, unchanged by this PR: the VirusTotal term saturates at ten engines (`min(malicious * 6, 60)`), scoring uses absolute detection counts rather than ratios, there is no behavioural axis (forty failed logins score the same as one), there is no enrichment caching or backoff, and the n8n webhook accepts unauthenticated POSTs by default unless placed behind a shared secret.

Specific to PR #90: it is infrastructure and presentation, not detection — no scoring, enrichment, or ticketing code changed. The lockfile fix is architecture-aware in principle (it lets `npm ci` resolve whichever `@rolldown/binding-*` package matches the build host), but it has only been verified on `linux/amd64` here; an arm64 build was not separately confirmed in this pass.

## Contributing

Repo: [soc-incident-response-pipeline](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline). A concrete, scoped next step from this PR: build the dashboard image on `linux/arm64` (Apple Silicon or a Graviton runner) and confirm the lockfile resolves the right Rolldown binding there too — the fix is designed to generalize past `linux/x64`, but that claim is untested outside this pass. Past that, the project's standing ask holds: the bundled calibration corpus is eleven synthetic cases the maintainer wrote, and a real labelled alert corpus, run through `python cli.py --calibrate <your-corpus>.json`, is the single most valuable contribution it can receive.

---

Repo: https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline · Issues and PRs welcome.
