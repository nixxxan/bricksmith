#!/bin/bash
# Bricksmith 1-line macOS installer (avoids macOS Gatekeeper quarantine popups).
# Usage: curl -fsSL https://bricksmith.dev/install-mac.sh | bash
set -euo pipefail

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo "Downloading latest Bricksmith for Mac…"
curl -fL --progress-bar -o "$TMP/installer.zip" "https://github.com/nixxxan/bricksmith-updates/releases/latest/download/Bricksmith-mac-installer.zip"
ditto -x -k "$TMP/installer.zip" "$TMP/unpacked"
xattr -cr "$TMP/unpacked" 2>/dev/null || true
chmod +x "$TMP/unpacked/Bricksmith/Install Bricksmith.command"
bash "$TMP/unpacked/Bricksmith/Install Bricksmith.command"
