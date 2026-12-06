# Metadata for the 2026-12-06 post

## Inputs used

| Field | Value |
|---|---|
| Repo / branch | `Mangesh-Bhattacharya/soc-incident-response-pipeline` / `main`, commit `69cc22b` (PR #90, merged 2026-12-01) |
| Audience | Security engineers, SOC automation builders, anyone maintaining a Docker/nginx-fronted dashboard |
| Tone | Technical, direct |
| Length | About 1,320 words |
| Focus | Single-PR update: a Docker CI fix (Node version below Vite 8's floor), an nginx header-scoping bug, and a dashboard redesign with a new self-checking test badge |
| Real numbers used | `pytest tests/ -v` → 34 passed in 1.81s (run just now); `ruff check .` → All checks passed; `npm ci && npm run build` in `dashboard/` on Node 22.23 → vite v8.3.0, 439 modules transformed, built in 324ms; `git show --stat 69cc22b` → 29 files changed, 1,472 insertions(+), 805 deletions(-); `git show --numstat 69cc22b` → per-area breakdown (CSS +717/-375, components +570/-335, CI/Docker/build config +144/-95, new test +41/-0); `python cli.py --dry-run` output; direct read of `tests/test_dashboard_claims.py`, `dashboard/Dockerfile`, `dashboard/nginx.conf`, `dashboard/package.json`, `README.md` |

## Title variants

1. This Week in soc-incident-response-pipeline: A Silent Docker Build Bug, a Badge That Lied, and a Dashboard Redesign (primary)
2. One PR, Three Fixes: A Node Version Floor, an nginx Header Bug, and a Test That Catches Both
3. The Dashboard's Test Count Was Wrong On Purpose, Then By Accident: Fixing Docker CI and the Console Redesign

**Tags:** cybersecurity, soc, docker, nginx, automation

**Excerpt:** A single merged PR fixed a Docker CI job broken by a Node version one patch below Vite 8's floor, repaired an nginx config bug silently dropping security headers off every static asset, and redesigned the triage dashboard — catching its own hardcoded test-count badge lying by fourteen tests along the way.

## Images (rendered, committed under `docs/blogs/images/`)

| File | Placement | Caption | Alt text |
|---|---|---|---|
| `2026-12-06-hero.png` | Below the title, before TL;DR | Dark hero graphic: Docker CI fixed, dashboard redesigned, a hardcoded badge now self-checking, with a shield-and-checkmark icon. | Dark navy hero graphic with teal and blue accents listing three fixes this week (Docker CI, nginx headers, dashboard redesign) and a shield-checkmark icon reading 34 tests passing. |
| `2026-12-06-architecture.png` | In "How it works", above the code snippet | Flow diagram: the old Docker build path versus the fixed one, and the nginx header-scoping bug versus its fix. | Two side-by-side before/after flow diagrams: a red Node 20.18 build path becoming a teal Node 24.23 + npm ci path, and a red nginx config losing headers becoming a teal one repeating them per-location. |
| `2026-12-06-test-stats.png` | In "How it works", after the code snippet | Stat graphic: 34 tests passing, ruff clean, dashboard build in 324ms across 439 modules, 29 files changed in the PR. | Three stat tiles: 34 pytest passes in 1.81s, ruff check all clear, and 439 Vite modules built in 324ms, with a summary line on files changed and insertions/deletions. |
| `2026-12-06-diffstat.png` | In "How it works", last image | Bar chart of insertions and deletions by area of the PR: dashboard styling, components, CI/Docker config, and tests. | Horizontal bar chart with four rows (CSS, components, CI/Docker config, new test), each showing teal insertion and red deletion bars with real counts from git show --numstat. |

Source for all four: `docs/blogs/images/src/2026-12-06-cards.html`, rendered with `scripts/render_blog_graphics_2026-12-06.py` (Playwright + the preinstalled Chromium at `/opt/pw-browsers/chromium`, set via `CHROMIUM_PATH`). Each was screenshotted at its own SVG element id and re-viewed with an image read before committing; the nginx before/after code block in the architecture graphic and the "439 modules" stat tile both had overlapping text on the first render and were fixed (more vertical spacing, more horizontal gap) before the final render.

## Where to post

| Channel | Notes |
|---|---|
| LinkedIn | Full post text works as-is; lead with the nginx header bug, since "a security header silently vanishing" lands better than a build-tooling story for this audience. Post the hero image as the preview card. |
| X / Bluesky | Use the thread in the companion `-social.md` file; first post is the hook (the badge lying about its own test count), not the full TL;DR. |
| Hacker News (Show HN) | Title as "Show HN: A nginx config bug that silently drops security headers from static assets". Check [HN's Show HN guidelines](https://news.ycombinator.com/showhn.html) before posting; this repo has had multiple Show HN posts already, so weigh a comment on a live prior thread against a fresh submission. |
| r/sysadmin, r/devops, r/docker | The Docker/Node-floor story and the nginx `add_header` scoping gotcha are both widely-applicable infra bugs independent of the SOC angle; check each subreddit's self-promotion rules before posting, and lead with the bug, not the repo. |
| r/cybersecurity, r/netsec | Check self-promotion rules first; r/netsec in particular is strict. If posting, lead with the nginx security-header drop, since that is the actual security-relevant finding this week, not the dashboard redesign. |
| Claude / Anthropic developer community (Discord, forums) | Lower priority this week — nothing in this PR touches the `soc-triage` Claude skill directly, so this channel is optional rather than a natural fit. |
| n8n community forum | Skip this week; nothing in this PR touches the n8n workflow. |

## Reader comment reply templates

**"Isn't `add_header` supposed to inherit into nested blocks?"**
> That's the natural assumption and it's wrong for this directive specifically: nginx's docs call it out, but `add_header` only inherits into a nested `location` block if that `location` block has zero `add_header` directives of its own. The moment you add even one, every inherited header from the `server` block is dropped, not merged. It's a real nginx gotcha, not a typo in this repo's old config — easy to reproduce with any config that sets security headers at the server level and cache headers per-location.

**"Why not use Node 'lts' or 'current' instead of pinning an exact patch version?"**
> Pinning buys a reproducible build (two people building the same commit get the same base image), but it only pays off if someone updates the pin when the floor it depends on moves. `node:20.18` was already below Vite 8's `^20.19.0 || >=22.12.0` floor the day it was written, which is the real lesson here: a pin needs a reason recorded next to it, which is why the fixed Dockerfile has a comment explaining the floor, not just a new version number.

**"Is the dashboard redesign purely cosmetic, or did anything functional change?"**
> Mostly cosmetic — new inline icon set, `framer-motion` entrance animations, a shared `Panel` component — but one functional change rides along: the "tests passing" badge used to be a hand-typed number that had already drifted once (it said 19 while the suite had 33). It's now checked by `tests/test_dashboard_claims.py`, which collects the real suite in a subprocess and fails the build if the badge disagrees.

## Publishing

No Medium integration token is configured in this repository, and `scripts/publish_medium_draft.py` (previously proposed in PR #36) is not present on `main` as of this commit, so this is a draft file only. Paste it into Medium's editor or import it from a gist. Note that Medium's API for new integration tokens is no longer issued to new applications.
