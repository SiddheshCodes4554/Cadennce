#!/bin/bash
# Run on a macOS release runner with both Developer ID identities installed.
set -euo pipefail
: "${APPLE_SIGNING_IDENTITY:?Missing Developer ID Application identity}"
: "${INSTALLER_IDENTITY:?Missing Developer ID Installer identity}"
: "${APPLE_ID:?Missing Apple ID}" "${APPLE_PASSWORD:?Missing app-specific password}" "${APPLE_TEAM_ID:?Missing team}"
[[ "$APPLE_SIGNING_IDENTITY" == "Developer ID Application: "* && "$INSTALLER_IDENTITY" == "Developer ID Installer: "* ]]

# Tauri signs and notarizes the app before packaging it into either container.
npm run build:macos
bundle=src-tauri/target/universal-apple-darwin/release/bundle
app="$bundle/macos/Cadennce.app"
pkg="$bundle/pkg/Cadennce-Setup.pkg"
images=("$bundle"/dmg/*.dmg)
[[ ${#images[@]} == 1 && -f "${images[0]}" ]]
dmg="${images[0]}"

codesign --verify --deep --strict "$app"
xcrun stapler validate "$app"
spctl --assess --type execute "$app"
productsign --sign "$INSTALLER_IDENTITY" --timestamp "$pkg" "$bundle/pkg/signed.pkg"
mv "$bundle/pkg/signed.pkg" "$pkg"
pkgutil --check-signature "$pkg"
codesign --force --timestamp --sign "$APPLE_SIGNING_IDENTITY" "$dmg"
codesign --verify --strict "$dmg"

for file in "$pkg" "$dmg"; do
  xcrun notarytool submit "$file" --apple-id "$APPLE_ID" --team-id "$APPLE_TEAM_ID" --password "$APPLE_PASSWORD" --wait
  xcrun stapler staple "$file"
  xcrun stapler validate "$file"
done
spctl --assess --type install "$pkg"
spctl --assess --type open --context context:primary-signature "$dmg"
