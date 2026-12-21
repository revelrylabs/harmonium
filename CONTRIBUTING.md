# Contributing and Development

Harmonium 9 lives on `main`; v8 fixes go to the `8.x` branch (see [Releasing](#releasing)).

## Setup

You need [Node.js](https://nodejs.org/) 18+ and [pnpm](https://pnpm.io/) 10+. For the Elixir package (`packages/harmonium_ex`), you need Erlang and Elixir at the versions in the root `.tool-versions`, which asdf and mise read from anywhere in the repo and CI installs with `setup-beam`.

```bash
pnpm install
pnpm build        # design tokens + the harmonium package (tsup)
pnpm storybook    # docs on http://localhost:6006
```

The repo is a pnpm workspace run with Turborepo:

| Package | Path | What it is |
|---------|------|------------|
| `harmonium` | `packages/harmonium/` | The published React library |
| `@harmonium/docs` | `packages/docs/` | Storybook docs, deployed to https://revelrylabs.github.io/harmonium/ |
| `@harmonium/playground` | `packages/playground/` | A Vite app for trying components by hand |
| `harmonium_ex` | `packages/harmonium_ex/` | Phoenix components for the plain-HTML stylesheet (Hex package) |

## Commands

Run from the repo root:

| Command | What it does |
|---------|--------------|
| `pnpm build` | Build tokens and every package |
| `pnpm --filter harmonium run tokens` | Rebuild only the design tokens |
| `pnpm test` | Run the Vitest suite |
| `pnpm --filter harmonium exec vitest run src/components/Button/Button.test.tsx` | Run one test file |
| `pnpm --filter harmonium run test:watch` | Tests in watch mode |
| `pnpm --filter @harmonium/ex test` | DOM tests for `harmonium.js`; `test:browser` runs the Playwright ones |
| `mix test` (in `packages/harmonium_ex`) | The Elixir components' and installer's tests |
| `pnpm lint` | ESLint, including the `require-docs` rule |
| `pnpm size` | Check bundle sizes against their budgets (after `pnpm build`) |
| `pnpm docs:llms` | Regenerate the LLM docs and component lists; `--check` fails if they're stale |
| `elixir packages/harmonium_ex/example/example.exs` | The Phoenix example app on port 4000; `--test` runs its tests |
| `pnpm storybook` | Storybook on port 6006 |
| `pnpm changeset` | Describe your change for the changelog |

CI runs build (Storybook included), `pnpm size`, the tests, `pnpm docs:llms --check` and lint on every pull request.

## Adding or changing a component

Each component lives in `packages/harmonium/src/components/ComponentName/`:

- `ComponentName.tsx`: the component, with `forwardRef` and an exported `ComponentNameProps` interface
- `ComponentName.module.css`: its styles, as a CSS Module themed with `--harmonium-*` custom properties
- `ComponentName.test.tsx`: Vitest + React Testing Library tests
- `index.ts`: re-exports

Then export it from `packages/harmonium/src/components/index.ts` and `packages/harmonium/src/index.ts`, and add a story in `packages/docs/stories/ComponentName.stories.tsx`. The build gives every folder its own `harmonium/<kebab-name>` entry automatically. Then add the Elixir version (see [Elixir examples, docs and the example app](#elixir-examples-docs-and-the-example-app)), or an entry with its reason in `packages/harmonium_ex/parity.json`: `pnpm docs:llms` fails until it has one or the other.

Conventions:

- Variants are enum props (`variant`, `size`) rendered as `data-*` attributes (`data-variant="primary"`), and CSS targets those attributes.
- Compose classes with `clsx`, and merge the consumer's `className` last.
- Build interactive behaviour on [Base UI](https://base-ui.com/) primitives rather than hand-rolling focus and keyboard handling. Merge consumer props with Base UI's `mergeProps`, so consumer handlers run first and can call `event.preventBaseUIHandler()`.
- Style only with semantic color tokens (`surface-*`, `text-*`, `border`), never the raw gray scale, so dark mode keeps working.
- Code style is Prettier (single quotes, no semicolons, trailing commas, no bracket spacing) and ESLint.

### JSDoc and the generated docs

`llms.txt`, `llms-full.txt`, `packages/harmonium/AGENTS.md`, `packages/harmonium/components.json`, the component tables in `README.md` and `Introduction.mdx`, the dark-mode block in both, and the component coverage table and class reference in `packages/harmonium_ex/README.md` are generated from the source by `packages/harmonium/scripts/generate-llm-docs.ts`. Don't edit them by hand: change the JSDoc (or the prose in `packages/harmonium/scripts/llm-docs/`), then run `pnpm docs:llms` and commit the result.

The `harmonium/require-docs` lint rule (`packages/harmonium/eslint-rules/require-docs.js`) requires:

- a JSDoc description on every exported component;
- on the component a file is named after (`Card` in `Card.tsx`), an `@example` and a `@category` (one of the categories in `generate-llm-docs.ts`);
- a description on every member of an exported interface or object type, unless it's marked `@internal`.

Use `@default` on a prop when its default isn't set in the component's parameter list.

### Testing

Write tests with Vitest, `@testing-library/react` and `@testing-library/user-event` next to the component. Cover keyboard use and consumer props (a consumer `onClick` or `id` must add to the component's behaviour, not replace it). See [Accessibility tests and coverage](#accessibility-tests-and-coverage) for the shared axe and keyboard suites.

## Design tokens

Tokens are W3C DTCG JSON files in `design-tokens/`. Style Dictionary turns them into `--harmonium-*` CSS custom properties in `packages/harmonium/src/tokens/tokens.css` (generated, not committed). After editing a token, run `pnpm --filter harmonium run tokens` (or `pnpm build`). Give a new token a `$description` saying where it's used; it ends up in `tokens.css` and `TOKENS.md`.

Token names are public API: apps theme Harmonium by overriding them, and an override of a name that's gone stops applying without any error. `TOKENS.md` at the repo root lists every token with its default; `pnpm docs:llms` writes it from `tokens.css`, and `pnpm docs:llms --check` (CI) fails until it matches. So a removed, renamed or changed token shows up in the pull request's diff, and `pnpm docs:llms` names any token that was removed or renamed.

- **Removing or renaming a token** breaks apps that override it: use a `major` changeset, and add a MIGRATION.md note with the old and new names. To rename within a major version, keep the old token as an alias of the new one instead (`"$value": "{color.new-name}"`), so it becomes `--harmonium-old-name: var(--harmonium-new-name)`.
- **Changing a default value** (a color, a size) changes how every app that doesn't override it looks: say so in the changeset, with the old and new values, so the changelog does.
- **Adding a token** needs a changeset that names it.

## The plain-HTML stylesheet

The build also writes `dist/harmonium.css`: the same styles as global `hm-*` classes (`.root` in `Card.module.css` becomes `.hm-card`, `.header` becomes `.hm-card-header`). `packages/harmonium_ex/priv/static/harmonium.css` is a committed copy that CI checks against the build, so commit it whenever component CSS changes. If you change a component's markup, update the matching `harmonium_ex` component too.

## The Phoenix installer

`mix harmonium.install` (`packages/harmonium_ex/lib/mix/tasks/harmonium.install.ex`) switches a new Phoenix 1.8 app from Tailwind to Harmonium, writing the templates in `packages/harmonium_ex/priv/templates/harmonium.install/`. It replaces a file without asking only when the file's fingerprint is in its `@pristine` list of files `mix phx.new` generates. The **Phoenix installer** workflow runs `packages/harmonium_ex/scripts/phoenix_smoke.sh` weekly with the latest `phx_new`: for a default app and for each `mix phx.new` flag the installer supports, it generates an app, runs the installer and `mix phx.gen.live`, and runs the app's tests. Run it locally with `packages/harmonium_ex/scripts/phoenix_smoke.sh [work-dir [flags]]`. To try an older Phoenix without replacing your `phx_new`, install it into its own archives directory first: `export MIX_ARCHIVES=$(mktemp -d) && mix archive.install hex phx_new 1.8.0 --force`, then run the script in that shell. When a Phoenix release changes a generated file, the script fails: compare the new file with the templates, update them if the generators need something new, and add the fingerprints `mix harmonium.install --fingerprints` prints in the new app to `@pristine`. The installer also edits one file it doesn't replace: in `root.html.heex`, it swaps the theme script's `setTheme` that Phoenix 1.8.0 to 1.8.7 generate (matched line by line) for one that sets `data-theme` from the system setting, as 1.8.8 and later do. If a release changes that script again, check it with Harmonium's dark theme, and update `theme_script/2` and its fixture in `test/fixtures/` if needed.

## Elixir examples, docs and the example app

- **HEEx snippets.** `packages/harmonium_ex/snippets/<Name>.heex` is the Elixir example for a component: the Elixir tab on its Storybook docs page (named by the last part of the story title, so `Forms/Combobox` shows `Combobox.heex`) and the "In Phoenix (HEEx)" part of its `llms-full.txt` section. Mirror the page's first story. A component with no snippet says on its docs page that it has no Elixir version yet, and lists its CSS classes. The `harmonium_ex` tests compile and render every snippet (an unknown attribute or a class `harmonium.css` doesn't have fails), and fail when a public `hm_*` component isn't used in any snippet. A snippet that reads assigns (`@form`, `@users`) gets them from `test/harmonium/snippets_test.exs`. The tests also keep each snippet's HTML in `snippets/rendered/<Name>.html` (rewrite them with `HARMONIUM_UPDATE_SNIPPETS=1 mix test test/harmonium/snippets_test.exs`), and `pnpm --filter @harmonium/docs test` (`packages/docs/test/parity.test.tsx`) compares that HTML with the React story: the same `hm-*` classes, styled `data-*` attributes and roles. List an intentional difference, with its reason, in that test's `EXCEPTIONS`.
- **Component reference.** `packages/harmonium_ex/components.json` lists every `hm_*` component's attributes and slots, from `Harmonium.Components`; `pnpm docs:llms` renders it into `llms.txt` and `llms-full.txt`. After changing a component's attributes, slots or docs, run `mix run scripts/component_docs.exs` in `packages/harmonium_ex`, then `pnpm docs:llms`. CI runs both with `--check`.
- **React parity.** Every React component needs an Elixir version (`hm_*` components and a snippet) or an entry in `packages/harmonium_ex/parity.json`, under `reactOnly`, with its reason: `"Not ported yet"` for a gap (optionally `"Not ported yet: <what it needs>"`), or `"Intentionally React-only: <why>"`. The component's Storybook docs page and its `llms-full.txt` section show the reason. `pnpm docs:llms` (and `--check` in CI) fails when a React component has neither, and when a listed component has an Elixir version, so remove its entry when you port it. It writes the [component coverage table](packages/harmonium_ex/README.md#component-coverage) in the `harmonium_ex` README from both: each React component is **Elixir** (its `hm_*` components, matched to it by the class they render), **CSS only** (no `hm_*`, but its classes work without JavaScript), or **Neither** (its behavior comes from a Base UI primitive, so the classes alone don't make it work).
- **Example app.** `elixir packages/harmonium_ex/example/example.exs` starts a Phoenix app (`example/app.ex`) on http://localhost:4000 that shows every component and a form with live validation. Add a new component to its page: `elixir packages/harmonium_ex/example/example.exs --test`, which CI runs, fails when one is missing, when the app compiles with a warning, or when the page or form stop working.
- **Browser tests.** `pnpm --filter @harmonium/ex test:browser` runs the Elixir example app and drives it in Chromium (install it once with `pnpm --filter @harmonium/ex exec playwright install chromium`): put what needs a real browser and a running LiveView in `packages/harmonium_ex/test/browser/`, and everything else in `test/js/`.

## Submitting changes

1. Branch from `main` (or `8.x` for a v8 fix).
2. Make your change with tests, and run `pnpm build`, `pnpm test`, `pnpm lint`, `pnpm size` and `pnpm docs:llms --check`.
3. Run `pnpm changeset` and describe the change for users.
4. Open a pull request against `main`.

## Accessibility tests and coverage

- `packages/harmonium/src/a11y.test.tsx` runs axe on every exported component in each state that changes its markup or ARIA (open overlays, Field error and disabled states, variants). Add a case when you add a component or a state.
- `packages/harmonium/src/keyboard.test.tsx` covers keyboard support that a component's own test file doesn't, following the WAI-ARIA Authoring Practices.
- CI runs `pnpm --filter harmonium run test:coverage`, which fails if coverage drops below the thresholds in `packages/harmonium/vitest.config.ts`. Raise them when coverage goes up.

## Bundle size

CI runs `pnpm size` after `pnpm build` and fails when a budget is exceeded. The script is `packages/harmonium/scripts/check-size.ts`; the limits live there too.

How it measures:

- Each JS case is a one-line app (for example `export {Button} from 'harmonium'`) bundled with esbuild the way a production app build would bundle it: resolved through the package's `exports` and `sideEffects`, tree-shaken, minified, `NODE_ENV=production`.
- React and ReactDOM are replaced by a stand-in, since the app already ships them. `@base-ui/react` and `clsx` are bundled in, so a single-component number is what an app actually pays, Base UI included. One case leaves them out to show Harmonium's own code.
- `styles.css` (`dist/index.css`: tokens plus all component CSS) is measured as published.
- Sizes are gzip, level 9. The versions measured are the ones in `pnpm-lock.yaml`.

Each limit is set about 10% above the measurement when it was set. If your change grows a number on purpose, raise the limit in the same PR and say why. Never raise it just to make CI pass.

Two cases (`Heading`, `TableRow`) also check that the other components defined in the same file drop out of the bundle. That relies on the build marking each `React.forwardRef`/`memo`/`createContext` call `@__PURE__` and folding `X.displayName = 'X'` into it (`annotatePure` in `packages/harmonium/tsup.config.ts`); write components the usual way and `check-dist.ts` fails if one isn't covered.

The README's size badge and "Bundle size" numbers come from this script. When they change noticeably, run `pnpm --filter harmonium run size --badge` to update the badge and update the numbers in `README.md` and `packages/docs/stories/Introduction.mdx`. The competitor numbers in the comparison tables come from `pnpm --filter harmonium run size:competitors` (needs network; not run in CI), which measures pinned versions of each library the same way; update the versions and date when you re-run it.

Each component is its own module in `dist/` (and its own `harmonium/<component>` entry), so `import {Button} from 'harmonium'` only pulls in Button's JS. CSS still ships as one stylesheet for every component, `harmonium/styles.css`; there is no per-component CSS.

## Releasing

Harmonium has two release lines:

| Line | Branch | npm dist-tag | What ships |
|------|--------|--------------|------------|
| 9.x (active) | `main` | `next` until 9.0.0, then `latest` | New features and breaking changes |
| 8.x (maintenance) | `8.x` | `v8` once 9.0.0 is `latest` | Bug and security fixes only |

### 9.x (`main`)

Releases use [Changesets](https://github.com/changesets/changesets). `main` is in prerelease mode (`alpha`), so versions look like `9.0.0-alpha.N`.

1. In your PR, run `pnpm changeset` and describe the change. Choose `patch`, `minor` or `major` for `harmonium`.
2. After merge, the Release workflow opens or updates a **Version Packages** PR that bumps versions and writes `CHANGELOG.md`.
3. Merge the Version Packages PR.
4. Run **Actions → Release → Run workflow** on `main` with tag `next`. It runs the full Test and Elixir workflows, then waits for a maintainer to approve the `npm` environment. Once approved, it checks the dist-tag (`scripts/check-dist-tag.mjs`), builds both packages, publishes with npm provenance, publishes the same version of `harmonium_ex` to Hex, and pushes the git tag. Re-running a finished release is safe: an already-published version (on either registry) and an existing tag are skipped, and only the HexDocs are published again.

Publishing uses [npm trusted publishing](https://docs.npmjs.com/trusted-publishers). npm accepts publishes only from `release.yml` running in the `npm` GitHub environment, so there is no npm token to manage. Reviewers for the `npm` environment are set in the repo settings (Settings → Environments → npm).

The Elixir package (`packages/harmonium_ex`, `harmonium` on Hex) has the same version as the npm package. Changesets only versions the npm package, so `pnpm version-packages` copies the version into `mix.exs` (`scripts/sync-hex-version.mjs`), and CI fails if the two differ. Hex publishing needs a `HEX_API_KEY` secret on the `npm` environment, from a Hex user who owns the `harmonium` package; without it the release publishes to npm only and warns. Each release also publishes the package's HexDocs.

To move to beta or a stable 9.0.0: `pnpm changeset pre exit` (or `pre enter beta`), change `~> 9.0.0-alpha` to `~> 9.0` in `packages/harmonium_ex` (`README.md` and `lib/harmonium.ex`; the prerelease requirement excludes 9.1), then publish stable with tag `latest`. Before that, tag the last v8 release: `npm dist-tag add harmonium@8.x.y v8`.

### 8.x (`8.x`)

Fixes for v8 go in PRs against the `8.x` branch. To release, bump the version in a PR (`npm version patch --no-git-tag-version`), merge it, then run **Actions → Release v8 → Run workflow** on `8.x` and approve the `npm` environment. The workflow picks the dist-tag itself: `latest` while v8 is still `latest` on npm, then `v8` once 9.0.0 is `latest`, so an 8.x patch never takes `latest` back.
