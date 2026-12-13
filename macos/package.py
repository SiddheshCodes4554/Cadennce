"""Build a per-user macOS Installer package from the universal Tauri bundle."""
import json
from pathlib import Path
import plistlib
import subprocess
from tempfile import TemporaryDirectory
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
BUNDLE = ROOT / "src-tauri/target/universal-apple-darwin/release/bundle"
CONFIG = json.loads((ROOT / "src-tauri/tauri.conf.json").read_text())
VERSION = CONFIG["version"]
PACKAGE = CONFIG["identifier"] + ".installer"


def make_distribution(work):
    resources = work / "resources"
    resources.mkdir()
    pages = {
        "welcome": ("Welcome to Cadennce", "Follow synced lyrics or put a record on screen while Spotify or Music plays.",
                    "Quit Cadennce before continuing. Setup installs the app in the Applications folder in your home directory."),
        "conclusion": ("Ready to listen", "Open Finder and choose Go &gt; Home &gt; Applications. Open Cadennce and play a song.",
                       "To get future versions, open Settings &gt; Playback &amp; lyrics &gt; App updates."),
    }
    doc = ET.Element("installer-gui-script", {"minSpecVersion": "2"})
    ET.SubElement(doc, "title").text = "Cadennce"
    ET.SubElement(doc, "options", customize="never", requireScripts="false", hostArchitectures="arm64,x86_64")
    # The updater replaces the app in place, so keep the bundle user-writable.
    ET.SubElement(doc, "domains", enable_currentUserHome="true", enable_localSystem="false", enable_anywhere="false")
    for name, (heading, intro, detail) in pages.items():
        filename = name + ".html"
        (resources / filename).write_text(f"""<!doctype html><html><head><meta charset="utf-8">
<style>body{{font:14px -apple-system,sans-serif;line-height:1.5;margin:18px}}
header{{background:#271c1a;color:#ffac80;padding:15px;font:italic 30px Georgia}}
h2{{font-size:19px;margin-bottom:5px}}</style></head><body>
<header>Cadennce &nbsp; &middot; &nbsp; {VERSION}</header>
<h2>{heading}</h2><p>{intro}</p><p>{detail}</p></body></html>""", encoding="utf-8")
        ET.SubElement(doc, name, file=filename, **{"mime-type": "text/html"})
    outline = ET.SubElement(doc, "choices-outline")
    ET.SubElement(outline, "line", choice="app")
    choice = ET.SubElement(doc, "choice", id="app", title="Cadennce", visible="false")
    ET.SubElement(choice, "pkg-ref", id=PACKAGE)
    ET.SubElement(doc, "pkg-ref", id=PACKAGE, version=VERSION).text = "app.pkg"
    ET.ElementTree(doc).write(work / "Distribution.xml", encoding="utf-8", xml_declaration=True)


def build():
    app = BUNDLE / "macos/Cadennce.app"
    info = plistlib.loads((app / "Contents/Info.plist").read_bytes())
    if info["CFBundleShortVersionString"] != VERSION or info["CFBundleIdentifier"] != CONFIG["identifier"]:
        raise ValueError("Unexpected app identifier or version")
    binary = app / "Contents/MacOS" / info["CFBundleExecutable"]
    subprocess.run(["lipo", str(binary), "-verify_arch", "arm64", "x86_64"], check=True)
    destination = BUNDLE / "pkg/Cadennce-Setup.pkg"
    destination.parent.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=destination.parent) as tmp:
        work = Path(tmp)
        make_distribution(work)
        def run(*args):
            subprocess.run(args, cwd=work, check=True)
        run("ditto", str(app), "root/Cadennce.app")
        run("pkgbuild", "--analyze", "--root", "root", "components.plist")
        components = plistlib.loads((work / "components.plist").read_bytes())
        for component in components:
            component.update(BundleIsRelocatable=False, BundleIsVersionChecked=True, BundleOverwriteAction="upgrade")
        (work / "components.plist").write_bytes(plistlib.dumps(components))
        run("pkgbuild", "--root", "root", "--component-plist", "components.plist",
            "--identifier", PACKAGE, "--version", VERSION, "--install-location", "/Applications", "app.pkg")
        run("productbuild", "--distribution", "Distribution.xml", "--resources", "resources",
            "--package-path", ".", "setup.pkg")
        run("pkgutil", "--expand", "setup.pkg", "expanded")
        run("installer", "-showChoicesXML", "-pkg", "setup.pkg", "-target", "CurrentUserHomeDirectory")
        (work / "setup.pkg").replace(destination)
    print(destination)


if __name__ == "__main__":
    build()
