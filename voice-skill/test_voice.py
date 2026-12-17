"""Offline safeguards and segmentation tests; no model or sample required."""
from pathlib import Path
import subprocess
import sys
import unittest
from scripts.speak import split_chunks


class VoiceTests(unittest.TestCase):
    def test_pause(self):
        self.assertEqual(split_chunks("第一句。第二句！\n第三句。", 4),
                         [("第一句。", .28), ("第二句！", .45), ("第三句。", .12)])

    def test_remote_requires_permission(self):
        script = Path(__file__).resolve().parent / "scripts/speak.py"
        for engine in ("auto", "voxcpm", "qwen_cloud"):
            result = subprocess.run([sys.executable, str(script), "--text", "demo", "--out", "demo.wav",
                                     "--engine", engine], capture_output=True)
            self.assertEqual(result.returncode, 2)
            self.assertIn(b"Use --allow-upload", result.stderr)


if __name__ == "__main__":
    unittest.main()
