#!/usr/bin/env bash
# Builds the whole public site into dist/:
#   /      the Qovra landing page (website folder)
#   /app   the Qovra web app (sign-up is at /app/sign-up)
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf dist
EXPO_BASE_URL=/app npx expo export -p web --output-dir dist/app
cp -R website/. dist/
rm -f dist/README.md
# Send the landing page's Sign Up and Download buttons to the web app.
sed -i.bak "s#appUrl: ''#appUrl: '/app'#" dist/config.js && rm -f dist/config.js.bak
# Any app page (for example /app/sign-up) loads the app, which then shows that page.
printf '/app/*  /app/index.html  200\n' > dist/_redirects
echo "Site built in dist/"
