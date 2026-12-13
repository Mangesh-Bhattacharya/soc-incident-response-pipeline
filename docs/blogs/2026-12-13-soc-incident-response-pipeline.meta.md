# Metadata for the 2026-12-13 post

## Inputs used

| Field | Value |
|---|---|
| Repo / branch | `Mangesh-Bhattacharya/soc-incident-response-pipeline` / `main` (`69cc22b`, unchanged since 2026-12-01), plus open PR [#91](https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline/pull/91) (`feat/pages-site`, opened 2026-12-02, not yet merged) |
| Audience | Security engineers, SOC automation builders, frontend/DevOps readers interested in static-site deployment patterns |
| Tone | Technical, direct |
| Length | About 1,480 words (by `wc -w`, code blocks included) |
| Focus | Deep dive on PR #91's GitHub Pages demo build: the `VITE_DEMO_ONLY`/`VITE_BASE` env-var split, the `pages.yml` workflow, and a hand-maintained duplication of `scoring.py`'s thresholds in the new `Scoring.tsx` component that has no automated check — the same class of bug last week's post (PR #90, `test_dashboard_claims.py`) fixed for the dashboard's test-count badge. Chosen because `main` has had no new commits in the last 7 days, and PR #91 is the most substantive un-blogged work in the repo: a real feature (nav + two new page sections + a CI workflow), not a dependency bump, and distinct from the Docker CI / dashboard redesign PR #99 already covered on 2026-12-06. |
| Real numbers / output used | `pytest tests/ -v` on `feat/pages-site` → 34 passed; `ruff check .` → all checks passed; `npx tsc -b` → clean, no output; `npx oxlint` → clean, exit 0; `npm run build` → 441 modules transformed, built in 245ms (Pages variant) / 260ms (default); `grep` on the built `dist/index.html` confirming `/soc-incident-response-pipeline/` asset prefix baked in; a standalone Python check importing `_score_from_severity`, `TICKET_THRESHOLD_SCORE`, and `JIRA_PRIORITY` from `scoring.py` and comparing them field-by-field against the hardcoded `BANDS` array in `Scoring.tsx` — confirmed matching today, with no test enforcing that; PR #91 diff vs `main`: 10 files changed, 440 insertions, 20 deletions (`git diff main feat/pages-site --stat`) |
| Prior posts checked to avoid overlap | 2026-10-09/10/11 (fail-closed fix, Claude skill, weekly roundup), 2026-10-18 (blog-agent workflow meta-post), 2026-11-08 (calibration harness deep dive), 2026-11-22 (Dependabot/CI machinery deep dive), 2026-11-29 (redaction allowlist deep dive), 2026-12-06 (PR #90: Docker CI fix, nginx header bug, dashboard redesign — still open as PR #99, not yet merged). All `blog/weekly-*` branches and open PRs confirmed via `git ls-remote` and the GitHub REST API. |

## Title variants

1. No Backend, Same Rubric: A GitHub Pages Demo for soc-incident-response-pipeline (primary)
2. The Dashboard's Second Hardcoded Mirror: Building a Backend-Free Demo Site
3. One `vite build`, Two Outputs: Shipping soc-incident-response-pipeline's Dashboard to GitHub Pages

**Tags:** cybersecurity, soc, react, devops, opensource

**Excerpt:** A deep dive on an open PR that adds a backend-free GitHub Pages demo to soc-incident-response-pipeline's dashboard: how it fakes a health check, how one build produces two different asset paths, and a hand-copied scoring rubric with no automated check — the same bug class last week's fix closed for a different number on the same page.

## Images (rendered, committed under `docs/blogs/images/`)

| File | Placement | Caption | Alt text |
|---|---|---|---|
| `2026-12-13-hero.png` | Below the title, before TL;DR | No backend, same rubric: a GitHub Pages demo site next to the Python scoring module it hand-copies, with the drift risk flagged in red. | Dark hero graphic titled "No backend, same rubric," showing a static site card and a scoring.py card connected by a dashed line, with a red warning chip reading "no test enforces this" and tool chips for React, Vite, and GitHub Pages. |
| `2026-12-13-architecture.png` | In "How it works", above the hardcoded BANDS code block | Build pipeline: one vite build command, two env vars, two outputs — root-relative for docker compose, repo-relative for GitHub Pages. | Flow diagram: a single "vite build" box branching into two paths based on VITE_BASE/VITE_DEMO_ONLY, one labeled "docker compose (base /)" and one "GitHub Pages (base /repo/)", each ending in its own asset-path example. |
| `2026-12-13-drift-check.png` | In "How it works", after the Python cross-check snippet | Cross-check output: the five hardcoded rows in Scoring.tsx against the real thresholds in scoring.py, every value matching today, with no test enforcing that tomorrow. | Side-by-side table of the five severity bands from Scoring.tsx and the equivalent values computed live from scoring.py, all five rows shown matching, with a caption noting no test exists to keep them that way. |
| `2026-12-13-test-stats.png` | In "How it works", last image | Verified output: 34 tests passing, tsc clean, oxlint clean, 441 modules built in 245ms, and the repo-relative asset path confirmed in the built HTML. | Four stat tiles (34 passed, tsc clean, oxlint clean, 441 modules / 245ms) plus a small code line showing the confirmed /soc-incident-response-pipeline/ prefix in dist/index.html. |

Source for all four: `docs/blogs/images/src/2026-12-13-cards.html`, rendered with `scripts/render_blog_graphics_2026-12-13.py` (Playwright + the preinstalled Chromium at `/opt/pw-browsers/chromium`, via `CHROMIUM_PATH`), following the pattern in `scripts/render_blog_graphics.py`. Each card was screenshotted at its own SVG element id and re-viewed with an image read before committing.

## Where to post

| Channel | Notes |
|---|---|
| LinkedIn | Full post text works as-is; lead with the TL;DR framing (a second hand-copied number, same risk as last week's badge bug). Post the hero image as the preview card. |
| X / Bluesky | Use the thread in the companion `-social.md` file; first post is the hook (two copies of one rubric), not the full TL;DR. |
| Hacker News (Show HN) | Title as "Show HN: Shipping a backend-free demo of a SOC triage dashboard to GitHub Pages". Check [HN's Show HN guidelines](https://news.ycombinator.com/showhn.html) before posting — this is the sixth post about the same repo in about nine weeks, so weigh a new Show HN against commenting on a prior thread if one is still active. |
| r/reactjs, r/webdev | The VITE_BASE / multi-target build pattern and the hand-copied-config risk are generically useful outside security; check each subreddit's self-promotion rules before posting, and lead with the build pattern, not the SOC framing. |
| r/netsec, r/cybersecurity, r/blueteamsec | Lower priority this week since the content is mostly frontend/DevOps rather than security-specific; check self-promotion rules first, and if posting, lead with the scoring-rubric duplication risk rather than the GitHub Pages mechanics. |
| Claude / Anthropic developer community | PR #91's commit message notes it was built with Claude Code; relevant if there's an active thread about agent-built CI/CD changes or frontend work, otherwise skip this week. |

## Reader comment reply templates

**"Why not just import the real thresholds from scoring.py into the React component somehow?"**
> That's the real fix, and it's the next step I flagged in Contributing — either generate a small JSON/TS file from scoring.py at build time, or add a test like test_dashboard_claims.py that fails CI if the two ever disagree. For now the PR ships the simpler hardcoded version with a comment as the only guardrail, which is honest about the trade but not a long-term fix.

**"Isn't `continue-on-error: true` on the deploy job just hiding a broken pipeline?"**
> It's masking one specific, known, one-time cause: GitHub Pages isn't switched to "GitHub Actions" as its source yet in repo Settings, so there's nothing to deploy to. Once that's flipped, a real deploy failure would still need a different signal — right now the flag is there so an unrelated infra step people haven't configured doesn't turn every dashboard commit red. Worth revisiting once Pages is actually live.

**"Does the demo site let visitors see fake alerts that look real, like a phishing risk?"**
> No — it reuses the same canned scenario data the local "demo mode" already uses when API keys aren't configured, and the "Demo mode: canned scenarios, real scoring rules" label carries over from the console bar. Nothing about it claims to be live data, and there's no backend for it to reach even if someone tried to submit something.

## Publishing

No Medium integration token is configured in this repository, so this is a draft file only. Paste it into Medium's editor or import it from a gist. Medium's own API for new integration tokens is no longer issued to new applications, so a publishing script (attempted once, in PR #36, never merged) would need to confirm current availability before relying on it.
