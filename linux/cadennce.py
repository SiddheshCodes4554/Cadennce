"""Linux playback adapter for the Cadennce desktop frontend."""
import base64
import json
import os
from pathlib import Path
import re
import subprocess
from urllib.parse import unquote, urlencode, urlsplit
from urllib.error import HTTPError
from urllib.request import HTTPRedirectHandler, Request, build_opener, urlopen

PREFIX = "org.mpris.MediaPlayer2."
PATH = "/org/mpris/MediaPlayer2"
PLAYER = PREFIX + "Player"
ACTIONS = {"play": "Play", "pause": "Pause", "next": "Next",
           "previous": "Previous", "seek": "SetPosition"}


LYRIC_ENDPOINTS = {
    "https://lrclib.net/api/get",
    "https://lrclib.net/api/search",
    "https://unison.betterlyrics.org/lyrics",
    "https://api.betterlyrics.org/qq/getLyrics",
    "https://api.betterlyrics.org/kugou/getLyrics",
}


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def lyrics_request(url):
    # The local WebKit document may only request known public provider routes.
    if (not isinstance(url, str) or len(url) > 8192 or not url.isascii()
            or url.partition("?")[0] not in LYRIC_ENDPOINTS or "#" in url
            or any(ord(ch) < 33 or ord(ch) == 127 for ch in url)):
        raise ValueError("Invalid lyric endpoint")
    request = Request(url, headers={
        "Accept": "application/json",
        "User-Agent": "Cadennce (+https://github.com/SiddheshCodes4554/Cadennce)",
    })
    try:
        with build_opener(NoRedirect()).open(request, timeout=5) as response:
            data = response.read(2_000_001)
            if len(data) > 2_000_000:
                raise ValueError("Lyrics response too large")
            return dict(status=response.status, body=data.decode("utf-8-sig"))
    except HTTPError as error:
        with error:
            return dict(status=error.code, retryAfter=error.headers.get("Retry-After"))


def artwork(uri):
    url = urlsplit(uri)
    if url.scheme == "https" and url.hostname in {"i.scdn.co", "i.ytimg.com", "lh3.googleusercontent.com"}:
        return uri
    if url.scheme != "file":
        return None
    path = Path(unquote(url.path)).resolve()
    # Never expose arbitrary local files from untrusted player metadata.
    if not path.is_relative_to(Path(os.getenv("XDG_CACHE_HOME", Path.home() / ".cache")).resolve()):
        return None
    try:
        if not path.is_file() or path.stat().st_size > 2_000_000:
            return None
        with path.open("rb") as stream:
            data = stream.read(2_000_001)
        if len(data) <= 2_000_000:
            for signature, mime in [(b"\xff\xd8\xff", "jpeg"), (b"\x89PNG", "png")]:
                if data.startswith(signature):
                    return f"data:image/{mime};base64," + base64.b64encode(data).decode()
    except OSError:
        pass
    return None


