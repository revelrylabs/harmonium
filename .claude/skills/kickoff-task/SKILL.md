---
name: kickoff-task
argument-hint: "<issue-number-or-url>"
description: Plan-first kickoff for a Harmonium GitHub issue. Reads the issue, explores the codebase, checks whether the work should be split into stacked PRs and whether it needs a changeset, a MIGRATION.md note, harmonium_ex changes, or docs updates, presents a full plan for approval, and then implements it. Use for "/kickoff-task" when you want a single upfront plan sign-off before coding (rather than autonomous story building via build-story or per-task checkpoints via implement-ticket).
---

# Kickoff task

Kick off work on a Harmonium GitHub issue: read the issue, explore the code, write a plan, get approval, then implement.

## Inputs

The user's argument (`$ARGUMENTS`) is one of:
- A GitHub issue URL (for example `https://github.com/revelrylabs/harmonium/issues/123`)
- An issue number (for example `123`), which refers to `revelrylabs/harmonium`

## Steps

### 1. Start from a clean branch off upstream `main`

- Check that the working tree is clean (`git status --porcelain`). If not, warn the user and stop.
- Find the remote that points at `revelrylabs/harmonium` (`git remote -v`). On a fork it is usually `upstream`, on a direct clone `origin`. If none does, add it: `git remote add upstream https://github.com/revelrylabs/harmonium.git`.
- Fetch it: `git fetch <upstream-remote> main`. If the issue is a v8 bug fix, fetch and branch from `8.x` instead, which takes bug and security fixes only.
- Create a branch for the work: `git checkout -b <issue-number>-<short-slug> <upstream-remote>/main`, where the slug is a 3 to 5 word kebab-case summary of the issue. Then run `pnpm install`.
- If step 5 splits the work into stacked PRs, this is the first branch and later ones stack on it.

### 2. Fetch the issue

```bash
gh issue view <number> -R revelrylabs/harmonium --json title,body,labels,assignees,url,state
gh api repos/revelrylabs/harmonium/issues/<number>/comments --jq '.[] | {user: .user.login, created_at: .created_at, body: .body}'
```

If a maintainer has agreed to an approach in the comments, plan around it. If the issue is a story in an epic (an open issue titled `Epic:` that lists it in a `- [ ] #N` task list), read the epic for context. If someone else is assigned or an open PR already covers the issue (`gh pr list -R revelrylabs/harmonium --search "<number>" --state open`), tell the user before going further.

If the issue describes a security vulnerability, stop. Harmonium has no `SECURITY.md`, so tell the user it should go to the maintainers privately, not into a public branch or PR.

### 3. Explore the codebase

Read `CLAUDE.md` and `CONTRIBUTING.md` if you haven't this session. Then search for the code the issue touches and read it:

- The component folder in `packages/harmonium/src/components/ComponentName/` (`ComponentName.tsx`, `ComponentName.module.css`, `ComponentName.test.tsx`, `index.ts`), the exports in `src/components/index.ts` and `src/index.ts`, and shared code in `src/utils/`.
- The Base UI primitive the component builds on, and a similar existing component to follow.
- Design tokens in `design-tokens/` (built into `src/tokens/tokens.css` by `pnpm --filter harmonium run tokens`).
- The story in `packages/docs/stories/ComponentName.stories.tsx`.
- Tests for the same area, plus `src/a11y.test.tsx` (axe on every component state), `src/keyboard.test.tsx` (WAI-ARIA APG keyboard support), and `src/components/consumerProps.test.tsx`.
- The matching `hm_*` component in `packages/harmonium_ex/lib/harmonium/components.ex` and its test, if the component has one.
- The bundle budgets in `packages/harmonium/scripts/check-size.ts`, if the change adds a component or weight.

### 4. Write the plan

Write a detailed plan (in plan mode or a plan document if your environment supports it) that covers:

- **Summary:** what the issue asks for and what needs to change.
- **Files to modify or create,** with what changes in each.
- **Public API:** new or changed props, exports, class names, `data-*` attributes, CSS custom properties, and tokens. Anything changed or removed is a breaking change: a `major` changeset, the `breaking` label, and a MIGRATION.md note.
- **Accessibility:** roles, labels, focus, and keyboard support following the WAI-ARIA Authoring Practices pattern, plus reduced motion and forced colors where the component animates or draws focus rings.
- **Styling and tokens:** CSS Module changes, any new or changed tokens, and dark mode.
- **Phoenix parity:** the matching `harmonium_ex` changes, and refreshing `packages/harmonium_ex/priv/static/harmonium.css` from `packages/harmonium/dist/harmonium.css` after `pnpm build`.
- **Testing plan:** tests to add or change, including axe and keyboard cases for new components or states, and consumer props.
- **Bundle size:** whether a budget is likely to move, and why.
- **Risks and open questions:** anything the issue leaves unclear.

