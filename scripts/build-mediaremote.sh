#!/usr/bin/env bash
set -euo pipefail

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "build-mediaremote.sh only runs on macOS" >&2
  exit 1
fi

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SOURCE_DIR="$APP_DIR/native/mediaremote"
OUTPUT_DIR="$APP_DIR/resources/mediaremote"
LIBRARY="$OUTPUT_DIR/libMediaRemoteAdapter.dylib"

mkdir -p "$OUTPUT_DIR"

xcrun clang -dynamiclib -O2 -fobjc-arc -fvisibility=default \
  -arch x86_64 -arch arm64 \
  -mmacosx-version-min=11.0 \
  -I "$SOURCE_DIR/include" -I "$SOURCE_DIR/src" \
  -framework Foundation -framework AppKit -framework ImageIO \
  -framework UniformTypeIdentifiers \
  -install_name @rpath/libMediaRemoteAdapter.dylib \
  "$SOURCE_DIR"/src/adapter/*.m \
  "$SOURCE_DIR"/src/private/*.m \
  "$SOURCE_DIR"/src/utility/*.m \
  -o "$LIBRARY"

codesign --force --sign - "$LIBRARY"
cp "$SOURCE_DIR/LICENSE" "$OUTPUT_DIR/LICENSE"

xcrun nm -gU -arch x86_64 "$LIBRARY" | grep -w _adapter_stream >/dev/null
xcrun nm -gU -arch arm64 "$LIBRARY" | grep -w _adapter_stream >/dev/null

echo "Built $LIBRARY"