def snapshot(players, preferred):
    def rank(p):
        return (p["id"] == preferred, p["status"] == "playing", p["status"] == "paused")
    current = max(players, key=rank, default={})
    meta = current.get("Metadata", {})
    artists = meta.get("xesam:artist") or []
    artist = artists if isinstance(artists, str) else ", ".join(artists)
    name = current.get("id")
    controls = {key: bool(current.get("CanControl", True) and
                          current.get("Can" + {"next": "GoNext", "previous": "GoPrevious",
                                              "seek": "Seek"}.get(key, method), False))
                for key, method in ACTIONS.items()}
    controls["seek"] &= bool(meta.get("mpris:trackid"))
    return dict(connected=bool(name), appId=name, sourceApp=current.get("label"),
                title=meta.get("xesam:title"), artist=artist.strip(),
                album=meta.get("xesam:album"), artworkDataUrl=artwork(meta.get("mpris:artUrl", "")),
                status=current.get("status", "stopped"),
                positionMs=max(0, int(current.get("Position", 0)) // 1000),
                durationMs=max(0, int(meta.get("mpris:length", 0)) // 1000),
                controls=controls, sessions=[dict(appId=p["id"], displayName=p["label"],
                status=p["status"], isActive=p["id"] == name) for p in players])


class Sessions:
    def __init__(self):
        import dbus
        self.dbus = dbus
        self.bus = dbus.SessionBus()
        self.selected = None
        self.track_id = None

    def read(self, preferred):
        players = []
        for name in self.bus.list_names():
            if not name.startswith(PREFIX):
                continue
            try:
                proxy = self.bus.get_object(name, PATH, introspect=False)
                props = self.dbus.Interface(proxy, "org.freedesktop.DBus.Properties")
                values = dict(props.GetAll(PLAYER, timeout=0.6))
                values.update(id=str(name), label=str(name[len(PREFIX):]).split(".")[0],
                              status=str(values.get("PlaybackStatus", "Stopped")).lower())
                players.append(values)
            except self.dbus.DBusException:
                continue
        data = snapshot(players, preferred)
        self.selected = data["appId"]
        self.track_id = next((p["Metadata"].get("mpris:trackid") for p in players
                              if p["id"] == self.selected and "Metadata" in p), None)
        return data

    def control(self, action, position):
        if not self.selected or action not in ACTIONS:
            raise ValueError("No active player")
        proxy = self.bus.get_object(self.selected, PATH, introspect=False)
        method = proxy.get_dbus_method(ACTIONS[action], PLAYER)
        if action == "seek":
            method(self.dbus.ObjectPath(self.track_id), self.dbus.Int64(max(0, int(position)) * 1000),
                   timeout=2)
        else:
            method(timeout=2)


def volume(args):
    def pactl(op, *values):
        return subprocess.check_output(["pactl", op, "@DEFAULT_SINK@", *values],
                                       env={**os.environ, "LC_ALL": "C"}, text=True, timeout=2)
    if "level" in args:
        pactl("set-sink-volume", f"{max(0, min(100, int(args['level'])))}%")
    if "muted" in args:
        pactl("set-sink-mute", "1" if args["muted"] else "0")
    level = int(re.search(r"(\d+)%", pactl("get-sink-volume")).group(1))
    return dict(level=min(100, level), muted=pactl("get-sink-mute").strip().endswith("yes"))


def translate(text):
    if not 0 < len(text.encode()) <= 1200:
        raise ValueError("Invalid translation size")
    params = urlencode(dict(client="gtx", sl="auto", tl="en", dt="t", dj=1, q=text))
    with urlopen("https://translate.googleapis.com/translate_a/single?" + params, timeout=10) as response:
        return response.read(65536).decode()


def main():
    import sys
    # The launcher uses python -I. Import only from the installed application directory.
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from updates import check_update, install_update
    import gi
    gi.require_version("Gtk", "3.0")
    gi.require_version("WebKit2", "4.1")
    from gi.repository import Gtk, WebKit2, GLib
    from concurrent.futures import ThreadPoolExecutor

    window = Gtk.Window(title="Cadennce")
    window.set_default_size(1280, 820)
    window.set_icon_name("cadennce")
    window.connect("destroy", Gtk.main_quit)
    view = WebKit2.WebView()
    window.add(view)
    uri = Path(__file__).resolve().with_name("index.html").as_uri()
    sessions = None
    media = ThreadPoolExecutor(max_workers=1)
    network = ThreadPoolExecutor(max_workers=4)

    def dispatch(command, args):
        nonlocal sessions
        if command == "lyrics":
            return lyrics_request(args["url"])
        if command == "check_update":
            return check_update()
        if command == "install_update":
            return install_update(args["offer"])
        if command == "volume":
            return volume(args)
        if command == "translate":
            return translate(args["text"])
        if sessions is None:
            sessions = Sessions()
        if command == "snapshot":
            return sessions.read(args.get("preferred"))
        if command == "control":
            return sessions.control(args["action"], args.get("positionMs"))
        raise ValueError("Unsupported request")

    def reply(key, result, error):
        if view.get_uri() == uri:
            payload = json.dumps([key, result, error], ensure_ascii=True)
            view.evaluate_javascript("window.cadennceReply(..." + payload + ")", -1,
                                     None, None, None, None, None)
        return False

    def handle(manager, message):
        if view.get_uri() != uri:
            return
        key, command, args = json.loads(message.get_js_value().to_string())
        if command == "fullscreen":
            (window.fullscreen if args["enabled"] else window.unfullscreen)()
            GLib.idle_add(reply, key, None, None)
            return

        def complete(task):
            try:
                result = task.result()
                if command == "install_update":
                    subprocess.Popen(["/usr/bin/cadennce"], start_new_session=True)
                    GLib.idle_add(Gtk.main_quit)
                    return
                json.dumps(result)
                GLib.idle_add(reply, key, result, None)
            except Exception as exc:
                GLib.idle_add(reply, key, None, type(exc).__name__)

        pool = network if command in ("lyrics", "translate", "check_update", "install_update") else media
        pool.submit(dispatch, command, args).add_done_callback(complete)

    def restrict_navigation(view, decision, kind):
        if kind in (WebKit2.PolicyDecisionType.NAVIGATION_ACTION,
                    WebKit2.PolicyDecisionType.NEW_WINDOW_ACTION):
            if decision.get_navigation_action().get_request().get_uri() != uri:
                decision.ignore()
                return True
        return False

    manager = view.get_user_content_manager()
    manager.connect("script-message-received::cadennce", handle)
    manager.register_script_message_handler("cadennce")
    view.connect("decide-policy", restrict_navigation)
    view.load_uri(uri)
    window.show_all()
    Gtk.main()
    for pool in (media, network):
        pool.shutdown(wait=False, cancel_futures=True)


if __name__ == "__main__":
    main()
