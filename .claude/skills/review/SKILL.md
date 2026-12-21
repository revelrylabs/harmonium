---
name: review
description: Quick standalone pre-review checklist of the current Harmonium branch against main (or 8.x), running the CI checks and checking component structure, Base UI and consumer props, tokens and dark mode, JSDoc, accessibility tests, bundle size, public API, changesets, generated docs, and harmonium_ex parity. Use for "/review" when you want a fast checklist-style pre-review before opening a PR (use lintron or deep-review for the full sensitive-area and lens review).
---

# Pre-submit branch review

Review the work on the current branch against `main` (or `8.x` for a v8 fix) before opening a pull request. This is the quick version of `lintron`: the same standards as a checklist, in one pass. For a risky change (public API, accessibility, tokens, the release pipeline, a Base UI bump), run `lintron` or `deep-review` instead.

Prioritize what a maintainer would actually flag: unflagged breaking changes, keyboard and screen reader regressions, consumer props that replace internal behavior, raw colors that break dark mode, and a stale `harmonium_ex` stylesheet. Style nits come last.

## Standards

These match `CONTRIBUTING.md` and the checklists in `.claude/skills/lintron/SKILL.md`. Where they differ, `CONTRIBUTING.md` wins.

### Component structure

- `packages/harmonium/src/components/ComponentName/` holds `ComponentName.tsx`, `ComponentName.module.css`, `ComponentName.test.tsx`, and `index.ts`.
- The component uses `forwardRef` and exports a `ComponentNameProps` interface.
- Exported from `src/components/index.ts` and `src/index.ts`, with its props type. A story in `packages/docs/stories/ComponentName.stories.tsx`.
- Variants are enum props (`variant`, `size`) rendered as `data-*` attributes, and the CSS targets those attributes. No boolean prop soup.
- Classes composed with `clsx`, consumer `className` merged last.

### Behavior and consumer props

- Interactive behavior is built on Base UI primitives, not hand-rolled focus or keyboard handling.
- Consumer props are merged with Base UI's `mergeProps`, so consumer handlers run first. A consumer `onClick` or `id` adds to the component's behavior and never replaces it.
- The rendered element is the semantic one, and every control has an accessible name (form controls through `Field`).

### Styling and tokens

- Semantic color tokens only (`surface-*`, `text-*`, `border`), never the raw gray scale, so `[data-theme="dark"]` keeps working.
- No hard-coded colors, spacing, radii or font sizes where a `--harmonium-*` token exists.
- Token changes go in `design-tokens/` (rebuild with `pnpm --filter harmonium run tokens`). `src/tokens/tokens.css` is generated and not committed.
- Focus is visible, motion respects `prefers-reduced-motion`, and styles survive forced-colors mode.

### Public API

- A changed or removed prop, export, `data-*` attribute, class name, CSS custom property or token name is breaking: `major` changeset, `breaking` label, and a `MIGRATION.md` note.
- A user-facing change has a changeset (`pnpm changeset`). Docs-only and tooling-only changes don't.
- `packages/harmonium/CHANGELOG.md` is never hand-edited.

### Docs

- JSDoc per the `require-docs` rule: a description on every exported component; `@example` and `@category` on the file's main component; a description on every exported interface member unless `@internal`; `@default` when the default isn't in the parameter list.
- `llms.txt`, `llms-full.txt`, `packages/harmonium/AGENTS.md`, `packages/harmonium/components.json`, and the component tables and dark-mode block in `README.md` and `Introduction.mdx` are generated. Change the JSDoc or `packages/harmonium/scripts/llm-docs/`, run `pnpm docs:llms`, and commit the result.

### Bundle size

- Budgets live in `packages/harmonium/scripts/check-size.ts`. A raised limit has a reason in the PR, never just to pass CI.
- No module-level side effects or cross-component barrel imports that break tree-shaking (`check-dist.ts`).

### harmonium_ex

