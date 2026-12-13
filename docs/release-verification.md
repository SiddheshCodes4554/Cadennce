# Release verification

If an antivirus product names a threat or quarantines Cadennce, stop the installation. Keep protection enabled. Report the exact warning, operating system, filename, release URL, SHA-256 and scanner version to the maintainer. Redact personal file paths. A matching checksum alone cannot establish that a program is safe.

## Check a download

For releases that include `SHA256SUMS`, download it from the same GitHub release and compare the relevant entry. In PowerShell use `Get-FileHash .\Cadennce-Setup.exe -Algorithm SHA256`. On macOS use `shasum -a 256 Cadennce-Setup.pkg`. On Linux use `sha256sum cadennce.deb`.

For releases with GitHub build attestations, verify the file against this repository using the GitHub CLI. Replace the filename for other platforms. Check the workflow and tag in the result.

```sh
gh attestation verify cadennce.deb --repo SiddheshCodes4554/Cadennce --signer-workflow SiddheshCodes4554/Cadennce/.github/workflows/release.yml
```

A valid attestation identifies where the file was built. It does not establish OS trust or rule out malware. For Linux this is a standalone Debian package. It does not add a trusted APT repository.

## Maintainer setup

Protect release tags and restrict the GitHub environments below to reviewed release tags before granting signing access. Require a reviewer for signing jobs. Keep private keys and passwords out of the repository, issues and chat.

### Windows

Use the `windows-release` environment. Configure [Microsoft Artifact Signing](https://github.com/Azure/artifact-signing-action) with a public trust profile. Federate the Azure identity to the repository's Windows release environment through OIDC and grant only signing access on the chosen profile. Set environment variables `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`, `SIGNING_ENDPOINT`, `SIGNING_ACCOUNT`, `SIGNING_PROFILE` and `WINDOWS_SIGNING=true`.

The workflow timestamps and verifies the app and uninstaller before embedding them, then signs and verifies the outer wizard. Check the publisher on both downloads. A new signed file can still receive a reputation warning. For a suspected false positive, investigate the exact artifact before using [Microsoft's submission portal](https://www.microsoft.com/en-us/wdsi/filesubmission).

### macOS

Use the `macos-release` environment. Export the Developer ID Application and Developer ID Installer identities with private keys together into a password-protected PKCS#12 file. Store its Base64 encoding in the `APPLE_CERTIFICATES_P12` environment secret. Add secrets `APPLE_CERTIFICATES_PASSWORD`, `APPLE_ID` and `APPLE_PASSWORD` (an app-specific password). Set variables `APPLE_TEAM_ID`, `APPLE_SIGNING_IDENTITY` and `APPLE_INSTALLER_IDENTITY` (full certificate names including team ID), then `MACOS_SIGNING=true`.

Tauri signs and notarizes the app. The macOS script checks the app, signs the installer and disk image, submits both to Apple, staples their tickets and runs Gatekeeper assessments. See [Apple's notarization guide](https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution).

### Release checks

The signing switches are independent. With a switch off the corresponding build is for unsigned testing. With signing enabled, missing credentials or failed signature checks must block the draft. Check the signing results before publishing. Never describe an unsigned build as signed.

The release job updates ClamAV definitions, scans the five final downloads, checks their digests again and requests GitHub provenance before preparing the draft. A detection, scanner error or failed attestation stops publication. Investigate failures and retry after resolving them. Review the draft on clean systems before publishing. Scanners can miss threats, especially inside nested or unsupported formats.

Existing tags retain their original workflow. Use a new version and tag for changes. The in-app updater still checks GitHub asset digests over HTTPS and does not enforce these additional attestations at runtime.
