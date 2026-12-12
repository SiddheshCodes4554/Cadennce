#[tauri::command]
pub async fn translate_lyric_chunk(text: String) -> Result<String, String> {
    if text.trim().is_empty() || text.len() > 1_200 {
        return Err("Invalid lyric translation size".into());
    }
    #[cfg(target_os = "windows")]
    return fetch_translation(&text).await;
    #[cfg(target_os = "macos")]
    return fetch_translation_curl(&text).await;
    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    Err("Lyric translation is unavailable on this platform".into())
}

#[cfg(target_os = "macos")]
async fn fetch_translation_curl(text: &str) -> Result<String, String> {
    let owned = text.to_string();
    tokio::task::spawn_blocking(move || {
        let out = std::process::Command::new("/usr/bin/curl")
            .args([
                "-sS",
                "-f",
                "--max-time",
                "10",
                "--get",
                "https://translate.googleapis.com/translate_a/single",
                "--data-urlencode",
                "client=gtx",
                "--data-urlencode",
                "sl=auto",
                "--data-urlencode",
                "tl=en",
                "--data-urlencode",
                "dt=t",
                "--data-urlencode",
                "dj=1",
                "--data-urlencode",
                &format!("q={owned}"),
            ])
            .output()
            .map_err(|e| format!("Could not run curl: {e}"))?;
        if !out.status.success() {
            return Err(format!(
                "Google Translate request failed: {}",
                String::from_utf8_lossy(&out.stderr).trim()
            ));
        }
        if out.stdout.len() > 32_768 {
            return Err("Google Translate returned an oversized response".into());
        }
        String::from_utf8(out.stdout).map_err(|e| format!("Invalid UTF-8 response: {e}"))
    })
    .await
    .map_err(|e| e.to_string())?
}

#[cfg(target_os = "windows")]
async fn fetch_translation(text: &str) -> Result<String, String> {
    use std::future::IntoFuture;
    use std::time::Duration;
    use tokio::time::{timeout_at, Instant};
    use windows::{
        core::HSTRING,
        Foundation::Uri,
        Storage::Streams::DataReader,
        Web::Http::{
            Filters::{HttpBaseProtocolFilter, HttpCookieUsageBehavior},
            HttpClient, HttpCompletionOption, HttpMethod, HttpRequestMessage,
        },
    };

    let network_error = |error: windows::core::Error| {
        format!("Could not contact Google Translate ({:#010x})", error.code().0 as u32)
    };
    let deadline = Instant::now() + Duration::from_secs(10);
    let mut url = tauri::Url::parse("https://translate.googleapis.com/translate_a/single")
        .expect("translation endpoint is a valid URL");
    url.query_pairs_mut().extend_pairs([
        ("client", "gtx"),
        ("sl", "auto"),
        ("tl", "en"),
        ("dt", "t"),
        ("dj", "1"),
        ("q", text),
    ]);
    let filter = HttpBaseProtocolFilter::new().map_err(network_error)?;
    filter.SetAllowUI(false).map_err(network_error)?;
    filter.SetAllowAutoRedirect(false).map_err(network_error)?;
    filter
        .SetCookieUsageBehavior(HttpCookieUsageBehavior::NoCookies)
        .map_err(network_error)?;
    let client = HttpClient::Create(&filter).map_err(network_error)?;
    let uri = Uri::CreateUri(&HSTRING::from(url.as_str())).map_err(network_error)?;
    let request = HttpRequestMessage::Create(&HttpMethod::Get().map_err(network_error)?, &uri)
        .map_err(network_error)?;
    let pending = client
        .SendRequestWithOptionAsync(&request, HttpCompletionOption::ResponseHeadersRead)
        .map_err(network_error)?;
    let response = match timeout_at(deadline, pending.clone().into_future()).await {
        Ok(result) => result.map_err(network_error)?,
        Err(_) => {
            let _ = pending.Cancel();
            return Err("Google Translate timed out".into());
        }
    };
    if !response.IsSuccessStatusCode().map_err(network_error)? {
        return Err("Google Translate is temporarily unavailable".into());
    }
    let stream = response
        .Content()
        .and_then(|content| content.ReadAsInputStreamAsync())
        .map_err(network_error)?;
    let reader = match timeout_at(deadline, stream.clone().into_future()).await {
        Ok(result) => DataReader::CreateDataReader(&result.map_err(network_error)?)
            .map_err(network_error)?,
        Err(_) => {
            let _ = stream.Cancel();
            return Err("Google Translate timed out".into());
        }
    };
    const MAX_RESPONSE_BYTES: u32 = 32_768;
    let read = reader.LoadAsync(MAX_RESPONSE_BYTES + 1).map_err(network_error)?;
    let len = match timeout_at(deadline, read.clone().into_future()).await {
        Ok(result) => result.map_err(network_error)?,
        Err(_) => {
            let _ = read.Cancel();
            return Err("Google Translate timed out".into());
        }
    };
    if len > MAX_RESPONSE_BYTES {
        return Err("Google Translate returned an oversized response".into());
    }
    let body = reader.ReadString(len).map_err(network_error)?;
    Ok(body.to_string_lossy())
}

#[cfg(all(test, target_os = "windows"))]
mod tests {
    #[test]
    fn rejects_an_empty_lyric_request() {
        let result = tauri::async_runtime::block_on(super::translate_lyric_chunk("  ".into()));
        assert_eq!(result, Err("Invalid lyric translation size".into()));
    }

    #[test]
    #[ignore = "requires access to Google Translate"]
    fn translates_regional_text_over_windows_http() {
        let body = tauri::async_runtime::block_on(super::translate_lyric_chunk(
            "आज पाऊस पडत आहे.".into(),
        ))
        .expect("Google Translate request succeeds");
        let response: serde_json::Value = serde_json::from_str(&body).expect("valid JSON response");
        let translation = response["sentences"][0]["trans"]
            .as_str()
            .expect("translated sentence");
        assert!(translation.to_ascii_lowercase().contains("rain"));
    }
}
