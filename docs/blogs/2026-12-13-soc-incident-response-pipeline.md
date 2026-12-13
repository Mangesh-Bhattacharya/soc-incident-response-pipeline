# No Backend, Same Rubric: A GitHub Pages Demo for soc-incident-response-pipeline

*Draft for Medium. Companion metadata: [`2026-12-13-soc-incident-response-pipeline.meta.md`](2026-12-13-soc-incident-response-pipeline.meta.md). Social copy: [`2026-12-13-soc-incident-response-pipeline-social.md`](2026-12-13-soc-incident-response-pipeline-social.md). Images: `docs/blogs/images/2026-12-13-*.png`.*

![No backend, same rubric: a GitHub Pages demo site next to the Python scoring module it hand-copies, with the drift risk flagged in red](images/2026-12-13-hero.png)

## TL;DR

[soc-incident-response-pipeline](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline)'s dashboard has always needed `docker compose up` behind it to show anything live. An open pull request, [#91](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline/pull/91), adds a second way to see it: a static build with no backend at all, meant for GitHub Pages, that shows the same scoring rubric the Python code enforces — just typed out a second time, by hand, in a React component instead of imported from it. I built both variants of that site myself this week, confirmed the hand-typed copy still matches the real rubric today, and confirmed nothing would catch it if it stopped matching tomorrow — the same category of bug last week's PR fixed for a different number on the same page.

## What it is

- Automates a SOC analyst's first ten minutes on an alert: Splunk detects, VirusTotal and AbuseIPDB enrich, a transparent 0-100 rubric scores it, and anything at 40 or above gets a Jira ticket with the evidence attached.
- Ships three interchangeable ways to run the same logic — a Python package and CLI, an importable n8n workflow, and a FastAPI backend behind a React dashboard — all installable with one `docker compose up`.
- Scores severity with roughly forty lines of readable arithmetic instead of a model, because alert fields are attacker-controlled strings and handing a model the escalation decision hands the attacker a vote on whether anyone looks at the event.
- PR #91 (open since Dec 2, not yet merged) adds a `.github/workflows/pages.yml` that builds the dashboard with no backend and publishes it to GitHub Pages, plus two new sections on the page itself — Scoring and Run it — and a sticky nav to reach them.

## Why it matters

A GitHub Pages site is static files on a CDN; it cannot proxy `/api/*` to a FastAPI container the way the nginx setup in `docker-compose.yml` does, so the demo build has to be honest about not being the real thing. One env var does that: `VITE_DEMO_ONLY`, read in [`dashboard/src/api.ts`](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline/blob/feat/pages-site/dashboard/src/api.ts), makes `checkBackendHealth()` return `false` immediately instead of fetching `/api/health`, which would otherwise be a guaranteed 404 on a site that was never going to have a backend. The console falls back to its existing "demo mode" copy, canned scenarios, real scoring rules, which already existed for local development without API keys and turns out to be the right message for a public demo too.

A second, narrower problem: GitHub Pages serves a project site under `/<repo>/`, not `/`, so every asset reference needs that prefix or the page loads with no CSS and no JS. `vite.config.ts` reads a `VITE_BASE` env var for this, and the workflow sets it to `/${{ github.event.repository.name }}/` at build time, so one `vite build` command produces a root-relative bundle for `docker compose` and a repo-relative one for Pages, with no branching in the application code.

The part worth pausing on is the new Scoring section. It is not a live computation — it is five hardcoded rows and four hardcoded rules in [`Scoring.tsx`](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline/blob/feat/pages-site/dashboard/src/components/Scoring.tsx), with one comment standing guard: `// Mirrors src/socpipeline/scoring.py. If the rubric changes there, change it here.` That is the exact shape of bug last week's PR (#90) fixed one component over: `Hero.tsx` had a hardcoded "tests passing" badge that said 19 while the real suite had grown to 33, caught only because someone happened to notice. The fix was [`tests/test_dashboard_claims.py`](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline/blob/main/tests/test_dashboard_claims.py), which collects the real pytest count in a subprocess and fails the build if the badge disagrees. No equivalent watches the Scoring section's bands and rules. The comment is the entire enforcement mechanism.

## Install

No Docker needed to build either variant; this is the dashboard only:

```bash
cd dashboard
npm ci --no-audit --no-fund
npm run build                 # local / docker-compose variant, base path "/"
```

The Pages variant, with the same two env vars the workflow sets:

```bash
VITE_BASE=/soc-incident-response-pipeline/ VITE_DEMO_ONLY=true npm run build
```

I ran both on the PR branch (`feat/pages-site`, not yet merged) and checked the output rather than trusting the PR description:

```
$ grep -o 'src="[^"]*"\|href="[^"]*\.css"' dist/index.html
src="/soc-incident-response-pipeline/assets/index-BuwcOP_E.js"
href="/soc-incident-response-pipeline/assets/index-Bc4kTDoy.css"
```

