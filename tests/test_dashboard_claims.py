"""Keep the dashboard's public claims honest.

The hero badge in dashboard/src/components/Hero.tsx advertises how many
tests pass. It is hardcoded, so it silently drifted (it said 19 while the
suite had 33). This test collects the full suite in a subprocess and fails
if the badge disagrees, so the number can never go stale again.
"""

import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).parent.parent
HERO = ROOT / "dashboard" / "src" / "components" / "Hero.tsx"


def _badge_test_count() -> int:
    source = HERO.read_text(encoding="utf-8")
    match = re.search(r"<strong>(\d+)</strong>\s*<span>tests passing</span>", source)
    assert match, "tests-passing badge not found in Hero.tsx"
    return int(match.group(1))


def _collected_test_count() -> int:
    result = subprocess.run(
        [sys.executable, "-m", "pytest", "--collect-only", "-q", "-p", "no:cacheprovider", str(ROOT / "tests")],
        capture_output=True,
        text=True,
        cwd=ROOT,
        check=True,
    )
    match = re.search(r"(\d+) tests? collected", result.stdout)
    assert match, f"could not read collection summary:\n{result.stdout[-500:]}"
    return int(match.group(1))


def test_hero_badge_matches_real_test_count():
    assert _badge_test_count() == _collected_test_count(), (
        "Update the 'tests passing' badge in dashboard/src/components/Hero.tsx"
    )