### 5. Scope check: stacked PRs

Estimate the diff size before finalizing the plan. If it is likely to exceed about 1,000 changed lines or 15 files, split it into stacked PRs:

- Each PR is a self-contained, reviewable unit (for example design tokens first, then the React component with its tests and story, then the `harmonium_ex` counterpart).
- Name the branches as a series: `123-part-1-tokens`, `123-part-2-component`, and so on, each branched from the one before.
- List the PRs in order in the plan with a short scope for each.

Stacked PRs need the branches on `revelrylabs/harmonium`, which takes write access. A contributor working from a fork opens each PR against `main` instead, says which PR it depends on, and names the commit range to review. Prefer smaller PRs either way.

If the work fits under those thresholds, one PR is fine.

### 6. Conventions to follow

Follow the patterns already in the code and in `CONTRIBUTING.md`, and in particular:

- One folder per component with `forwardRef` and an exported `ComponentNameProps` interface, exported from `src/components/index.ts` and `src/index.ts`, with a Storybook story.
- Variants are enum props (`variant`, `size`) rendered as `data-*` attributes, and CSS targets those attributes. No boolean prop soup.
- Compose classes with `clsx`, and merge the consumer's `className` last.
- Build interactive behavior on Base UI primitives rather than hand-rolling focus and keyboard handling. Merge consumer props with Base UI's `mergeProps`, so consumer handlers run first and a consumer `onClick` or `id` adds to the component's behavior instead of replacing it.
- Style only with semantic color tokens (`surface-*`, `text-*`, `border`), never the raw gray scale, and no hard-coded colors or sizes where a token exists.
- JSDoc per the `harmonium/require-docs` lint rule: a description on every exported component, an `@example` and `@category` on the component the file is named after, a description on every exported interface member unless it's `@internal`, and `@default` when the default isn't in the parameter list.
- Prettier style: single quotes, no semicolons, trailing commas, no bracket spacing.
- In `harmonium_ex`: `mix format`, no compile warnings, `attr :class` and `:rest` globals, and markup, classes, and ARIA that match the React component.

### 7. Documentation check

Decide whether the change needs documentation updates and include them in the plan:

- **Changeset:** user-facing changes need one (`pnpm changeset`, `patch`, `minor`, or `major` for `harmonium`). Docs-only and tooling-only changes don't, and neither does work on `8.x`. Never edit `packages/harmonium/CHANGELOG.md` by hand; Changesets writes it.
- **Generated docs:** `llms.txt`, `llms-full.txt`, `packages/harmonium/AGENTS.md`, `packages/harmonium/components.json`, and the component tables in `README.md` and `Introduction.mdx` come from the JSDoc. Change the JSDoc (or the prose in `packages/harmonium/scripts/llm-docs/`), run `pnpm docs:llms`, and commit the result.
- **`MIGRATION.md`:** a note for every breaking change.
- **Storybook:** a story for a new component, and updated stories for new variants or states.
- **`README.md`:** hand-written sections such as setup or theming, outside the generated tables. If bundle numbers move noticeably, `CONTRIBUTING.md` explains how to update the badge and numbers.
- **`CONTRIBUTING.md`:** a change to how contributors build, test, or release.
- **`packages/harmonium_ex/README.md`:** a change to the Phoenix components' usage.

### 8. Get approval and implement

- Present the plan. **STOP and end your turn. Wait for explicit approval before editing any files.**
- Once approved, implement the plan following the conventions above.
- Then run the checks CI runs, from the repo root:

```bash
pnpm build
pnpm size
pnpm --filter harmonium exec vitest run <affected test files>
pnpm docs:llms --check
pnpm lint
```

If you changed `packages/harmonium_ex/`, component markup or CSS, or the tokens, also run `mix format --check-formatted`, `mix compile --warnings-as-errors`, and `mix test` in `packages/harmonium_ex/`, and confirm `priv/static/harmonium.css` matches `packages/harmonium/dist/harmonium.css`. CI runs the full suite with coverage (`pnpm --filter harmonium run test:coverage`), so run it locally when you add a component, touch shared code, or the user asks.
