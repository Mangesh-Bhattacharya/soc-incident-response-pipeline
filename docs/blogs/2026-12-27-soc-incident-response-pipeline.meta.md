# Metadata for the 2026-12-27 post

## Inputs used

| Field | Value |
|---|---|
| Repo / branch | `Mangesh-Bhattacharya/soc-incident-response-pipeline` / `main` |
| Source PR | [#90](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline/pull/90) "Fix docker CI and redesign the dashboard", merged 2026-12-01 |
| Audience | Security engineers, SOC automation builders, people running this project's Docker deployment |
| Tone | Technical, direct |
| Length | About 1,100 words |
| Focus | Catch-up post on the most recent unblogged merge: the Docker build reproducibility fix, an nginx header-inheritance bug fix, and the dashboard restyle, since no commit landed in the 7 days before this post and the last blog entry (Oct 11) predates PR #90 by almost two months |
| Real numbers used | `git show --stat 69cc22b` → 29 files changed, 1,472 insertions(+), 805 deletions(-); `pytest tests/ -v` → 34 passed in 1.33s (was 33 before this PR's new test); `git diff` of `.github/workflows/ci.yml`, `dashboard/Dockerfile`, `dashboard/nginx.conf` quoted directly, including the real npm arborist error string and the real Node version numbers (20.18 → 24.23) |

## Title variants

1. A Docker Build That Finally Reproduces (primary)
2. The Docker CI Fix, the Dashboard Restyle, and a Test That Keeps a Badge Honest
3. Fixing a Build That Broke Itself: Reproducible Docker, a Real Header Bug, and a Fresh Dashboard

**Tags:** docker, cybersecurity, soc, devops, automation

**Excerpt:** A Docker build that silently resolved a different dependency tree on every run finally breaks, gets fixed properly with `npm ci` and a lockfile, closes a real nginx header-inheritance bug along the way, and ships a full dashboard restyle plus a test that keeps the console's own "tests passing" badge from drifting again.

## Images (rendered, committed under `docs/blogs/images/`)

| File | Placement | Caption | Alt text |
|---|---|---|---|
| `2026-12-27-hero.png` | Below the title, before TL;DR | A Docker build that finally reproduces, plus a full dashboard restyle and a test that keeps its own tests-passing badge honest. | Dark hero graphic with the headline "A Docker build that finally reproduces", tool chips for Docker, npm, nginx, React, and Node 20 to 24, next to stat tiles for 34 tests passing and 29 files touched, and a red "before" card against a teal "after" card. |
| `2026-12-27-docker-build-flow.png` | In "How it works", after the before/after code block | Side by side: the old build path that silently broke itself, and the new one built from the committed lockfile. | Two vertical flowcharts, BEFORE in red (npm install, hand-patch the binding, Node 20.18, npm arborist crash) and AFTER in teal (npm ci, lockfile already pins the binding, Node 24.23, reproducible image), with a caption about the nginx header fix beneath both. |
| `2026-12-27-test-stats.png` | In "How it works", after the flow diagram | Real pytest output: 34 tests passing in 1.33 seconds, including the one new test that checks the dashboard's own claims. | Four stat tiles reading 34 tests passing, 1.33s full suite run time, +1 new test_dashboard_claims.py, and a red tile contrasting 19 claimed versus 33 actual, with a panel below explaining what the new test checks. |
| `2026-12-27-pr90-diff-stats.png` | In "How it works", last image | PR #90's real diff stat: 29 files changed, 1472 insertions, 805 deletions, with the scoring and enrichment code untouched. | Four stat tiles (29 files changed, 1,472 insertions, 805 deletions, 17 dashboard/src files touched) above a horizontal insertions-versus-deletions bar comparison and a note that scoring and enrichment code were not touched. |

Source for all four: `docs/blogs/images/src/2026-12-27-cards.html`, rendered with `scripts/render_blog_graphics_2026-12-27.py` (Playwright + the preinstalled Chromium at `/opt/pw-browsers/chromium`, passed via `CHROMIUM_PATH`). Each PNG was re-viewed with an image read before committing; the before/after flow card's footnote line was found clipped against the right and bottom edges on the first render and rewrapped across two shorter lines to fix it.

## Where to post

| Channel | Notes |
|---|---|
| LinkedIn | Full post text works as-is; lead with the TL;DR (the build broke itself with no code change behind it). Use the hero image as the preview card. |
| X / Bluesky | Use the thread in the companion `-social.md` file; first post is the hook (a CI job that went red with nothing changed in the repo), not the full TL;DR. |
| Hacker News (Show HN) | Title as "Show HN: Fixed a Docker build that silently broke itself (npm ci, Node EOL, an nginx header bug)". Check [HN's Show HN guidelines](https://news.ycombinator.com/showhn.html) before posting — this is the fourth post about the same repo, so consider whether it clears the bar for a new Show HN versus a comment on a prior thread if one is still open. |
| r/docker, r/devops, r/cybersecurity | Check each subreddit's self-promotion rules (several cap frequency or require a minimum account age/karma) before posting. r/docker is the most directly relevant angle (the `npm ci` vs `npm install` reproducibility story); lead with that rather than the dashboard restyle. |
| r/node, r/reactjs | Relevant for the Node 20 EOL / `npm ci` story and the dashboard restyle respectively; only post if the framing stays about the technical fix, not a general "check out my project" pitch. |
| Claude / Anthropic developer community (Discord, forums) | This PR's commit trailer credits Claude Sonnet 5.5 as a co-author; relevant if the community has a thread about AI-assisted infra fixes, but this post is not primarily about that, so don't lead with it. |

## Reader comment reply templates

**"Why did this take so long to notice if the build was broken?"**
> It didn't stay broken quietly for long — `npm install` resolving fresh each time worked fine until Node 20 hit end-of-life and the newer npm's resolver started crashing on it. The CI job going red is what surfaced it; the fix was making sure the next unrelated upstream change can't do the same thing again, by pinning to the lockfile instead of re-resolving.

**"Isn't 'the dashboard matches the test count' a pretty small thing to write a test for?"**
> On its own, yes. The reason it's in this post is the badge had already drifted once (19 claimed vs. 33 actual) before anyone caught it by eye. A hardcoded number a reader might trust is exactly the kind of small claim that should be checked by something, not remembered by someone — same reasoning as the scoring rubric itself, just applied to the UI.

**"Did the nginx header bug ever actually expose anything?"**
> It meant `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy` were missing specifically on cached static assets (JS, CSS, images) served through that location block, while present on everything else. I don't have evidence it was exploited — this is a from-home lab project, not a monitored production deployment — but it's a real gap that's now closed, and the honest caveat is there's still no automated check that curls the running container to confirm the headers are present; that's the concrete next step in the post.

## Publishing

No Medium API token is configured in this repository, so this is a draft file only. Paste it into Medium's editor or import it from a gist. Medium's own API for new integration tokens is no longer issued to new applications, so a token-based publish path is unlikely to be available regardless.
