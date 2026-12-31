"""Verification entry points must reject optimized Python before side effects."""
from pathlib import Path
import subprocess
import sys
import unittest


class VerificationModeTest(unittest.TestCase):
    def test_optimized_runner_stops_before_fixture_setup(self):
        root = Path(__file__).resolve().parents[1]
        for script in (
            "frontend/tests/admin_browser.py", "frontend/tests/portal_browser.py",
            "scripts/compose-smoke.py", "scripts/verify-env-example.py",
        ):
            with self.subTest(script=script):
                result = subprocess.run(
                    [sys.executable, "-I", "-O", str(root / script)],
                    capture_output=True, text=True, timeout=10,
                )
                self.assertNotEqual(result.returncode, 0)
                self.assertIn("requires Python assertions", result.stderr)


if __name__ == "__main__":
    unittest.main()
