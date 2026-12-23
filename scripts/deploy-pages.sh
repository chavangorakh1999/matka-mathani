#!/usr/bin/env bash
# Builds a static export of the site and pushes it to the gh-pages branch, served by GitHub Pages at
# https://<owner>.github.io/<repo>/ (Settings > Pages > Deploy from a branch > gh-pages, once).
# The code fetches frames, models and the hero from the site root ('/models/...'); Pages serves the
# project under /<repo>/, so those strings are prefixed in the built files. The source is not changed.
set -euo pipefail
BASE="${PAGES_BASE:-/matka-mathani}"
cd "$(dirname "$0")/.."
rm -rf out .next
PAGES_BASE="$BASE" npx next build
# prefix root-relative asset paths in the built HTML, JS and CSS
find out -type f \( -name '*.js' -o -name '*.html' -o -name '*.css' -o -name '*.txt' \) -print0 |
  xargs -0 sed -i -E "s#([\"'\`(])/(frames|models|hero|live|products)/#\1${BASE}/\2/#g"
touch out/.nojekyll
REMOTE="$(git remote get-url origin)"
cd out
git init -q -b gh-pages
git add -A
git -c user.name="${GIT_NAME:-Claude}" -c user.email="${GIT_EMAIL:-noreply@anthropic.com}" commit -qm "Preview build $(date -u +%F)"
git push -qf "$REMOTE" gh-pages
echo "Pushed. Live at https://$(echo "$REMOTE" | sed -E 's#.*github.com[:/]([^/]+)/([^/.]+).*#\1.github.io/\2#')/"
