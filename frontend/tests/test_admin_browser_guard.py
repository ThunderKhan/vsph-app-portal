"""Negative-only CLI checks: the browser fixture must refuse before migration."""
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).with_name("admin_browser.py")


class GuardTest(unittest.TestCase):
    def assert_refused(self, url, *flags):
        with tempfile.TemporaryDirectory() as directory:
            shots = Path(directory) / "screenshots"
            env = {**os.environ, "PORTAL_MODE": "local", "PORTAL_DATABASE_URL": url,
                   "PORTAL_TEST_DATABASE_URL": url, "PORTAL_SCREENSHOTS_DIR": str(shots)}
            run = subprocess.run([sys.executable, *flags, str(SCRIPT)], env=env,
                                 capture_output=True, text=True, timeout=10)
            self.assertNotEqual(run.returncode, 0)
            self.assertIn("requires Python assertions" if flags else "isolated local disposable DB", run.stderr)
            self.assertNotIn("secret-sentinel", run.stderr)
            self.assertFalse(shots.exists())

    def test_invalid_and_missing_database(self):
        for url in ("", "postgresql://[", "postgresql://secret-sentinel@127.0.0.1/other"):
            with self.subTest(url=url):
                self.assert_refused(url)

    def test_optimized_checks_refused(self):
        self.assert_refused("", "-O")


if __name__ == "__main__":
    unittest.main()
