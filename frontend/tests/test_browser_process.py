from pathlib import Path
from subprocess import TimeoutExpired
import unittest
from unittest.mock import Mock
from browser_process import preview_command, stop_process


class BrowserProcessTest(unittest.TestCase):
    def test_manage_listener_not_npm_wrapper(self):
        command = preview_command(Path("frontend"), 5173)
        self.assertEqual(command[:3], ["node", str(Path("frontend/node_modules/vite/bin/vite.js")), "preview"])
        self.assertIn("--strictPort", command)

    def test_terminated_process_reaped_after_timeout(self):
        proc = Mock()
        proc.poll.return_value = None
        proc.wait.side_effect = [TimeoutExpired("fixture", 10), 0]
        stop_process(proc)
        proc.terminate.assert_called_once()
        proc.kill.assert_called_once()
        self.assertEqual(proc.wait.call_count, 2)

    def test_second_process_not_started(self):
        stop_process(None)


if __name__ == "__main__":
    unittest.main()
