# Social copy for the 2026-12-20 post

## LinkedIn

A Docker build was quietly broken for weeks, and npm never raised an error about it.

The root cause on soc-incident-response-pipeline (a deterministic SOC triage pipeline: Splunk detects, VirusTotal + AbuseIPDB enrich, a transparent 0-100 rubric scores, Jira tickets the result): the dashboard's Dockerfile was pinned to Node 20.18, one minor version below Vite 8's dependency floor. Instead of erroring, npm silently skipped installing the native bundler binding it needed. The build just failed later, and a prior hand-rolled workaround masked the real problem instead of fixing it.

What shipped in the fix (PR #90, merged Dec 1):

- Dockerfile now builds on Node 24, installs with `npm ci` against the committed lockfile, and `package.json` has an `engines` + `engine-strict` guard so the next version mismatch fails fast instead of silently.
- A real nginx gotcha: `add_header` in a `location` block discards every header inherited from the `server` block. Four security headers were silently missing from every static asset until this PR repeated them explicitly.
- A hardcoded "tests passing" badge in the dashboard had drifted to 19 while the real suite was at 34. There's now a test that runs `pytest --collect-only` and fails CI if the badge and the real count ever disagree again.
- A full dashboard redesign, verified with a production build, both Docker images, and headless Chrome at desktop and mobile widths.

Real numbers, not a changelog: 34 tests passing, confirmed again on Node 22.23.5 (`npm ci` — 36 packages in 2s, `npm run build` — 247ms), and every CI job on the merge commit green, pulled straight from the GitHub Actions API.

Full writeup: [MEDIUM_URL]

Looking for someone to confirm the Docker build on arm64 (Apple Silicon or Graviton) — the lockfile fix should resolve the right native binding there too, but that's unverified so far. Also always looking for a real labelled alert corpus to replace the synthetic one in the repo.

Repo: https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline

#docker #nodejs #devops #cybersecurity #SOC #opensource

## X / Bluesky thread

1/ A Docker build was quietly broken for weeks and npm never threw an error. Root cause: one Node minor version below a dependency's floor, and npm silently skipped the package it needed instead of failing loud. Thread on what actually happened and how it got fixed:

2/ The Dockerfile pinned node:20.18. Vite 8's bundler (Rolldown) needs ^20.19 or >=22.12 — one minor version higher. Below that floor, npm doesn't error, it just skips installing the platform-specific @rolldown/binding-* package. Confirmed by inspecting node_modules directly: empty.

3/ The fix: Node 24, `npm ci` against the committed lockfile instead of a bare `npm install`, and an `engines` + `engine-strict` field so the next version mismatch fails the install loudly instead of failing the build silently, later, somewhere else.

4/ Bonus bug in the same PR: any `add_header` in an nginx location block discards every header inherited from the server block — not merges, replaces. Four security headers were silently missing from every JS/CSS/image response until this got fixed.

5/ Also shipped: a test that runs `pytest --collect-only`, reads the dashboard's hardcoded "N tests passing" badge, and fails CI if they disagree. The badge had drifted to 19 while the real count moved to 33, then 34. Now that can't happen quietly again.

6/ Numbers, not vibes: 34 tests passing (re-confirmed just now), `npm ci` added 36 packages in 2s on Node 22.23.5, `npm run build` finished in 247ms, and every job on the merge commit's CI run — lint, 3 Python versions, dashboard, docker, CodeQL — reads success straight from the GitHub Actions API.

7/ None of this touches the actual severity scoring. That rubric is still ~40 lines of arithmetic a human can read in one file, deliberately, because alert fields are attacker-controlled and a model deciding escalation hands the attacker a vote on whether anyone sees the alert.

8/ Looking for collaborators: confirming this Docker fix on arm64 (untested so far), and a real labelled alert corpus for the calibration harness — the bundled one is eleven synthetic cases I wrote myself.

Repo: https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline
Full post: [MEDIUM_URL]

#docker #nodejs #npm #cybersecurity #opensource
