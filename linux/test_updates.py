import hashlib
import io
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import updates


class UpdateTests(unittest.TestCase):
    def setUp(self):
        self.asset = dict(name="cadennce.deb", state="uploaded", size=3,
                          digest="sha256:" + hashlib.sha256(b"abc").hexdigest())
        self.release = dict(tag_name="v0.10.0", draft=False, prerelease=False, assets=[self.asset])
        self.offer = updates.select_offer(self.release, "0.2.0")

    def test_versions(self):
        self.assertEqual(self.offer["version"], "0.10.0")
        self.assertIsNone(updates.select_offer(self.release, "0.11.0"))
        self.assertIsNone(updates.select_offer(dict(self.release, draft=True), "0.2.0"))
        self.asset["digest"] = None
        with self.assertRaises(ValueError):
            updates.select_offer(self.release, "0.2.0")

    def test_integrity(self):
        for data in [b"ab", b"abcd", b"xyz"]:
            with tempfile.TemporaryDirectory() as tmp, patch("updates.request", return_value=io.BytesIO(data)):
                with self.assertRaises(ValueError):
                    updates.download(Path(tmp) / "package", self.offer)

    @patch("updates.subprocess.run")
    @patch("updates.subprocess.check_output", side_effect=["cadennce", "0.10.0-1"])
    @patch("updates.request", return_value=io.BytesIO(b"abc"))
    def test_install(self, request, metadata, run):
        with patch("updates.check_update", return_value=self.offer):
            with self.assertRaises(ValueError):
                updates.install_update(dict(self.offer, size=4))
            request.assert_not_called()
            updates.install_update(self.offer)
        self.assertEqual(run.call_args.args[0][:2], ["/usr/bin/pkexec", "/usr/bin/dpkg"])
        self.assertTrue(run.call_args.kwargs["check"])