The prefix is baked into the HTML at build time, not read at runtime, which is the right call for a CDN-served static site with no server to rewrite paths on the fly.

## How it works

![Build pipeline: one vite build command, two env vars, two outputs — root-relative for docker compose, repo-relative for GitHub Pages](images/2026-12-13-architecture.png)

`pages.yml` triggers on pushes to `main` that touch `dashboard/**`, plus manual dispatch. The build job runs `npm ci` and `npm run build` with `VITE_BASE` and `VITE_DEMO_ONLY` set, then uploads `dashboard/dist` as a Pages artifact. The deploy job is marked `continue-on-error: true` on purpose: GitHub Pages has to be switched to "GitHub Actions" as its source in the repository's own Settings before a deploy job can publish anything, a one-time step the PR description calls out as still outstanding. Until that happens, the build still runs and still proves the static site compiles — it just can't go live, so the workflow doesn't turn the commit red over infrastructure nobody has configured yet.

The Scoring section renders five severity bands and four scoring rules, both copied by hand from `src/socpipeline/scoring.py`:

```tsx
const BANDS = [
  { severity: "CRITICAL", range: "80 - 100", priority: "Highest", ticket: true },
  { severity: "HIGH", range: "60 - 79", priority: "High", ticket: true },
  { severity: "MEDIUM", range: "40 - 59", priority: "Medium", ticket: true },
  { severity: "LOW", range: "1 - 39", priority: "Low", ticket: false },
  { severity: "INFO", range: "0", priority: "Lowest", ticket: false },
] as const;
```

I wrote a short script to check that copy against the real module instead of eyeballing it:

```python
from src.socpipeline.scoring import TICKET_THRESHOLD_SCORE, JIRA_PRIORITY, _score_from_severity
[_score_from_severity(s).value for s in (80, 60, 40, 1, 0)]
# ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO']  -- matches BANDS exactly
# TICKET_THRESHOLD_SCORE == 40, JIRA_PRIORITY == {'CRITICAL': 'Highest', ...}  -- matches too
```

![Cross-check output: the five hardcoded rows in Scoring.tsx against the real thresholds in scoring.py, every value matching today, with no test enforcing that tomorrow](images/2026-12-13-drift-check.png)

Today, every number matches. Nothing I ran checks that automatically, and nothing in CI would fail if someone changed `TICKET_THRESHOLD_SCORE` in `scoring.py` next month without touching `Scoring.tsx` to match — the same silent-drift shape as the badge, just not caught yet.

The rest of the PR is lower-risk by comparison: `RunIt.tsx` is a copy-to-clipboard terminal block with the three real `docker compose` commands from the README, and the new `Header.tsx` nav is three anchor links (`#console`, `#scoring`, `#run`) plus a GitHub link, replacing the old live/demo status pill that moved down into the page body.

Full suite on `feat/pages-site`, run just now, one more than `main`'s 33 because this branch also carries last week's `test_dashboard_claims.py`:

```
pytest tests/ -v   # 34 passed
ruff check .        # All checks passed!
```

![Verified output: 34 tests passing, tsc clean, oxlint clean, 441 modules built in 245ms, and the repo-relative asset path confirmed in the built HTML](images/2026-12-13-test-stats.png)

`tsc -b` and `npx oxlint` both exit clean with no output. `npm run build` transforms 441 modules (439 on last week's branch, plus `Scoring.tsx` and `RunIt.tsx`) and finishes in 245ms for the Pages variant on this machine.

## Known limitations

From the README, still true and unrelated to this week's focus: the VirusTotal term saturates at ten engines, scoring uses absolute detection counts rather than ratios, there is no behavioural axis, there is no enrichment caching or backoff, and the n8n webhook accepts unauthenticated POSTs by default unless put behind a shared secret.

Specific to this PR: GitHub Pages is not actually serving the site yet, because the one-time "Source = GitHub Actions" setting in repository Settings has not been flipped — the workflow builds and uploads the artifact, but the `deploy` job has nothing to publish to until that happens. The Scoring section's bands and rules are a second hand-maintained copy of `scoring.py`, with no test like `test_dashboard_claims.py` watching it, which means the exact bug fixed in `Hero.tsx` last week is fully possible here and currently undetected by anything except a human reading both files side by side, which is what I did this week to write this post.

## Contributing

Repo: [soc-incident-response-pipeline](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline). The concrete next step from this week's reading: extend `test_dashboard_claims.py`'s pattern to `Scoring.tsx` — parse its `BANDS` and `RULES` arrays the same way the existing test parses the Hero badge, and assert them against `TICKET_THRESHOLD_SCORE`, `JIRA_PRIORITY`, and the VirusTotal/AbuseIPDB point values in `scoring.py`. Past that, the README's own ranked list still stands, led by a real labelled alert corpus to replace the eleven synthetic cases the calibration harness grades against.

---

Repo: https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline · Issues and PRs welcome.
