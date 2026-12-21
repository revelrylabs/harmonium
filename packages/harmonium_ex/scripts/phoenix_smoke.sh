#!/usr/bin/env bash
# Generates a new Phoenix app with the installed phx_new archive, switches it
# from Tailwind to Harmonium with `mix harmonium.install`, generates a CRUD with
# `mix phx.gen.live` (`phx.gen.html` with --no-live) and runs its tests, so a Phoenix release that
# changes what `mix phx.new` or the generators write fails here first.
#
# Usage: packages/harmonium_ex/scripts/phoenix_smoke.sh [work-dir [phx.new flags]]
#
# For example, `phoenix_smoke.sh /tmp/phoenix --no-tailwind`.
#
# Uses this checkout's harmonium_ex as a path dependency. The app is created
# in work-dir (default: a new temporary directory) and left there.
set -euo pipefail

harmonium="$(cd "$(dirname "$0")/.." && pwd)"
work="${1:-$(mktemp -d)}"
[ $# -gt 0 ] && shift
mkdir -p "$work"
cd "$work"
# asdf reads the repository's .tool-versions from the directory mix runs in
# or a parent; the app is generated outside the repository, so copy it.
tool_versions="$harmonium/../../.tool-versions"
[ -f "$tool_versions" ] && cp "$tool_versions" .

mix archive | grep phx_new
rm -rf smoke_app smoke_app_umbrella
mix phx.new smoke_app --database sqlite3 --no-install "$@"
app=smoke_app
if [ -d smoke_app_umbrella ]; then
  cd smoke_app_umbrella/apps/smoke_app_web
  app=smoke_app_web
  top=../..
else
  cd smoke_app
  top=.
fi

perl -0pi -e "s|(defp deps do\n\s*\[\n)|\$1      {:harmonium, path: \"$harmonium\"},\n|" mix.exs
mix deps.get

# Every file should be as Phoenix generates it, so nothing is kept or left to
# do by hand. If this fails after a Phoenix release, check the installer's
# templates against the new generated files, then add the fingerprints that
# `mix harmonium.install --fingerprints` prints in a fresh app to @pristine in
# lib/mix/tasks/harmonium.install.ex.
mix harmonium.install < /dev/null | tee install.log
if grep -E "Kept your version|by hand" install.log; then
  echo "::error::mix harmonium.install didn't recognize a file a new Phoenix app has (see above)"
  exit 1
fi

# Without Tailwind, the installer adds the heroicons dependency.
mix deps.get

# The theme script sets data-theme from the system setting for System (Phoenix
# 1.8.0 to 1.8.7 generate one that removes it; the installer fixes it).
layout="lib/${app%_web}_web/components/layouts/root.html.heex"
grep -q 'setAttribute("data-theme-source", "system")' "$layout"
if grep -q 'removeAttribute("data-theme")' "$layout"; then
  echo "::error::$layout still removes data-theme for the System theme"
  exit 1
fi

# Running it again changes nothing.
mix harmonium.install | tee install-again.log
grep -q "Harmonium is already installed" install-again.log

# Tailwind and daisyUI are gone.
if grep -rniE "tailwind|daisyui" "$top/config" "$top/mix.lock" assets lib | grep -v "tailwindlabs/heroicons"; then
  echo "::error::Tailwind or daisyUI is still referenced (see above)"
  exit 1
fi
test ! -e "$top/deps/tailwind"
test ! -e "$top/deps/daisyui"

# What the installer wrote is formatted.
mix format --check-formatted

router="lib/${app%_web}_web/router.ex"
if [[ " $* " == *" --no-live "* ]]; then
  mix phx.gen.html Supplies Request requests item:string quantity:integer
  perl -0pi -e 's|(get "/", PageController, :home\n)|$1\n    resources "/requests", RequestController\n|' "$router"
else
  mix phx.gen.live Supplies Request requests item:string quantity:integer
  perl -0pi -e 's|(get "/", PageController, :home\n)|$1\n    live "/requests", RequestLive.Index, :index\n    live "/requests/new", RequestLive.Form, :new\n    live "/requests/:id", RequestLive.Show, :show\n    live "/requests/:id/edit", RequestLive.Form, :edit\n|' "$router"
fi

mix compile --warnings-as-errors
mix test --warnings-as-errors

# esbuild bundles app.css with Harmonium's stylesheet in it.
mix assets.build
grep -q "\.hm-button" priv/static/assets/css/app.css
grep -q "hm-overlay" priv/static/assets/js/app.js

echo "Phoenix smoke test passed in $PWD"
