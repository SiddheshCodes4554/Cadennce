import io
import unittest
from unittest.mock import patch
from urllib.error import HTTPError

from cadennce import lyrics_request, NoRedirect


class LyricsRequests(unittest.TestCase):
    url = "https://lrclib.net/api/get?track_name=Yellow&artist_name=Coldplay"

    @patch("cadennce.build_opener")
    def test_unicode_and_bounded_read(self, opener):
        response = opener.return_value.open.return_value.__enter__.return_value
        response.status = 200
        body = '{"syncedLyrics":"[00:01.00]संगीत"}'
        response.read.return_value = body.encode()
        self.assertEqual(lyrics_request(self.url), {"status": 200, "body": body})
        response.read.assert_called_once_with(2_000_001)
        self.assertIsInstance(opener.call_args.args[0], NoRedirect)
        response.read.return_value = b"x" * 2_000_001
        with self.assertRaises(ValueError):
            lyrics_request(self.url)

    @patch("cadennce.build_opener")
    def test_miss_and_cooldown(self, opener):
        for status in (404, 429):
            opener.return_value.open.side_effect = HTTPError(
                self.url, status, "error", {"Retry-After": "15"}, io.BytesIO())
            self.assertEqual(lyrics_request(self.url), dict(status=status, retryAfter="15"))

    @patch("cadennce.build_opener")
    def test_only_allowed_endpoints(self, opener):
        for url in ("http://lrclib.net/api/get", "https://lrclib.net@other.test/api/get",
                    "file:///etc/passwd", "https://lrclib.net/api/other", self.url + "\n"):
            with self.assertRaises(ValueError):
                lyrics_request(url)
        opener.assert_not_called()