- A component CSS change re-copies `packages/harmonium/dist/harmonium.css` to `packages/harmonium_ex/priv/static/harmonium.css` after `pnpm build`.
- A markup change updates the matching `hm_*` component in `packages/harmonium_ex/lib/harmonium/components.ex`: same classes, elements, ARIA and `data-*` attributes, with `attr :class` and `attr :rest, :global`.

### Tests

- Vitest, `@testing-library/react` and `@testing-library/user-event` next to the component, covering keyboard use and consumer props.
- A new component or state adds an axe case to `packages/harmonium/src/a11y.test.tsx`, and keyboard coverage to `src/keyboard.test.tsx` where the component's own tests don't have it.
- Coverage stays above the thresholds in `packages/harmonium/vitest.config.ts`.
- Each acceptance criterion in the linked issue has a test.

## Steps

### 1. Gather context

- Find the base ref: the base branch is `main`, or `8.x` for a v8 fix. Use `upstream/<branch>` if a remote named `upstream` points at `revelrylabs/harmonium`, otherwise `origin/<branch>`. Fetch it.
- `git log --oneline <base>..HEAD` for the commits, `git diff <base>...HEAD --stat` for the shape, and `git diff <base>...HEAD` for the full diff.
- `git status` for uncommitted changes. Flag them.
- If an open PR exists for the branch (`gh pr view --json number,url,body`), read its description and review comments and note unresolved feedback.

### 2. Read changed files

Read the full current version of every changed file, not just the hunks, plus the test, story, and CSS Module of each changed component. New components and new props get the most scrutiny.

### 3. Run the CI checks

Run these from the repo root:

- `pnpm build`, then `pnpm size`
- `pnpm docs:llms --check`
- `pnpm lint`
- The touched test files, plus `src/a11y.test.tsx`, `src/keyboard.test.tsx` and `src/components/consumerProps.test.tsx` when a component changed: `pnpm --filter harmonium exec vitest run <paths relative to packages/harmonium>`. Remind the user to run `pnpm --filter harmonium run test:coverage` (what CI runs) before pushing.
- When `packages/harmonium_ex/`, component CSS or markup, or `design-tokens/` changed: in `packages/harmonium_ex/`, `mix format --check-formatted`, `mix compile --warnings-as-errors` and `mix test`; and `diff packages/harmonium_ex/priv/static/harmonium.css packages/harmonium/dist/harmonium.css` after the build.

Report the results. Don't fix anything: this is a review.

### 4. Review against the standards

Work through every section above for every changed file. Then step back and judge the design: is behavior on Base UI, is anything duplicated, would any consumer's app break or change on upgrade, and can a keyboard and screen reader user still use every changed component?

### 5. Report

**Summary.** One paragraph: what the branch does and whether it's ready, needs work, or has only nits.

**Unresolved PR feedback.** Only if there's an open PR with unresolved comments.

**Blocking.** What a maintainer would definitely flag: an unflagged breaking change, a keyboard or screen reader regression, a consumer prop that replaces internal behavior, text unreadable in dark mode, a budget raised just to pass CI, a stale stylesheet copy, a failing check.

**Suggestions.** Non-blocking improvements. Name the risk and propose the alternative ("use `--harmonium-color-surface-muted` instead of `#f4f4f4` so dark mode picks it up" rather than "consider using tokens").

**Checks.** Results of step 3. Mention only failures.

**Checklist:**
- [ ] `pnpm build` passes
- [ ] `pnpm size` passes (any raised budget has a reason)
- [ ] `pnpm docs:llms --check` passes
- [ ] `pnpm lint` passes
- [ ] Touched tests and the a11y, keyboard and consumer-props suites pass
- [ ] Component files, exports and story in place
- [ ] `data-*` variants, `clsx` with `className` last, `mergeProps` for consumer props
- [ ] Behavior on Base UI primitives
- [ ] Semantic color tokens only
- [ ] Axe case for each new component or state
- [ ] Changeset for a user-facing change (`major`, `breaking` label and `MIGRATION.md` note if breaking)
- [ ] Generated docs regenerated, not hand-edited
- [ ] `harmonium_ex` markup and `priv/static/harmonium.css` in step
- [ ] Files end with a newline

Reference each issue as `file_path:line_number`.
