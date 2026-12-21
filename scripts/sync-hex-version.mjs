// Keeps the Hex package's version (packages/harmonium_ex/mix.exs) in step with
// the npm package (packages/harmonium/package.json), so each release publishes
// the same version to both registries. Changesets only versions the npm
// package; `pnpm version-packages` runs this afterwards.
//
//   node scripts/sync-hex-version.mjs          rewrite @version in mix.exs
//   node scripts/sync-hex-version.mjs --check  exit 1 if they differ (CI)
import {readFileSync, writeFileSync} from 'node:fs'

const pkgPath = 'packages/harmonium/package.json'
const mixPath = 'packages/harmonium_ex/mix.exs'
const check = process.argv.includes('--check')

const {version} = JSON.parse(readFileSync(pkgPath, 'utf8'))
const mix = readFileSync(mixPath, 'utf8')
const pattern = /^(\s*@version\s+")([^"]+)(")/m
const match = mix.match(pattern)
if (!match) {
  console.error(`✖ no @version "…" line in ${mixPath}`)
  process.exit(1)
}

if (match[2] === version) {
  console.log(`✔ ${mixPath} is at ${version}, matching ${pkgPath}`)
} else if (check) {
  console.error(
    `✖ ${mixPath} is at ${match[2]} but ${pkgPath} is at ${version}. Run: node scripts/sync-hex-version.mjs`,
  )
  process.exit(1)
} else {
  writeFileSync(mixPath, mix.replace(pattern, `$1${version}$3`))
  console.log(`✔ ${mixPath}: ${match[2]} → ${version}`)
}
