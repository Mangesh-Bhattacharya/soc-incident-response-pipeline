# Social copy for the 2026-12-13 post

## LinkedIn

Last week I fixed a hardcoded badge on my SOC dashboard that silently drifted from the real test count. This week I found a second hand-copied number on the same page — and nothing stops it from doing the exact same thing.

An open PR on soc-incident-response-pipeline adds a GitHub Pages demo of the dashboard, no backend required:

- One `vite build` command produces two different outputs depending on two env vars: a root-relative bundle for `docker compose`, a repo-relative one (`/soc-incident-response-pipeline/assets/...`) for GitHub Pages. No branching in the app code, just a `VITE_BASE` read at build time.
- `VITE_DEMO_ONLY` makes the health check return false immediately instead of fetching an API route that will never exist on a static site, so the console shows "demo mode" cleanly instead of a failed request.
- The new Scoring section shows the severity rubric, but it's five rows typed by hand in React, not imported from the Python module that actually enforces it. A comment says "mirrors scoring.py, keep in sync." Nothing checks that it does.

I wrote a quick script to cross-check the hardcoded rows against the real `scoring.py` thresholds. Every value matches today. That's not the same as every value staying matched — last week's dashboard badge said 19 while the real count had grown to 33, caught only because someone looked. This is the same shape of risk, one component over, currently guarded by nothing but a code comment.

Verified on the PR branch: 34 tests passing, `tsc` and `oxlint` both clean, 441 modules built in 245ms.

Full writeup: [MEDIUM_URL]

Looking for a contributor to extend last week's `test_dashboard_claims.py` pattern to this new component — parse the hardcoded bands, assert them against the real module, fail CI if they ever disagree.

Repo: https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline

#cybersecurity #react #devops #opensource #vite

## X / Bluesky thread

1/ Last week I fixed a hardcoded "tests passing" badge on my SOC dashboard that had silently drifted from the real count. This week: a second hand-copied number on the same page, currently correct, with nothing stopping it from going stale the same way. Thread:

2/ An open PR adds a GitHub Pages demo of the dashboard — no backend, since Pages only serves static files. One `vite build` command, two env vars, two outputs: root-relative assets for `docker compose`, repo-relative (`/reponame/assets/...`) for Pages.

3/ `VITE_DEMO_ONLY` is the honesty mechanism: it makes the health check return false immediately instead of hitting an `/api/health` route that will never exist on a static CDN. The console just shows "demo mode: canned scenarios, real scoring rules" — no failed request, no confusion.

4/ The part I actually spent the week on: the new Scoring section shows the severity rubric as five hardcoded rows in a React component, not imported from `scoring.py`. One comment is the entire guardrail: "mirrors scoring.py, keep in sync."

5/ I wrote a script to check the hardcoded rows against the real thresholds computed from `scoring.py` directly. Every value matches, today. Last week's badge bug matched too, right up until the suite grew and nobody updated the number.

6/ Verified on the PR branch (not yet merged): 34 tests passing, `tsc -b` and `oxlint` both clean, 441 modules transformed, built in 245ms, and the repo-relative asset path confirmed baked into the built HTML by hand.

7/ The obvious next PR: extend last week's `test_dashboard_claims.py` pattern — which already catches badge drift by collecting the real pytest count — to this component too, so the scoring rubric can't silently diverge from the code that actually enforces it.

Repo: https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline
Full post: [MEDIUM_URL]

#cybersecurity #react #opensource #vite #DevOps
