//! Updates for the portable Windows executable and the macOS app bundle.
//! Only GitHub release metadata determines the download and its SHA-256.
//! The webview can confirm an offer, never supply a URL or destination.
use semver::Version;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::{fs, path::Path, process::Command, sync::Mutex};

const API: &str = "https://api.github.com/repos/SiddheshCodes4554/Cadennce/releases/latest";
const REPO: &str = "https://github.com/SiddheshCodes4554/Cadennce/releases/download";
const CURRENT: &str = env!("CARGO_PKG_VERSION");
const ASSET: &str = if cfg!(target_os = "macos") {
    "cadennce.dmg"
} else {
    "cadennce.exe"
};
const MAX_SIZE: u64 = 200 * 1024 * 1024;
static INSTALL: Mutex<()> = Mutex::new(());

#[derive(Deserialize)]
struct Release {
    tag_name: String,
    draft: bool,
    prerelease: bool,
    assets: Vec<Asset>,
}
#[derive(Deserialize)]
struct Asset {
    name: String,
    size: u64,
    digest: Option<String>,
    state: String,
}
#[derive(Debug, Serialize, Deserialize, PartialEq)]
pub(crate) struct Offer {
    version: String,
    size: u64,
    digest: String,
}

fn select(release: Release, current: &str) -> Result<Option<Offer>, String> {
    let tag = release
        .tag_name
        .strip_prefix('v')
        .ok_or("Invalid release tag")?;
    let version = Version::parse(tag).map_err(|_| "Invalid version")?;
    if release.draft
        || release.prerelease
        || !version.pre.is_empty()
        || !version.build.is_empty()
        || version <= Version::parse(current).map_err(|_| "Invalid app version")?
    {
        return Ok(None);
    }
    let asset = release
        .assets
        .into_iter()
        .find(|a| a.name == ASSET && a.state == "uploaded")
        .ok_or("This release is missing the desktop package")?;
    let digest = asset
        .digest
        .and_then(|s| s.strip_prefix("sha256:").map(str::to_owned))
        .filter(|s| s.len() == 64 && s.bytes().all(|b| b.is_ascii_hexdigit()))
        .ok_or("Missing release checksum")?;
    if !(1..=MAX_SIZE).contains(&asset.size) {
        return Err("Invalid package size".into());
    }
    Ok(Some(Offer {
        version: version.to_string(),
        size: asset.size,
        digest,
    }))
}

// A portable copy must never change the installed app's Windows entry.
#[cfg(windows)]
pub(crate) fn refresh_installed_version() {
    use winreg::{enums::*, RegKey};
    let Ok(key) = RegKey::predef(HKEY_CURRENT_USER).open_subkey_with_flags(
        r"Software\Microsoft\Windows\CurrentVersion\Uninstall\Cadennce",
        KEY_READ | KEY_SET_VALUE,
    ) else {
        return;
    };
    let Ok(home) = key.get_value::<std::ffi::OsString, _>("InstallLocation") else {
        return;
    };
    if std::env::current_exe().ok().as_deref()
        == Some(Path::new(&home).join("cadennce.exe").as_path())
    {
        let _ = key.set_value("DisplayVersion", &CURRENT);
    }
}

