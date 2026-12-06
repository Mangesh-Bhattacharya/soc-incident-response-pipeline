# Social copy for the 2026-12-06 post

## LinkedIn

A hardcoded "tests passing" badge on my SOC triage dashboard said 19 while the real suite had already grown to 33. This week's PR on soc-incident-response-pipeline fixed that for good, and it wasn't the only silent bug in the same commit.

What shipped (one PR, merged):

- Docker CI was quietly broken: the dashboard's build image pinned Node 20.18, one patch release below the floor Vite 8's bundler actually requires. npm was silently skipping the platform-specific native binding it needed, and the old workaround patched the symptom with a hardcoded linux-x64 install. Fixed with a version bump and a switch to `npm ci` against the lockfile.
- nginx was silently dropping security headers off every static asset. `add_header` inside a `location` block discards every `add_header` inherited from the `server` block — not documented anywhere obvious, and invisible unless you check response headers by hand. Fixed by repeating the headers per-location.
- The dashboard got a full redesign (new icon set, animations, a shared Panel component) and a test that keeps its own "tests passing" badge honest: it collects the real suite in a subprocess and fails the build if the number drifts again.

Real numbers, not a changelog: 34 tests passing in 1.81s, `ruff check` clean, and a dashboard build that transforms 439 modules in 324ms on the Node version the fix actually requires.

One honest loose end: the README's own test count still says 33, one commit after the real number became 34. The new self-check covers the dashboard's badge, not every place the number is written down — that's the next small fix.

Full writeup: [MEDIUM_URL]

Looking for a second pair of eyes on anything in this PR, or a contribution that extends the same idea: a CI check that catches a stale test count anywhere in the docs, not just the dashboard.

Repo: https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline

#cybersecurity #docker #nginx #devops #opensource

## X / Bluesky thread

1/ My SOC dashboard had a hardcoded badge claiming "19 tests passing" while the real suite had grown to 33. This week I added a test that makes that impossible again — and found two more silent bugs in the same PR. Thread:

2/ Bug one: Docker CI was broken because the build image pinned Node 20.18, one patch release below the floor Vite 8's bundler needs (^20.19 / >=22.12). npm silently skipped the native binding it needed instead of erroring. Fixed: bump to Node 24, switch to `npm ci` from the lockfile.

3/ Bug two, the quieter one: nginx's `add_header` inside a `location` block discards every `add_header` inherited from the `server` block. The dashboard's security headers (X-Frame-Options, Referrer-Policy, etc.) were silently absent from every JS/CSS/image response. Fixed by repeating them per-location.

4/ The dashboard also got a redesign — new icons, framer-motion animations, a shared Panel component — and a test (`test_dashboard_claims.py`) that collects the real pytest count in a subprocess and fails the build if the "tests passing" badge disagrees.

5/ Numbers, not vibes: 34 tests passing in 1.81s, `ruff check .` clean, dashboard build transforms 439 modules in 324ms. 29 files changed, 1,472 insertions, 805 deletions.

6/ Honest footnote: the README's own test count still says 33, one commit after the real number changed to 34. The new check covers the dashboard's badge specifically, not every place a test count gets written down. That's the obvious next fix.

7/ Looking for collaborators: extend the self-check pattern to the README and other docs, or take on any of the long-standing items in Known limitations (enrichment caching, a ratio-based VirusTotal score, a behavioural scoring axis).

Repo: https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline
Full post: [MEDIUM_URL]

#cybersecurity #docker #nginx #opensource #DevOps
