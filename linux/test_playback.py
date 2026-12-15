import unittest
from unittest.mock import Mock, patch
from cadennce import Sessions, snapshot, volume, artwork


class LinuxPlayback(unittest.TestCase):
    def setUp(self):
        self.players = [
            dict(id="a", label="Player A", status="paused"),
            dict(id="b", label="Player B", status="playing", Position=155000000,
                 Metadata={"mpris:length": 192000000, "mpris:trackid": "/song",
                           "xesam:title": "Test", "xesam:artist": ["A", "B"]},
                 CanPause=True, CanGoNext=True, CanSeek=True)
        ]

    def test_current_track(self):
        data = snapshot(self.players, None)
        self.assertEqual(data["appId"], "b")
        self.assertEqual(data["artist"], "A, B")
        self.assertEqual(data["positionMs"], 155000)
        self.assertEqual(data["durationMs"], 192000)
        self.assertEqual(data["controls"], dict(play=False, pause=True, previous=False,
                                                next=True, seek=True))

    def test_single_artist_string(self):
        self.players[1]["Metadata"]["xesam:artist"] = "Coldplay"
        self.assertEqual(snapshot(self.players, None)["artist"], "Coldplay")

    def test_override_and_loss(self):
        self.assertEqual(snapshot(self.players, "a")["appId"], "a")
        self.assertEqual(snapshot(self.players, "gone")["appId"], "b")
        self.assertFalse(snapshot([], None)["connected"])

    def test_transport(self):
        adapter = Sessions.__new__(Sessions)
        adapter.selected = "b"
        adapter.track_id = "/song"
        adapter.dbus = Mock(ObjectPath=str, Int64=int)
        adapter.bus = Mock()
        get_method = adapter.bus.get_object.return_value.get_dbus_method
        for action in ["play", "pause", "previous", "next", "seek"]:
            adapter.control(action, 13500)
        self.assertEqual([call.args[0] for call in get_method.call_args_list],
                         ["Play", "Pause", "Previous", "Next", "SetPosition"])
        get_method.return_value.assert_called_with("/song", 13500000, timeout=2)
        with self.assertRaises(ValueError):
            adapter.control("quit", None)

    @patch("cadennce.subprocess.check_output")
    def test_volume(self, run):
        run.side_effect = ["", "", "Volume: front-left: 32768 /  50% / -18.06 dB", "Mute: yes"]
        self.assertEqual(volume({"level": 50, "muted": True}), {"level": 50, "muted": True})
        self.assertEqual(run.call_args_list[0].args[0], ["pactl", "set-sink-volume", "@DEFAULT_SINK@", "50%"])
        self.assertEqual(run.call_args_list[1].args[0][-1], "1")

    def test_artwork(self):
        self.assertIsNone(artwork("file:///etc/passwd"))
        self.assertIsNone(artwork("https://example.org/track"))
        self.assertEqual(artwork("https://i.scdn.co/image/test"), "https://i.scdn.co/image/test")


if __name__ == "__main__":
    unittest.main()
