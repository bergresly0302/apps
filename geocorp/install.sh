#!/usr/bin/env bash
# Download, build, install, and run GeoCorp on Linux or macOS.
set -Eeuo pipefail

REPOSITORY="${GEOCORP_REPOSITORY:-bergresly0302/apps}"
REF="${GEOCORP_REF:-arena/61fd2934-apps}"
APP_HOME="${GEOCORP_HOME:-${XDG_DATA_HOME:-$HOME/.local/share}/geocorp}"
APP_DIR="$APP_HOME/app"
DATA_ROOT="${GEOCORP_DATA_ROOT:-$APP_HOME}"
PORT="${PORT:-5173}"
TMP_DIR="$(mktemp -d)"

cleanup() { rm -rf "$TMP_DIR"; }
trap cleanup EXIT

say() { printf '\n[GeoCorp] %s\n' "$*"; }
fail() { printf '\n[GeoCorp] ERROR: %s\n' "$*" >&2; exit 1; }

command -v node >/dev/null 2>&1 || fail "Node.js 20 or newer is required. Install it from https://nodejs.org/ (or your OS package manager), then run this installer again."
command -v npm >/dev/null 2>&1 || fail "npm is required. Install Node.js 20 or newer, then run this installer again."
command -v curl >/dev/null 2>&1 || fail "curl is required to download GeoCorp."
command -v unzip >/dev/null 2>&1 || fail "unzip is required to unpack GeoCorp."
node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 20 ? 0 : 1)' || fail "Node.js 20 or newer is required; found $(node --version)."

ARCHIVE_URL="https://codeload.github.com/$REPOSITORY/zip/refs/heads/$REF"
say "Downloading $REPOSITORY ($REF)"
curl --fail --location --silent --show-error "$ARCHIVE_URL" --output "$TMP_DIR/geocorp.zip" || fail "Could not download the source archive. Check the repository/ref and internet connection."
unzip -q "$TMP_DIR/geocorp.zip" -d "$TMP_DIR/source" || fail "The downloaded archive could not be unpacked."
SOURCE_DIR="$(find "$TMP_DIR/source" -mindepth 1 -maxdepth 1 -type d -print -quit)"
[ -n "$SOURCE_DIR" ] && [ -f "$SOURCE_DIR/package.json" ] || fail "The archive did not contain a GeoCorp project."

say "Installing dependencies and building the application and embedded server"
(cd "$SOURCE_DIR" && npm ci && npm run build) || fail "Build failed. Your existing installation was left untouched."

mkdir -p "$APP_HOME" "$DATA_ROOT"
NEW_DIR="$APP_HOME/app.new"
rm -rf "$NEW_DIR"
mkdir -p "$NEW_DIR"
cp -a "$SOURCE_DIR/." "$NEW_DIR/"
if [ -d "$APP_DIR" ]; then
  OLD_DIR="$APP_HOME/app.old"
  rm -rf "$OLD_DIR"
  mv "$APP_DIR" "$OLD_DIR"
  mv "$NEW_DIR" "$APP_DIR"
  rm -rf "$OLD_DIR"
else
  mv "$NEW_DIR" "$APP_DIR"
fi

cat > "$APP_HOME/GeoCorp" <<EOF
#!/usr/bin/env bash
set -Eeuo pipefail
export GEOCORP_DATA_ROOT="\${GEOCORP_DATA_ROOT:-$DATA_ROOT}"
export PORT="\${PORT:-$PORT}"
export HOST="\${HOST:-127.0.0.1}"
cd "$APP_DIR"
node dist-server/production-server.mjs &
server_pid=\$!
trap 'kill "\$server_pid" 2>/dev/null || true' EXIT INT TERM
for _ in {1..40}; do
  if curl --silent --fail "http://127.0.0.1:\$PORT/" >/dev/null; then break; fi
  sleep 0.25
done
if command -v xdg-open >/dev/null 2>&1; then xdg-open "http://127.0.0.1:\$PORT/" >/dev/null 2>&1 || true
elif command -v open >/dev/null 2>&1; then open "http://127.0.0.1:\$PORT/" >/dev/null 2>&1 || true
fi
printf 'GeoCorp is running at http://localhost:%s (data: %s/data)\\nPress Ctrl+C to stop.\\n' "\$PORT" "\$GEOCORP_DATA_ROOT"
wait "\$server_pid"
EOF
chmod +x "$APP_HOME/GeoCorp"

if [ "$(uname -s)" = Linux ]; then
  BIN_DIR="${HOME}/.local/bin"
  mkdir -p "$BIN_DIR"
  ln -sf "$APP_HOME/GeoCorp" "$BIN_DIR/geocorp"
  if command -v xdg-user-dir >/dev/null 2>&1; then DESKTOP_DIR="$(xdg-user-dir DESKTOP 2>/dev/null || true)"; else DESKTOP_DIR="$HOME/Desktop"; fi
  if [ -n "$DESKTOP_DIR" ] && [ -d "$DESKTOP_DIR" ]; then
    cat > "$DESKTOP_DIR/GeoCorp.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=GeoCorp
Comment=Company mapping and management
Exec=$APP_HOME/GeoCorp
Terminal=true
Categories=Office;Utility;
EOF
    chmod +x "$DESKTOP_DIR/GeoCorp.desktop"
  fi
fi

say "Installation complete. Starting GeoCorp."
exec "$APP_HOME/GeoCorp"
