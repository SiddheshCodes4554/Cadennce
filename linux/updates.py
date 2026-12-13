"""Updates for the installed Debian package. Only the system installer runs as root."""
import hashlib
import json
from pathlib import Path
import re
import subprocess
import tempfile
from threading import Lock
from urllib.request import Request, urlopen

API = "https://api.github.com/repos/SiddheshCodes4554/Cadennce/releases/latest"
RELEASES = "https://github.com/SiddheshCodes4554/Cadennce/releases/download"
LOCK = Lock()


def select_offer(release, current):
    if release["prerelease"] or release["draft"]:
        return None
    tag = release["tag_name"]
    if not re.fullmatch(r"v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)", tag):
        raise ValueError("Invalid release version")
    version = tag[1:]
    if tuple(map(int, version.split("."))) <= tuple(map(int, current.split("."))):
        return None
    for asset in release["assets"]:
        if asset["name"] != "cadennce.deb" or asset["state"] != "uploaded":
            continue
        digest = asset.get("digest") or ""
        if not re.fullmatch("sha256:[0-9a-f]{64}", digest) or not 0 < asset["size"] <= 200 * 1024**2:
            raise ValueError("Invalid package metadata")
        return dict(version=version, size=asset["size"], digest=digest[7:])
    raise ValueError("Missing Linux package")


def request(url):
    response = urlopen(Request(url, headers={"User-Agent": "Cadennce-Updater",
                                            "Cache-Control": "no-cache"}), timeout=20)
    if not response.geturl().startswith("https://"):
        response.close()
        raise ValueError("Unexpected redirect")
    return response


def check_update():
    version = Path(__file__).with_name("version").read_text().strip()
    with request(API) as response:
        return select_offer(json.loads(response.read(2_000_000)), version)


def download(package, offer):
    url = f"{RELEASES}/v{offer['version']}/cadennce.deb"
    digest = hashlib.sha256()
    size = 0
    with request(url) as response, package.open("xb") as dest:
        while chunk := response.read(65536):
            size += len(chunk)
            if size > offer["size"]:
                raise ValueError("Oversized update")
            digest.update(chunk)
            dest.write(chunk)
    if size != offer["size"] or digest.hexdigest() != offer["digest"]:
        raise ValueError("Checksum mismatch")


def install_update(offer):
    if not LOCK.acquire(blocking=False):
        raise RuntimeError("Update in progress")
    try:
        with tempfile.TemporaryDirectory(prefix="cadennce-") as tmp:
            verified = check_update()
            if not verified or verified != offer:
                raise ValueError("Release changed")
            package = Path(tmp) / "cadennce.deb"
            download(package, verified)
            for field, expected in [("Package", "cadennce"), ("Version", verified["version"] + "-1")]:
                actual = subprocess.check_output(["/usr/bin/dpkg-deb", "-f", str(package), field],
                                                 text=True, timeout=10).strip()
                if actual != expected:
                    raise ValueError("Unexpected package")
            subprocess.run(["/usr/bin/pkexec", "/usr/bin/dpkg", "--refuse-downgrade",
                            "--install", str(package)], check=True)
    finally:
        LOCK.release()