#[cfg(windows)]
fn download(url: &str, dest: &Path, limit: u64, seconds: u64) -> Result<(), String> {
    use std::io::Write;
    use windows::{
        core::HSTRING,
        Foundation::Uri,
        Storage::Streams::DataReader,
        Web::Http::{
            Filters::{HttpBaseProtocolFilter, HttpCookieUsageBehavior},
            HttpClient, HttpCompletionOption, HttpMethod, HttpRequestMessage,
        },
    };
    let fetch = async {
        let filter = HttpBaseProtocolFilter::new()?;
        filter.SetAllowUI(false)?;
        filter.SetCookieUsageBehavior(HttpCookieUsageBehavior::NoCookies)?;
        let client = HttpClient::Create(&filter)?;
        let uri = Uri::CreateUri(&HSTRING::from(url))?;
        let request = HttpRequestMessage::Create(&HttpMethod::Get()?, &uri)?;
        request.Headers()?.Append(
            &HSTRING::from("User-Agent"),
            &HSTRING::from("Cadennce-Updater"),
        )?;
        request
            .Headers()?
            .Append(&HSTRING::from("Cache-Control"), &HSTRING::from("no-cache"))?;
        let response = client
            .SendRequestWithOptionAsync(&request, HttpCompletionOption::ResponseHeadersRead)?
            .await?;
        response.EnsureSuccessStatusCode()?;
        let final_url = response.RequestMessage()?.RequestUri()?;
        if final_url.SchemeName()?.to_string_lossy() != "https" {
            return Err(windows::core::Error::from_hresult(windows::core::HRESULT(
                0x80070005u32 as i32,
            )));
        }
        let reader =
            DataReader::CreateDataReader(&response.Content()?.ReadAsInputStreamAsync()?.await?)?;
        let mut file = fs::File::create(dest)?;
        let mut size = 0;
        let mut buf = vec![0u8; 65536];
        loop {
            let count = reader.LoadAsync(buf.len() as u32)?.await? as usize;
            if count == 0 {
                break;
            }
            size += count as u64;
            if size > limit {
                return Err(windows::core::Error::from_hresult(windows::core::HRESULT(
                    0x800700DFu32 as i32,
                )));
            }
            reader.ReadBytes(&mut buf[..count])?;
            file.write_all(&buf[..count])?;
        }
        file.sync_all()?;
        Ok::<(), windows::core::Error>(())
    };
    tokio::runtime::Handle::current().block_on(async {
        tokio::time::timeout(std::time::Duration::from_secs(seconds), fetch)
            .await
            .map_err(|_| "Request timed out")?
            .map_err(|e| e.to_string())
    })
}

#[cfg(not(windows))]
fn download(url: &str, dest: &Path, limit: u64, seconds: u64) -> Result<(), String> {
    let mut curl = Command::new("/usr/bin/curl");
    let status = curl
        .args([
            "-q",
            "--silent",
            "--fail",
            "--location",
            "--proto",
            "=https",
            "--proto-redir",
            "=https",
            "--max-redirs",
            "5",
            "--connect-timeout",
            "10",
            "--max-time",
            &seconds.to_string(),
            "--max-filesize",
            &limit.to_string(),
            "--user-agent",
            "Cadennce-Updater",
            "--output",
        ])
        .arg(dest)
        .arg(url)
        .status()
        .map_err(|_| "Could not start system curl")?;
    if !status.success() || fs::metadata(dest).map_err(|_| "Missing download")?.len() > limit {
        return Err("Download failed".into());
    }
    Ok(())
}

fn latest() -> Result<Option<Offer>, String> {
    let tmp = tempfile::tempdir().map_err(|_| "Temporary storage unavailable")?;
    let path = tmp.path().join("release.json");
    download(API, &path, 2_000_000, 20)?;
    let data = fs::read(path).map_err(|_| "Could not read release")?;
    select(
        serde_json::from_slice(&data).map_err(|_| "Invalid release")?,
        CURRENT,
    )
}

fn verify(path: &Path, offer: &Offer) -> Result<(), String> {
    let mut input = fs::File::open(path).map_err(|_| "Missing package")?;
    let mut hash = Sha256::new();
    use std::io::Read;
    let mut buf = vec![0u8; 65536];
    let mut size = 0;
    loop {
        let n = input
            .read(&mut buf)
            .map_err(|_| "Could not verify package")?;
        if n == 0 {
            break;
        }
        hash.update(&buf[..n]);
        size += n as u64;
    }
    let actual = hash
        .finalize()
        .iter()
        .map(|b| format!("{b:02x}"))
        .collect::<String>();
    if size != offer.size || actual != offer.digest {
        return Err("Checksum mismatch".into());
    }
    Ok(())
}

