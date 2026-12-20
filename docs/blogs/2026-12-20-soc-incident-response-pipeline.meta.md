# Metadata for the 2026-12-20 post

## Inputs used

| Field | Value |
|---|---|
| Repo / branch | `Mangesh-Bhattacharya/soc-incident-response-pipeline` / `main`, covering merged [PR #90](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline/pull/90) (commit `69cc22b`, merged 2026-12-02) |
| Audience | Security engineers and SOC automation builders, plus anyone debugging a Node/Docker build behind a dependency-version floor |
| Tone | Technical, direct |
| Length | About 1,320 words |
| Focus | Catch-up post on the most recent unblogged change: the Docker/CI root-cause fix, the nginx header gotcha, the self-checking test badge, and the dashboard redesign. No scoring/enrichment/ticketing logic changed. |
| Real numbers used | `pytest tests/ -v` → 34 passed (local run, this session); `npm ci --no-audit --no-fund` → added 36 packages in 2s (local run, Node 22.23.5); `npm run build` → built in 247ms; `cli.py --calibrate examples/calibration_corpus.json` → 9/11 exact, 0 under-triaged, 1 over-triaged; `cli.py --dry-run` output; `gh api repos/.../commits/69cc22b/check-runs` → all CI jobs (lint, test × 3 Python versions, dashboard, docker, CodeQL × 2) green; PR #90 body (additions/deletions/changed_files via `gh api`); CSS variables read directly from `dashboard/src/index.css` to check the PR's own "dark UI" claim against the shipped palette |

## Title variants

1. The SOC Pipeline's Docker Build Was Quietly Broken — Here's the Root Cause (primary)
2. Diagnosing a Dead Docker Build and Giving a Dashboard a Test That Catches Its Own Lies
3. When npm Silently Skips a Dependency: Fixing a SOC Pipeline's Docker CI

**Tags:** docker, cybersecurity, devops, nodejs, soc

**Excerpt:** A root-cause writeup of why this SOC triage pipeline's Docker build quietly broke (a Node version one minor release below Vite 8's dependency floor, and why npm didn't error on it), plus the nginx header bug and dashboard redesign that shipped in the same PR — with a self-checking test added so the dashboard's own "tests passing" badge can't drift from reality again.

## Images (rendered, committed under `docs/blogs/images/`)

| File | Placement | Caption | Alt text |
|---|---|---|---|
| `2026-12-20-hero.png` | Below the title, before TL;DR | Root cause of a broken Docker build: Node 20.18 below the Vite 8 floor, an npm optional dependency silently skipped, fixed by pinning Node 24 and installing from the committed lockfile. | Dark hero graphic with a broken-vs-fixed build badge pair and four tool chips: Docker, npm, nginx, Vite. |
| `2026-12-20-build-flow.png` | In "How it works", above the CI matrix | The old build path silently skipped a required native dependency; the new one fails fast on an unsupported Node version and installs from the committed lockfile instead. | Two-row flow diagram: top row (red) shows Node 20.18 leading to a skipped optional dependency and a failed build; bottom row (teal) shows Node 24 plus npm ci leading to a resolved binding and a successful build. |
| `2026-12-20-ci-matrix.png` | In "How it works", after the flow diagram | Confirmed CI: lint, three Python versions, the dashboard build, and the docker job all green on the merge commit, pulled from the GitHub Actions API. | Grid of eight CI check names (lint, test 3.10/3.11/3.12, dashboard, docker, CodeQL python, CodeQL javascript-typescript) each marked with a green success state. |
| `2026-12-20-test-stats.png` | In "How it works", last image | Test suite after the fix: 34 passing across eight files, including the new dashboard-claims check. | Stat tile showing 34 tests passed across 8 test files, with the new test_dashboard_claims.py file highlighted as the newest addition. |

Source for all four: `docs/blogs/images/src/2026-12-20-cards.html`, rendered with `scripts/render_blog_graphics_2026-12-20.py` (Playwright + the preinstalled Chromium at `/opt/pw-browsers/chromium`, set via `CHROMIUM_PATH`). Per the convention set by the 2026-10-11 renderer, this post's HTML source and PNG outputs are namespaced to its own date to avoid collisions with other posts' graphics in the same shared directory. Each card was screenshotted at its own SVG element id and re-viewed with an image read before committing.

## Where to post

| Channel | Notes |
|---|---|
| LinkedIn | Full post text works as-is; lead with the root-cause hook (silently broken Docker build), not the dashboard redesign — the debugging story is the more shareable angle. |
| X / Bluesky | Use the thread in the companion `-social.md` file; first post is the npm/Node floor hook, not the dashboard. |
| Hacker News (Show HN) | Title as "Show HN: Root-caused a silently broken Docker build (npm optional-dep skip below a version floor)". Check [HN's self-promotion / Show HN guidelines](https://news.ycombinator.com/showhn.html) before posting — this is the fourth post about the same repo in a few months, so weigh a new Show HN against commenting on a prior thread if one is still active. The debugging angle (not the SOC-specific framing) is likely to land better on HN's front page than a feature post would. |
| r/docker, r/node, r/devops | Lead with the npm optional-dependency / Vite floor root cause; this angle is generic enough to land outside the security niche. Check each subreddit's self-promotion rules before posting. |
| r/cybersecurity, r/blueteamsec | Lower priority for this specific post since nothing here touches detection or scoring; mention only if a thread about SOC tooling maintenance is already active. |
| Claude / Anthropic developer community (Discord, forums) | Lower priority this time — this PR's Claude-authored commit message is incidental, not the hook; skip unless a thread about Claude-assisted debugging is already active. |

## Reader comment reply templates

**"Why did npm silently skip the dependency instead of erroring?"**
> That's the part that cost the most debugging time. `@rolldown/binding-<platform>` is an optional dependency, and the version floor mismatch (Node 20.18 vs. Vite 8's `^20.19 || >=22.12` requirement) wasn't surfaced as an install error — it just came up empty in `node_modules` when I went looking, confirmed with a direct inspection of the image. The new `engines` + `engine-strict` field in `package.json` is there specifically so the next version mismatch fails the install loudly instead of failing the build silently later.

**"Isn't 'the PR description says dark, the CSS says light' a nitpick?"**
> Maybe, but it's the same failure mode as the stale test badge: a claim nobody re-checked against the artifact. I read the actual CSS variables rather than trusting the commit message, and the shipped palette is a light paper tone with one green accent, not dark. Small, but worth naming given the whole project's stance is that a checkable claim beats a trusted one.

**"Does this affect the scoring/enrichment logic at all?"**
> No — PR #90 is infrastructure (Docker, CI, nginx) and the dashboard's presentation layer only. `scoring.py`, the enrichment clients, and the ticketing logic are untouched; the calibration run in this post (9/11 exact, 0 under-triaged) is identical to prior posts because nothing there changed.

## Publishing

No Medium integration token is configured in this repository, so this is a draft file only. Paste it into Medium's editor or import it from a gist. Medium's own API for new integration tokens is no longer issued to new applications, so check current availability before relying on it.

## Note on repo selection for this run

This post's repo was chosen under a real constraint, not a judgment call among equals: this scheduled run's GitHub access was scoped to `soc-incident-response-pipeline` only, and the other four candidate repos (`Active-Directory-Red-Team-Lab`, `jobpilot`, `compliant-data-collector`, `LinkedIn-Auto-Blogger`) returned "GitHub access to this repository is not enabled for this session" on every read attempt — a scheduled run cannot add repositories to its own scope. No commit landed in `soc-incident-response-pipeline` in the literal last seven days either, so this post covers the most recent substantive, unblogged change (PR #90, merged Dec 1) rather than forcing a claim of "this week."
