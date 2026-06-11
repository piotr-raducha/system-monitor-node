#!/usr/bin/env bash
set -euo pipefail

ENTRY="src/index.js"
BUNDLE="dist/bundle.cjs"
BLOB="dist/sea-prep.blob"
OUTPUT="dist/sysmon"
NODE_VERSION="$(node -p process.version)"
SENTINEL="NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2"

# ── 0. Clean ───────────────────────────────────────────
rm -rf dist
mkdir -p dist

# ── 1. Bundle ESM → CJS ────────────────────────────────
echo "📦 Bundling with esbuild..."
npx esbuild "$ENTRY" \
  --bundle \
  --platform=node \
  --target="node${NODE_VERSION#v}" \
  --format=cjs \
  --outfile="$BUNDLE" \
  --banner:js="#!/usr/bin/env node" \
  --log-level=warning
echo "   ✓ $BUNDLE created"

# ── 2. Generate SEA blob ───────────────────────────────
echo "🔵 Generating SEA blob..."
node --experimental-sea-config sea-config.json
echo "   ✓ $BLOB created"

# ── 3. Obtain monolithic Node binary ───────────────────
echo "📋 Obtaining Node.js binary..."
if [ "$(uname -s)" = "Darwin" ]; then
  ARCH="$(uname -m)"
  TARBALL="node-${NODE_VERSION}-darwin-${ARCH}.tar.gz"
  URL="https://nodejs.org/dist/${NODE_VERSION}/${TARBALL}"
  CACHE_DIR="${HOME}/.cache/sysmon-sea"
  CACHED_NODE="${CACHE_DIR}/node-${NODE_VERSION}-darwin-${ARCH}.bin"

  if [ ! -f "$CACHED_NODE" ]; then
    echo "   downloading ${TARBALL}..."
    mkdir -p "$CACHE_DIR"
    curl -fsSL "$URL" -o "${CACHE_DIR}/${TARBALL}"
    tar xzf "${CACHE_DIR}/${TARBALL}" -C "$CACHE_DIR"
    cp "${CACHE_DIR}/node-${NODE_VERSION}-darwin-${ARCH}/bin/node" "$CACHED_NODE"
    rm -rf "${CACHE_DIR}/node-${NODE_VERSION}-darwin-${ARCH}" "${CACHE_DIR}/${TARBALL}"
    echo "   ✓ cached"
  else
    echo "   ✓ using cached Node binary"
  fi
  cp "$CACHED_NODE" "$OUTPUT"
else
  cp "$(command -v node)" "$OUTPUT"
fi
echo "   ✓ $OUTPUT ready"

# ── 4. Inject SEA blob ─────────────────────────────────
echo "💉 Injecting SEA blob..."
xattr -cr "$OUTPUT" 2>/dev/null || true
codesign --force --remove-signature "$OUTPUT" 2>/dev/null || true

case "$(uname -s)" in
  Darwin)
    npx --yes postject "$OUTPUT" NODE_SEA_BLOB "$BLOB" \
      --sentinel-fuse "$SENTINEL" \
      --macho-segment-name NODE_SEA
    codesign --sign - "$OUTPUT" 2>/dev/null || true
    ;;
  Linux)
    npx --yes postject "$OUTPUT" NODE_SEA_BLOB "$BLOB" \
      --sentinel-fuse "$SENTINEL"
    ;;
esac

# ── 5. Finish ──────────────────────────────────────────
chmod +x "$OUTPUT"
echo ""
echo "✅ Done! Binary: $OUTPUT ($(du -h "$OUTPUT" | cut -f1))"
echo "   Run: ./$OUTPUT"
echo "   Run: ./$OUTPUT --live"