fn replace(
    target: &Path,
    staged: &Path,
    launch: impl FnOnce() -> std::io::Result<()>,
) -> Result<(), String> {
    let backup = staged.with_file_name("previous");
    fs::rename(target, &backup).map_err(|_| "Cannot move current app")?;
    if let Err(error) = fs::rename(staged, target) {
        fs::rename(&backup, target).map_err(|_| "Restore failed")?;
        return Err(error.to_string());
    }
    if let Err(error) = launch() {
        fs::rename(target, staged).map_err(|_| "Cannot undo update")?;
        fs::rename(&backup, target).map_err(|_| "Restore failed")?;
        return Err(error.to_string());
    }
    Ok(())
}

#[cfg(target_os = "macos")]
fn extract(image: &Path, dir: &Path, version: &str) -> Result<std::path::PathBuf, String> {
    let mount = dir.join("volume");
    let staged = dir.join("Cadennce.app");
    let status = Command::new("/usr/bin/hdiutil")
        .args(["attach", "-readonly", "-nobrowse", "-mountpoint"])
        .arg(&mount)
        .arg(image)
        .status()
        .map_err(|e| e.to_string())?;
    if !status.success() {
        return Err("Could not mount package".into());
    }
    let copy = Command::new("/usr/bin/ditto")
        .arg(mount.join("Cadennce.app"))
        .arg(&staged)
        .status();
    let detached = Command::new("/usr/bin/hdiutil")
        .arg("detach")
        .arg(&mount)
        .status();
    if !detached.is_ok_and(|s| s.success()) || !copy.is_ok_and(|s| s.success()) {
        return Err("Could not extract app".into());
    }
    for (key, expected) in [
        ("CFBundleIdentifier", "app.cadennce.desktop"),
        ("CFBundleShortVersionString", version),
    ] {
        let output = Command::new("/usr/bin/plutil")
            .args(["-extract", key, "raw", "-o", "-"])
            .arg(staged.join("Contents/Info.plist"))
            .output()
            .map_err(|e| e.to_string())?;
        if !output.status.success() || String::from_utf8_lossy(&output.stdout).trim() != expected {
            return Err("Wrong app bundle".into());
        }
    }
    Ok(staged)
}

fn install(offer: Offer) -> Result<(), String> {
    let _lock = INSTALL.try_lock().map_err(|_| "Installation in progress")?;
    if cfg!(debug_assertions) || !cfg!(any(windows, target_os = "macos")) {
        return Err("Use the release build".into());
    }
    if latest()?.as_ref() != Some(&offer) {
        return Err("Release changed".into());
    }
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    #[cfg(target_os = "macos")]
    let target = exe
        .ancestors()
        .nth(3)
        .filter(|p| p.extension().is_some_and(|e| e == "app"))
        .ok_or("Run from Applications")?;
    #[cfg(not(target_os = "macos"))]
    let target = exe.as_path();
    let dir = tempfile::Builder::new()
        .prefix(".cadennce-update-")
        .tempdir_in(target.parent().ok_or("No parent")?)
        .map_err(|_| "App folder is not writable")?;
    let package = dir.path().join(ASSET);
    download(
        &format!("{REPO}/v{}/{ASSET}", offer.version),
        &package,
        offer.size,
        150,
    )?;
    verify(&package, &offer)?;
    #[cfg(target_os = "macos")]
    let staged = extract(&package, dir.path(), &offer.version)?;
    #[cfg(not(target_os = "macos"))]
    let staged = package;
    let result = replace(target, &staged, || {
        #[cfg(target_os = "macos")]
        if !Command::new("/usr/bin/open")
            .arg("-n")
            .arg(target)
            .status()?
            .success()
        {
            return Err(std::io::Error::other("Launch failed"));
        }
        #[cfg(not(target_os = "macos"))]
        Command::new(target).spawn()?;
        Ok(())
    });
    // Keep the backup if the OS could not restore it.
    if result.is_err() && dir.path().join("previous").exists() {
        let _ = dir.keep();
    }
    result
}

