#!/usr/bin/env sh
set -eu

archive=$(mktemp)
trap 'rm -f "$archive"' EXIT
git archive -o "$archive" --format=tar HEAD -- . \
  ':!wrangler.jsonc' ':!.gitignore' ':!.github' ':!cloudflare-build.sh' ':!.cloudflare-assets' ':!client' ':!launcher'
mkdir -p .cloudflare-assets
tar -xf "$archive" -C .cloudflare-assets
test -f .cloudflare-assets/index.html
