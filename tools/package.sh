#!/bin/sh
# Builds dist/test-tick-<version>.zip from extension/, with manifest.json at the root of the zip,
# ready to upload to the Chrome Web Store. The version comes from extension/manifest.json.
# Uses Python's zipfile module because Git Bash on Windows has no `zip`.
set -eu

cd "$(dirname "$0")/.."
version=$(node -p "require('./extension/manifest.json').version")
py=$(command -v python || command -v python3)
out="dist/test-tick-$version.zip"

mkdir -p dist
rm -f "$out"
(cd extension && "$py" -m zipfile -c "../$out" *)
echo "Built $out"
