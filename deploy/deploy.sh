#!/usr/bin/env bash
set -euo pipefail

APP_DIR="$(cd "$1" && pwd)"   # e.g. /home/USER/apps/app/production
RELEASE="$2"                  # e.g. 20261209123000-ab12cd3
API_BASE_URL="$3"             # written into config.json

RELEASES="$APP_DIR/releases"
NEW="$RELEASES/$RELEASE"
TARBALL="$APP_DIR/$RELEASE.tar.gz"

[ -f "$TARBALL" ] || { echo "Missing $TARBALL"; exit 1; }

# Refuse anything that isn't a plain https URL (also keeps the JSON valid).
case "$API_BASE_URL" in
  https://*) ;;
  *) echo "API_BASE_URL must start with https://"; exit 1 ;;
esac
case "$API_BASE_URL" in
  *\"* | *\\* | *" "*) echo "API_BASE_URL contains invalid characters"; exit 1 ;;
esac

# Unpack the release
mkdir -p "$NEW"
tar -xzf "$TARBALL" -C "$NEW"
rm -f "$TARBALL"
chmod -R u=rwX,go=rX "$NEW"   # Apache must be able to read everything

# Runtime config: the only difference between staging and production
printf '{\n  "apiBaseUrl": "%s"\n}\n' "$API_BASE_URL" > "$NEW/config.json"

# Sanity check before going live
[ -f "$NEW/index.html" ] || { echo "index.html missing; aborting"; exit 1; }

# Atomic switch: build the new link, then rename it over the old one
ln -sfn "$NEW" "$APP_DIR/current_tmp"
mv -Tf "$APP_DIR/current_tmp" "$APP_DIR/current"

# Keep only the 5 newest releases (also removes the "test" placeholder)
cd "$RELEASES"
ls -1t | tail -n +6 | xargs -r rm -rf --

echo "Deployed $RELEASE to $APP_DIR"