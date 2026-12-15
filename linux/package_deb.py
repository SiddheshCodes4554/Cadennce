"""Build a portable Debian package from the production frontend on stdin."""
from io import BytesIO
import json
import os
from pathlib import Path
import sys
import tarfile


def archive(files):
    stream = BytesIO()
    with tarfile.open(fileobj=stream, mode="w:gz", format=tarfile.USTAR_FORMAT) as tar:
        seen_dirs = set()
        for name, data, mode in files:
            parts = name.split("/")[:-1]
            for i in range(len(parts) + 1):
                dir_path = "./" + "/".join(parts[:i]) + ("/" if i > 0 else "")
                if dir_path not in seen_dirs:
                    seen_dirs.add(dir_path)
                    dinfo = tarfile.TarInfo(dir_path)
                    dinfo.type = tarfile.DIRTYPE
                    dinfo.mode = 0o755
                    dinfo.uname = dinfo.gname = "root"
                    tar.addfile(dinfo)
            info = tarfile.TarInfo("./" + name)
            info.mode, info.size = mode, len(data)
            info.uname = info.gname = "root"
            tar.addfile(info, BytesIO(data))
    return stream.getvalue()


def member(name, data):
    header = f"{name + '/':<16}{0:<12}{0:<6}{0:<6}{'100644':<8}{len(data):<10}`\n"
    assert len(header) == 60
    return header.encode() + data + (b"\n" if len(data) % 2 else b"")


def build(html):
    version = json.loads(Path("package.json").read_text())["version"]
    revision = int(os.environ.get("CADENNCE_DEB_REVISION", "1"))
    if revision < 1:
        raise ValueError("Invalid Debian revision")
    control = f"""Package: cadennce
Version: {version}-{revision}
Architecture: all
Section: sound
Priority: optional
Homepage: https://github.com/SiddheshCodes4554/Cadennce
Maintainer: Cadennce <SiddheshCodes4554@users.noreply.github.com>
Depends: python3 (>= 3.9), python3-gi, python3-dbus, gir1.2-gtk-3.0, gir1.2-webkit2-4.1, libwebkit2gtk-4.1-0 (>= 2.44), pulseaudio-utils, ca-certificates, pkexec
Description: Cadennce desktop lyrics and vinyl player
 Synchronized lyrics and turntable controls for Linux MPRIS players.
"""
    desktop = b"""[Desktop Entry]
Type=Application
Name=Cadennce
Comment=View synced lyrics and control your music
Exec=cadennce
Icon=cadennce
Terminal=false
Categories=AudioVideo;Audio;Player;
Keywords=lyrics;music;vinyl;MPRIS;
StartupNotify=true
"""
    source = Path("linux/cadennce.py").read_bytes().replace(b"\r\n", b"\n")
    compile(source, "cadennce.py", "exec")
    updates = Path("linux/updates.py").read_bytes().replace(b"\r\n", b"\n")
    compile(updates, "updates.py", "exec")
    files = [
        ("usr/share/cadennce/updates.py", updates, 0o644),
        ("usr/share/cadennce/version", version.encode(), 0o644),
        ("usr/bin/cadennce", b"#!/bin/sh\nexec /usr/bin/python3 -I /usr/share/cadennce/cadennce.py\n", 0o755),
        ("usr/share/cadennce/cadennce.py", source, 0o644),
        ("usr/share/cadennce/index.html", html, 0o644),
        ("usr/share/applications/cadennce.desktop", desktop, 0o644),
        ("usr/share/metainfo/app.cadennce.desktop.metainfo.xml",
         Path("linux/app.cadennce.desktop.metainfo.xml").read_bytes(), 0o644),
        ("usr/share/icons/hicolor/128x128/apps/cadennce.png",
         Path("src-tauri/icons/128x128.png").read_bytes(), 0o644),
    ]
    target = Path(f"src-tauri/target/release/bundle/deb/cadennce_{version}-{revision}_all.deb")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(b"!<arch>\n" + member("debian-binary", b"2.0\n") +
                       member("control.tar.gz", archive([("control", control.encode(), 0o644)])) +
                       member("data.tar.gz", archive(files)))
    print(target.resolve())


if __name__ == "__main__":
    build(sys.stdin.buffer.read())
