#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

# Usage info
usage() {
  cat <<EOF
Usage: $0 [release-version]

Examples:
  $0          # Uses VERSION env var, or falls back to standard package name
  $0 50.0     # Packages standard zip AND dash2dock-lite-v50.0.zip
  $0 50.1     # Packages standard zip AND dash2dock-lite-v50.1.zip

Environment variables:
  VERSION     Optional release version string (e.g. "50.0")
EOF
  exit 1
}

if [ "${1:-}" = "-h" ] || [ "${1:-}" = "--help" ]; then
  usage
fi

REL_VERSION="${1:-${VERSION:-}}"

mkdir -p "$REPO_ROOT/artifacts/tmp"
stage=$(mktemp -d "$REPO_ROOT/artifacts/tmp/dock.XXXXXXXX")
trap 'rm -rf -- "$stage"' EXIT
BUILD_DIR="$stage/build"
if [[ -n $REL_VERSION && ! $REL_VERSION =~ ^v?[0-9][0-9A-Za-z._-]*$ ]]; then
  usage
fi
UUID="$(python3 -c "import json; print(json.load(open('$REPO_ROOT/metadata.json'))['uuid'])" 2>/dev/null || echo "dash2dock-lite@icedman.github.com")"
ZIP_FILE="$REPO_ROOT/artifacts/${UUID}.zip"

echo "==> Packaging ${UUID}..."

mkdir -p "$BUILD_DIR"

# Copy root metadata, styles, and docs
cp "$REPO_ROOT/metadata.json" "$BUILD_DIR/"
cp "$REPO_ROOT/stylesheet.css" "$BUILD_DIR/"
cp "$REPO_ROOT/LICENSE" "$BUILD_DIR/"
cp "$REPO_ROOT/README.md" "$BUILD_DIR/"
if [ -f "$REPO_ROOT/CHANGELOG.md" ]; then
  cp "$REPO_ROOT/CHANGELOG.md" "$BUILD_DIR/"
fi
if [ -f "$REPO_ROOT/RELEASES.md" ]; then
  cp "$REPO_ROOT/RELEASES.md" "$BUILD_DIR/"
fi

# Copy shipped root JS modules
cp "$REPO_ROOT"/*.js "$BUILD_DIR/"

# Copy component subdirectories
cp -r "$REPO_ROOT/apps" "$BUILD_DIR/"
cp -r "$REPO_ROOT/effects" "$BUILD_DIR/"
cp -r "$REPO_ROOT/preferences" "$BUILD_DIR/"
cp -r "$REPO_ROOT/themes" "$BUILD_DIR/"
cp -r "$REPO_ROOT/ui" "$BUILD_DIR/"

# Copy schemas (only source XML, never compiled cache)
mkdir -p "$BUILD_DIR/schemas"
cp "$REPO_ROOT/schemas"/*.xml "$BUILD_DIR/schemas/"

# Clean any non-distribution or obsolete files
rm -f "$BUILD_DIR/eslint.config.js"
rm -f "$BUILD_DIR/schemas/"*.compiled
rm -f "$BUILD_DIR/apps/mount-dash2dock-lite.desktop"
rm -f "$BUILD_DIR/"*_.js

# Package into zip
(
  cd "$BUILD_DIR"
  zip -qr "$stage/extension.zip" .
)
mv -f -- "$stage/extension.zip" "$ZIP_FILE"

echo "==> Successfully created standard EGO zip: ${ZIP_FILE} ($(du -h "$ZIP_FILE" | cut -f1))"

if [ -n "$REL_VERSION" ]; then
  # Strip leading 'v' if provided
  REL_VERSION="${REL_VERSION#v}"
  VERSIONED_ZIP="$REPO_ROOT/artifacts/dash2dock-lite-v${REL_VERSION}.zip"
  cp "$ZIP_FILE" "$stage/versioned.zip"
  mv -f -- "$stage/versioned.zip" "$VERSIONED_ZIP"
  for older in "$REPO_ROOT"/artifacts/dash2dock-lite-v[0-9]*.zip; do
    if [[ -f $older && $older != "$VERSIONED_ZIP" ]]; then rm -f -- "$older"; fi
  done
  echo "==> Created versioned release zip: ${VERSIONED_ZIP} ($(du -h "$VERSIONED_ZIP" | cut -f1))"
fi
