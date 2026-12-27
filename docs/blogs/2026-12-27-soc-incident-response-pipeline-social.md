# Social copy for the 2026-12-27 post

## LinkedIn

My SOC triage pipeline's Docker build broke itself with no code change behind it — and the fix is a good example of why "it builds on my machine" isn't the same as "it builds the same way every time."

The old Dockerfile ran a bare `npm install` on every build, patched over with a hand-maintained workaround that manually installed a platform-specific dependency to route around an npm bug. That combination worked for months, until Node 20 hit end-of-life and the newer npm's dependency resolver started crashing on a fresh resolve. CI went red on `main` with nothing changed in the repo itself.

The fix:

- `npm ci` instead of `npm install` — installs exactly what the committed lockfile says, every time, no re-resolving.
- Node 24 (active LTS) instead of an already-EOL Node 20.
- A real nginx bug closed along the way: any `add_header` inside a `location` block silently discards every header inherited from the `server` block, which meant security headers were quietly missing on cached static assets.
- A full visual restyle of the dashboard (new type, new palette, new icon set).
- A new test that keeps the dashboard's own "34 tests passing" badge from silently drifting from the real test count — it had already drifted once, from 19 claimed to 33 actual, before anyone caught it by eye.

None of it touches the scoring rubric. Severity is still arithmetic you can read in one file, not a model's opinion — that's the one rule this project doesn't bend.

Real numbers from this update: 34 tests passing in 1.33 seconds, 29 files changed, 1,472 insertions, 805 deletions.

Full write-up with the before/after build flow and the real diff stats: [MEDIUM_URL]

Repo: https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline

Looking for a second pair of eyes on one open gap: there's no automated check yet that boots the container and curls it to confirm the security headers are actually present post-fix. If you've written that kind of check before, I'd genuinely like a collaborator on it — issues and PRs welcome.

#opensource #docker #devops #cybersecurity #soc

## X / Bluesky thread

1/ My Docker build broke itself. No code change in the repo — just Node 20 going end-of-life underneath it. Here's the actual bug and the fix. 🧵

2/ The old Dockerfile ran `npm install` fresh on every build, plus a hand-patched workaround for an npm optional-dependency bug (manually installing a platform-specific `@rolldown/binding-*` package).

3/ That held for months. Then Node 20 hit EOL, the base image's npm moved to 10.8, and its dependency resolver started crashing: `Cannot read properties of null (reading 'edgesOut')`. CI went red with nothing changed in the repo.

4/ Fix: `npm ci` instead of `npm install` — installs exactly what the lockfile says, every build, no re-resolving. Base image moves to Node 24 (active LTS). Both workarounds gone, not patched again.

5/ Found a second real bug fixing this one: nginx's static-asset `location` block only set `Cache-Control`. In nginx, any `add_header` in a `location` block silently discards every header inherited from the `server` block — so security headers were missing on cached assets. Fixed.

6/ Same PR also gave the dashboard a full restyle — new type (IBM Plex), new palette, a real SVG icon set, an animated-counter component — and added a test that checks the console's own "tests passing" badge against the real pytest count, so it can't drift again like it did once before (19 claimed vs. 33 actual).

7/ Real numbers: 34 tests passing in 1.33s, 29 files changed, 1,472 insertions, 805 deletions. None of it touches the scoring code — severity is still arithmetic, not a model's guess.

8/ Full post with the before/after build flow diagram and real diff stats: [MEDIUM_URL]
Repo: https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline

9/ Open gap I'd like a collaborator on: no automated check yet that boots the container and curls it to confirm the security headers actually land post-fix. Issues and PRs welcome.

#docker #devops #opensource #cybersecurity