#[tauri::command]
pub(crate) async fn check_update(window: tauri::WebviewWindow) -> Result<Option<Offer>, String> {
    if window.label() != "main" {
        return Err("Main window required".into());
    }
    tokio::task::spawn_blocking(latest)
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub(crate) async fn install_update(
    window: tauri::WebviewWindow,
    app: tauri::AppHandle,
    offer: Offer,
) -> Result<(), String> {
    if window.label() != "main" {
        return Err("Main window required".into());
    }
    tokio::task::spawn_blocking(move || install(offer))
        .await
        .map_err(|e| e.to_string())??;
    app.exit(0);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    fn release(tag: &str) -> Release {
        Release {
            tag_name: tag.into(),
            draft: false,
            prerelease: false,
            assets: vec![Asset {
                name: ASSET.into(),
                size: 3,
                digest: Some(format!("sha256:{}", "a".repeat(64))),
                state: "uploaded".into(),
            }],
        }
    }
    #[test]
    fn only_new_stable_versions() {
        for tag in ["v1.2.0", "v1.1.9", "v1.3.0-beta.1"] {
            assert!(select(release(tag), "1.2.0").unwrap().is_none())
        }
        assert_eq!(
            select(release("v1.10.0"), "1.2.0")
                .unwrap()
                .unwrap()
                .version,
            "1.10.0"
        );
        assert!(select(release("v../other"), "1.2.0").is_err());
        let mut r = release("v1.3.0");
        r.prerelease = true;
        assert!(select(r, "1.2.0").unwrap().is_none());
    }
    #[test]
    fn missing_or_wrong_package_is_rejected() {
        let mut r = release("v2.0.0");
        r.assets[0].digest = None;
        assert!(select(r, "1.2.0").is_err());
        let mut r = release("v2.0.0");
        r.assets[0].name = "other.exe".into();
        assert!(select(r, "1.2.0").is_err());
    }
    #[test]
    fn integrity_and_rollback() {
        let dir = tempfile::tempdir().unwrap();
        let installed = dir.path().join("old");
        let package = dir.path().join("new");
        fs::write(&installed, b"old").unwrap();
        fs::write(&package, b"abc").unwrap();
        let mut offer = select(release("v2.0.0"), "1.2.0").unwrap().unwrap();
        assert!(verify(&package, &offer).is_err());
        offer.digest = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad".into();
        verify(&package, &offer).unwrap();
        assert!(replace(&installed, &package, || Err(std::io::Error::other(
            "launch failed"
        )))
        .is_err());
        assert_eq!(fs::read(&installed).unwrap(), b"old");
        replace(&installed, &package, || Ok(())).unwrap();
        assert_eq!(fs::read(&installed).unwrap(), b"abc");
    }
    #[cfg(windows)]
    #[test]
    fn replace_running_executable() {
        // Only operate on a private copy. Keep the original process alive
        // until the replacement has actually run from the original path.
        let dir = tempfile::tempdir().unwrap();
        let installed = dir.path().join("Cadennce test.exe");
        let staged = dir.path().join("new.exe");
        let exe = std::env::current_exe().unwrap();
        fs::copy(&exe, &installed).unwrap();
        fs::copy(&exe, &staged).unwrap();
        let mut running = Command::new(&installed)
            .args(["--ignored", "--exact", "updates::tests::hold_for_swap"])
            .spawn()
            .unwrap();
        let result = replace(&installed, &staged, || {
            let status = Command::new(&installed)
                .args(["--exact", "updates::tests::only_new_stable_versions"])
                .status()?;
            assert!(status.success());
            Ok(())
        });
        assert!(running.try_wait().unwrap().is_none());
        running.kill().unwrap();
        running.wait().unwrap();
        result.unwrap();
    }

    #[cfg(windows)]
    #[test]
    #[ignore = "child of replace_running_executable"]
    fn hold_for_swap() {
        std::thread::sleep(std::time::Duration::from_secs(15));
    }

    #[test]
    #[ignore = "requires GitHub connectivity"]
    fn live_release_check() {
        tauri::async_runtime::block_on(async {
            tokio::task::spawn_blocking(latest).await.unwrap().unwrap()
        });
    }
}
