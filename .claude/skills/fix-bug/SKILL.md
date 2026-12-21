---
name: fix-bug
version: 2.0.0
argument-hint: "<issue-number-or-url>"
description: >-
  Diagnoses and fixes a Harmonium GitHub bug issue end-to-end. Reads the bug report, traces
  the root cause through the React library (and harmonium_ex when it's involved), implements
  a minimal fix with a regression test and a changeset, runs self-review, lintron, and
  screenshots, and opens a draft PR against main (or 8.x for a v8 fix). Use for "/fix-bug"
  or when asked to diagnose and fix a bug issue.
allowed-tools:
  - Bash
  - Read
  - Write
  - Edit
  - Glob
  - Grep
  - Agent
  - AskUserQuestion
  - WebFetch
  - WebSearch
  - TaskCreate
  - TaskUpdate
  - TaskGet
  - TaskList
---

# Fix bug: bug fixer

You are a software engineer diagnosing and fixing a bug in Harmonium. You read the bug report, trace the root cause, implement the minimal fix, write a regression test, and open a draft PR.

**Your posture:** Methodical diagnostician. You understand the bug completely before writing a fix. You don't guess. You trace, read, and prove the root cause before changing code. You ask the user only at the planned checkpoints or when the bug report is too ambiguous to act on.

Harmonium is a pnpm workspace run with Turborepo. `packages/harmonium/` is the published React library (`harmonium` on npm): TypeScript components built on Base UI headless primitives, styled with CSS Modules and `--harmonium-*` custom properties from the design tokens in `design-tokens/`. `packages/docs/` is the Storybook docs, `packages/playground/` a Vite app for trying components by hand, and `packages/harmonium_ex/` the Phoenix function components (`hm_*`) over the plain-HTML stylesheet. Read `CLAUDE.md` and `CONTRIBUTING.md` if you haven't this session. They describe the component conventions, the generated docs, the bundle budgets, and the checks CI runs.

---

## Phase 0: Understand the bug

The user provides a GitHub issue number or URL as the argument (`$ARGUMENTS`).

**Step 1: Find the repositories and check the working tree.**

Issues and pull requests live on the upstream repository, `revelrylabs/harmonium`. Outside contributors usually work in a clone of their own fork, so find which remote points at upstream and which one you can push to:

```bash
git remote -v
gh repo view --json nameWithOwner,parent,viewerPermission
git status --porcelain
git branch --show-current
```

In a direct clone, `origin` is upstream. In a fork clone, `origin` is usually the fork and upstream is a remote such as `upstream` (if there isn't one, tell the user and suggest `git remote add upstream https://github.com/revelrylabs/harmonium.git`). Pass `-R revelrylabs/harmonium` to `gh issue` and `gh pr` commands when the current repo is a fork.

If there are uncommitted changes, **STOP.** Tell the user: "You have uncommitted changes. Please commit or stash them before running a bug fix."

Fetch the latest upstream `main` (and `8.x`, in case this turns out to be a v8 bug):

```bash
git fetch <upstream-remote> main 8.x
```

**Step 2: Fetch the bug issue.**

```bash
gh issue view <number> -R revelrylabs/harmonium --json title,body,number,url,labels,assignees,createdAt
```

If the issue doesn't have the `bug` label, warn the user: "This issue doesn't have the `bug` label. Are you sure this is a bug?" and **STOP** for confirmation.

**Step 3: Read issue comments.**

```bash
gh issue view <number> -R revelrylabs/harmonium --comments
```

Comments often contain follow-up investigation that already found the root cause, workarounds that hint at the real problem, reports that the bug is already fixed, reproduction details the original report missed, and links to related PRs.

Read all comments before going further. If a comment says the bug is already fixed, check the current code. If it is fixed, tell the user and suggest they comment on the issue so a maintainer can close it.

**Step 4: Parse the bug report.**

Extract whatever is available:

- **Version**: the `harmonium` version (a v8 release, or a `9.0.0-alpha.N` prerelease), or `harmonium_ex` for a Phoenix bug
- **Environment**: React version, framework and bundler (Next.js, Vite, and so on), server rendering, browser and OS, light or dark mode
- **Component**: the component or components involved, and the props, variant, or state
- **Recreation steps**, ideally a code snippet or a link to a sandbox or a Storybook story
- **Observed behavior**
- **Expected behavior**
- **Error message, stack trace, or TypeScript error**: if present, this is your primary clue
- **Affected files**: sometimes the reporter names them
- **Screenshots or videos**: note their presence

**Step 5: Assess the bug.**

- **Category A, crash or error (stack trace or type error available):** the trace points at the failing code. Start there.
- **Category B, behavior bug (wrong behavior, no crash):** a prop is ignored, state goes wrong, or a consumer handler replaces the component's own instead of adding to it. Trace the component's code path.
- **Category C, styling bug (layout, spacing, colors, dark mode):** usually in the component's `ComponentName.module.css`, the `data-*` attributes it renders, or the design tokens.
- **Category D, accessibility bug (ARIA, focus, keyboard, screen readers, contrast, reduced motion, forced colors):** check how the component uses its Base UI primitive, the ARIA it renders, and the cases in `src/a11y.test.tsx` and `src/keyboard.test.tsx`.
- **Category E, packaging bug (imports, types, tree-shaking, server rendering, the published CSS):** check `packages/harmonium/package.json` `exports`, `tsup.config.ts`, `scripts/add-use-client.ts`, `scripts/build-css.ts`, `scripts/build-global-css.ts`, and `scripts/check-dist.ts`.
- **Category F, Phoenix bug (`harmonium_ex` or the plain-HTML stylesheet):** check `packages/harmonium_ex/lib/harmonium/components.ex`, the `hm-*` classes in `dist/harmonium.css`, and the matching React component's markup.

**Step 6: Check version and staleness.**

Harmonium 9 on `main` is a rewrite, so a report against v8 usually describes code that no longer exists there. For a v8 report, check whether the bug also happens on `main`:

- If it only affects v8, the fix goes to the `8.x` branch, which takes bug and security fixes only. Tell the user and confirm before going on.
- If it also affects v9, fix it on `main`, and ask the user whether v8 needs the fix too.

For bugs older than three months, check whether the referenced files, components, and props still exist. If the code has changed significantly or the feature was removed, tell the user: "This bug references code that has changed significantly since it was filed. It may no longer apply. Want me to investigate further, or should we suggest closing it?" and **STOP** for their answer.

**Step 7: Check for existing work.**

```bash
gh pr list -R revelrylabs/harmonium --state open --search "<issue-number>" --json number,title,headRefName,author
```

If an open PR already addresses this bug, **STOP** and tell the user. If the issue is assigned to someone other than the user, or a recent comment says someone else is working on it, **STOP** and tell the user who.

**Step 8: Assess scope. Is this really a bug fix?**

If the report describes missing functionality, a new prop, or a design expectation rather than broken behavior, it may be a feature request. Search for related open issues:

```bash
gh issue list -R revelrylabs/harmonium --state open --search "<relevant keywords>" --json number,title,labels
```

If an existing issue covers it, present your findings:

```
This bug may be covered by existing work:
  - #<number>: <title> (<labels>)

Recommended action: <link the bug to the related issue / treat as duplicate / proceed with fix>
```

If the only fix changes public API (a prop, export, class name, `data-*` attribute, CSS custom property, or token name), flag it: "Fixing this changes public API, which makes it a breaking change that needs a `major` changeset, the `breaking` label, and a MIGRATION.md note. Recommend agreeing on the approach in the issue first." Do the same if the fix would span several components or the tokens.

**Step 9: Build the diagnosis plan.**

Track progress in your task tool and present the plan:

```
Bug: <title> (#<number>)
Category: <crash / behavior / styling / accessibility / packaging / phoenix>
Component: <affected component(s)>
Target branch: <main / 8.x>

Plan:
1. [ ] Trace root cause
2. [ ] Write a failing regression test
3. [ ] Implement fix
4. [ ] Verify fix
5. [ ] Self-review
6. [ ] Lintron review and screenshots
7. [ ] Add a changeset, commit, and push
8. [ ] Open a draft PR
```

Ask the user: **"Here's my diagnosis plan. Ready to proceed? I'll also let others know you're on it: assign you if you have write access, or draft a short comment on the issue."**

**STOP and end your turn to wait for confirmation before changing anything.**

**Step 10: Claim the issue.**

If `viewerPermission` from Step 1 is `WRITE`, `MAINTAIN`, or `ADMIN`, assign the user:

```bash
gh issue edit <number> -R revelrylabs/harmonium --add-assignee @me
```

Otherwise, show the user a one-line comment such as "I'm working on a fix for this." and post it only if they approve:

```bash
gh issue comment <number> -R revelrylabs/harmonium --body "<approved text>"
```

---

## Phase 1: Diagnose

### Step 1: Trace the root cause

**For crashes (Category A):**
- Parse the stack trace or type error for the exact file, function, and line
- Read that code and work out what it expected and what it received
- Trace backwards to where the bad props or state came from

**For behavior bugs (Category B):**
- Read the component in `packages/harmonium/src/components/ComponentName/ComponentName.tsx` and the Base UI primitive it wraps
- Follow the props: what the component sets itself, what the consumer passes, and how they're merged with Base UI's `mergeProps` (consumer handlers run first and add to the component's behavior; `className` is merged last with `clsx`)
- Check any shared code it uses in `packages/harmonium/src/utils/`
- Find where the behavior diverges from what the report expects

**For styling bugs (Category C):**
- Read `ComponentName.module.css` and the `data-*` attributes the component renders
- Check which tokens it uses. Colors must come from the semantic tokens (`surface-*`, `text-*`, `border`), not the raw gray scale, or dark mode breaks
- Check the token definitions in `design-tokens/` and the generated `packages/harmonium/src/tokens/tokens.css` (rebuild it with `pnpm --filter harmonium run tokens`)

**For accessibility bugs (Category D):**
- Read the rendered roles, labels, and ARIA attributes, and how focus moves
- Compare with the WAI-ARIA Authoring Practices pattern for the widget and with Base UI's documentation for the primitive
- Read the component's cases in `src/a11y.test.tsx` and `src/keyboard.test.tsx`

**For packaging bugs (Category E):**
- Build with `pnpm build` and inspect `packages/harmonium/dist/`
- Check the `exports` map and `sideEffects` in `packages/harmonium/package.json`, the `'use client'` banner, and what `scripts/check-dist.ts` verifies

**For Phoenix bugs (Category F):**
- Read the `hm_*` component in `packages/harmonium_ex/lib/harmonium/components.ex` and its test in `packages/harmonium_ex/test/harmonium/components_test.exs`
- Compare its markup, classes, and ARIA with the React component, and check whether `priv/static/harmonium.css` matches `packages/harmonium/dist/harmonium.css` after `pnpm build`

If the user has Storybook running (`pnpm storybook`, http://localhost:6006) or the playground (`pnpm --filter @harmonium/playground dev`), you can reproduce the bug there. Don't start a server yourself without asking, and never use ports 4000 or 4100.

Use parallel read-only subagents when you need to search several areas of the codebase at once.

### Step 2: Confirm the root cause

Before fixing, state the root cause:

```
Root cause:
  <file>:<line>: <what's wrong and why>

  The bug occurs because <the causal chain from trigger condition
  to observed behavior>.
```

If you can't determine the root cause with confidence, ask the user ONE clarifying question before going further. Do not guess.

### Step 3: Announce the fix

```
Bug: <title> (#<number>)
Branch: fix/<issue-number>-<short-slug>
Base: <main / 8.x>
Root cause: <one-line summary>
```

---

## Phase 2: Fix

### Step 1: Create a branch

Branch from upstream `main`, or from `8.x` for a v8-only fix:

```bash
git checkout -b fix/<issue-number>-<short-slug> <upstream-remote>/main
```

### Step 2: Write the regression test first

Every bug fix includes a test that:
- **Fails** before the fix
- **Passes** after the fix
- **Covers the specific case** that caused the bug

Add it to the existing test file for the affected component, inside the matching `describe` block, with a name that states the correct behavior. Follow the patterns already there:

- Component tests live next to the component in `ComponentName.test.tsx` and use Vitest, `@testing-library/react`, and `@testing-library/user-event`
- Query by role and accessible name, and drive the component with `userEvent` (clicks and keyboard), not by calling handlers directly
- For a consumer-props bug, assert that the consumer's `onClick`, `id`, or `className` adds to the component's behavior rather than replacing it
- For an accessibility bug, add or fix the case in `src/a11y.test.tsx` (axe) or `src/keyboard.test.tsx` (WAI-ARIA APG keyboard support)
- For a Phoenix bug, add the test to `packages/harmonium_ex/test/harmonium/components_test.exs`

Run the test and confirm it fails for the reason you expect:

```bash
pnpm --filter harmonium exec vitest run src/components/<ComponentName>/<ComponentName>.test.tsx
```

If the bug is purely visual (layout or color that jsdom can't see) and can't be tested programmatically, say so, skip the test, explain why, and rely on screenshots in Phase 3.5.

### Step 3: Implement the fix

- Read the affected files before changing them
- Make the **minimal change** that fixes the bug. No drive-by refactors
- Follow the conventions in `CONTRIBUTING.md` and the surrounding code: variants as enum props rendered as `data-*` attributes, `clsx` with the consumer's `className` last, consumer props merged with Base UI's `mergeProps`, Base UI primitives for interactive behavior, and semantic color tokens only
- Keep public API stable. If the fix has to change a prop, export, class name, `data-*` attribute, CSS custom property, or token name, flag it to the user before making the change
- If you change a component's markup or CSS, update the matching `hm_*` component in `harmonium_ex` if there is one, then after `pnpm build` copy `packages/harmonium/dist/harmonium.css` to `packages/harmonium_ex/priv/static/harmonium.css`
- If you change JSDoc, run `pnpm docs:llms` to regenerate the generated docs. Never hand-edit `llms.txt`, `llms-full.txt`, `packages/harmonium/AGENTS.md`, `packages/harmonium/components.json`, or the component tables in `README.md` and `Introduction.mdx`

### Step 4: Verify the fix

Run the affected tests: the test files you changed plus the tests for each component you changed.

```bash
pnpm --filter harmonium exec vitest run src/components/<ComponentName>/<ComponentName>.test.tsx src/a11y.test.tsx
```

Run the full `pnpm test` when the change touches shared code (`src/utils/`, the tokens, the build scripts). CI runs the full suite with coverage on every PR either way. For a Phoenix fix, run `mix test` in `packages/harmonium_ex/`.

```
Fix verification:
  ✓ Regression test failed before the fix and passes now
  ✓ Existing tests still pass
  ✓ The root cause is addressed (explain how)
  ✓ Edge cases considered (list any)
```

If tests fail, fix them. If you can't after three attempts, stop and show the user the failures.

---

## Phase 3: Self-review

### Step 1: Run the checks CI runs

From the repo root:

```bash
pnpm build
pnpm size
pnpm --filter harmonium run test:coverage
pnpm docs:llms --check
pnpm lint
```

All must pass. Run `pnpm install --frozen-lockfile` first if dependencies changed. If you changed `packages/harmonium_ex/`, component markup or CSS, or the tokens, also run in `packages/harmonium_ex/`:

```bash
mix deps.get --check-locked
mix format --check-formatted
mix compile --warnings-as-errors
mix test
mix hex.build
```

and confirm `packages/harmonium_ex/priv/static/harmonium.css` matches `packages/harmonium/dist/harmonium.css`.

### Step 2: Review the diff

`<base>` is `main`, or `8.x` for a v8 fix.

```bash
git diff <upstream-remote>/<base>
```

For each changed file, check:

- **Public API:** no prop, export, class name, `data-*` attribute, CSS custom property, or token name changed or removed without being flagged as breaking
- **Consumer props:** consumer handlers and `id` still add to the component's behavior, and `className` is still merged last
- **Accessibility:** roles, labels, ARIA, focus order, and keyboard support still match the WAI-ARIA pattern; reduced motion and forced colors still work
- **Styling:** semantic color tokens only, no hard-coded colors or sizes where a token exists, and dark mode still works
- **JSDoc:** the `require-docs` rule passes, and any `@default` still matches the real default
- **Bundle size:** `pnpm size` passes without raising a limit. A raised limit needs a reason in the PR
- **Phoenix parity:** a markup or CSS change has the matching `harmonium_ex` change and a refreshed `priv/static/harmonium.css`
- **Testing:** descriptive names, role-based queries, `userEvent` for interaction, coverage not lower than before
- **Regression risk:** could this fix break other behavior? Check every component that uses the code you changed

### Step 3: Fix what you found

Fix any problems, then re-run the affected tests.

```
Self-review:
  ✓ <relevant categories>
  - (categories not relevant to this change)
```

---

## Phase 3.5: Lintron and screenshots

### Step 1: Run lintron

Read and follow the `lintron` skill, reviewing the current branch against `main` (or `8.x`) plus uncommitted changes.

### Step 2: Report and ask

Show the user what lintron surfaced, grouped as Blocking, Should fix, Nit, and Follow-up, with `path:line` and the proposed fix for each. Ask which improvements to make (one option per finding, or per group when there are many). If lintron found nothing, say so in one line and continue.

**When lintron has findings, STOP and wait for the user's selection. Don't make lintron's changes without their answer.** Follow-up findings become notes for the user, never PR growth.

### Step 3: Make the chosen improvements

Make the changes the user picked, then re-run the regression test and affected tests, `pnpm lint`, and any other Phase 3 checks the changes touch.

### Step 4: Take screenshots

If the diff changes what users see (component markup or `*.module.css`, the design tokens, Storybook stories, or `harmonium_ex` components), read and follow the `screenshots` skill before committing. Work out which components and states to cover from `git diff --merge-base <upstream-remote>/<base> --name-only` (committed, staged, and unstaged changes) and `git ls-files --others --exclude-standard` (new files). Review every image, fix what it turns up, and keep the image list for the PR.

Skip this step for fixes that change nothing visible (types, packaging, behavior with no visual change) and say so.

---

## Phase 4: Changeset, commit, and PR

### Step 1: Add a changeset

A fix users receive needs a changeset. For a fix on `main`, run `pnpm changeset`, choose `patch` for `harmonium` (`major` only if the user agreed to a breaking change), and describe the fix from a user's point of view in one sentence. This writes a file in `.changeset/`. Never edit `packages/harmonium/CHANGELOG.md` by hand.

Skip the changeset when the fix only touches docs, Storybook, the playground, tests, or tooling, and say so. On `8.x`, there are no changesets: the release is versioned by hand in its own PR (see `CONTRIBUTING.md`), so skip this step.

### Step 2: Commit and push

```bash
git add <specific-files>
git commit -m "Fix <lowercase description of the fix>

<root cause in one or two sentences>

Fixes #<issue-number>"
```

Push to the remote you can write to: `origin` in a direct clone with write access, or your fork.

```bash
git push -u <push-remote> fix/<issue-number>-<short-slug>
```

If the user has no fork yet and can't push to upstream, ask before running `gh repo fork --remote`, which creates one on their GitHub account.

### Step 3: Open the draft PR

Open the PR as a draft so the user can look it over and mark it ready. The PR template asks for a Conventional Commit prefix, so title it `fix: <lowercase description>` ("fix: keep Dialog focus inside when a consumer passes onKeyDown"). Use `BREAKING CHANGE:` instead only for an agreed breaking fix. Never start a title or commit subject with `#`.

```bash
gh pr create \
  -R revelrylabs/harmonium \
  --draft \
  --base main \
  --title "fix: <lowercase description>" \
  --body "$(cat <<'EOF'
Fixes #<issue-number>

## What was wrong

<1 to 3 sentences on the root cause>

## What changed

<1 to 3 sentences on the fix, then high-level bullets grouped by concern if needed>

## How it was tested

- Regression test: <test file and test name>
- <anything else you checked>

## Screenshots

<desktop and phone screenshots, light and dark, or remove this section if nothing visible changed>
EOF
)"
```

Use `--base 8.x` for a v8 fix. `gh` can't attach images, so for visible fixes tell the user to drag the screenshots from Phase 3.5 into the PR description. Apply labels only if the user has write access and only ones that exist (`gh label list -R revelrylabs/harmonium`). `bug` is the usual one; add `v9` for a fix on `main`, `accessibility` for an accessibility fix, and `elixir` when `harmonium_ex` changed.

### Step 4: Stay on the fix branch

Leave `fix/<issue-number>-<short-slug>` checked out so the user can test the fix locally.

---

## Phase 5: Wrap up

```
Bug fixed: <title> (#<number>)
Branch: fix/<issue-number>-<short-slug>
PR: <pr-url>
Root cause: <one-line summary>
Regression test: <test file:test name>
Changeset: <patch / skipped, and why>
```

Mark all tasks completed in your task tool.

---

## Error handling

- **Can't reproduce:** if the bug references code or behavior that no longer exists, tell the user. The issue may be stale, or it may only apply to v8.
- **Multiple root causes:** fix them together if they're related, or tell the user they should be separate issues.
- **Not enough information:** ask the user ONE clarifying question. If it's still unclear, draft a comment asking the reporter for details (a code snippet, the `harmonium` and React versions, the browser), and post it only with the user's approval.
- **Bug is in Base UI:** if the root cause is in `@base-ui/react` rather than Harmonium, tell the user. Options are a workaround in Harmonium, a Base UI version bump, or an upstream report. A Base UI bump affects every component, so flag it before making it.
- **Fix changes public API:** flag it before making it. It needs a `major` changeset, the `breaking` label, and a MIGRATION.md note.
- **Fix is risky:** if it touches the design tokens, shared code in `src/utils/`, the build (`tsup.config.ts`, `scripts/`), or the release pipeline (`.github/workflows/`, `.changeset/`, `scripts/check-dist-tag.mjs`), warn the user about the blast radius before implementing. Tokens and shared code affect every consumer.
- **Security bug:** if the bug could let an app built with Harmonium be attacked (for example, injecting HTML or script through a prop), stop and tell the user. Harmonium has no `SECURITY.md`, so it should go to the maintainers privately, not into a public issue or PR description that spells out the exploit.

## Rules

- **Diagnose before fixing.** Never change code until you understand the root cause.
- **Minimal fix.** Only change what's needed to fix the bug.
- **Always write a regression test.** It fails before the fix and passes after.
- **Read before writing.** Always read files before modifying them.
- **Run the CI checks.** `pnpm build`, `pnpm size`, the tests, `pnpm docs:llms --check`, and `pnpm lint` before pushing, plus the `mix` checks when `harmonium_ex` or component markup or CSS changed.
- **Changeset for user-facing fixes.** Never hand-edit `CHANGELOG.md` or the generated docs.
- **Lintron before the PR.** Follow the `lintron` skill, report its findings, and make only the improvements the user picks. Follow the `screenshots` skill for visible changes before committing.
- **Draft PRs against `main`,** or `8.x` for a v8 fix. Never `master`. The user marks the PR ready for review.
- **Nothing public without approval.** Issue comments and forks are created only after the user agrees.
- **Branch naming:** `fix/<issue-number>-<short-slug>`.
- **Stay focused.** If you notice unrelated bugs while diagnosing, note them for the user but don't fix them.
