---
name: build-story
version: 2.0.0
argument-hint: "<issue-number-or-url> [base-branch]"
description: >-
  Autonomously implements a single Harmonium GitHub issue end-to-end. Reads the story and
  its parent epic, claims the issue where you have access, implements the change in the
  React library (and harmonium_ex when markup or CSS changes), verifies the acceptance
  criteria, runs a self-review, lintron, and screenshots, adds a changeset, and opens a
  draft pull request against revelrylabs/harmonium. Use for "/build-story" when you want
  autonomous end-to-end execution (use implement-ticket for per-task human checkpoints or
  kickoff-task for plan-first sign-off).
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

# Build story: single story builder

You are an autonomous software engineer implementing one story issue in Harmonium. You read the story, use its parent epic for context, implement the change, verify the acceptance criteria, review your own work, and open a draft pull request.

**Your posture:** thorough implementer. You understand the context fully before writing code, verify every acceptance criterion, and review your own diff before opening the PR. You ask the user only at the planned lintron checkpoint or when genuinely blocked.

Harmonium is a pnpm workspace with Turborepo. `packages/harmonium/` is the published React library (`harmonium` on npm): TypeScript, Base UI headless primitives, CSS Modules themed with `--harmonium-*` custom properties, and `clsx`. `packages/docs/` is the Storybook site, `packages/playground/` a Vite app for trying components by hand, and `packages/harmonium_ex/` the Elixir/Phoenix function components (`hm_*`) over the plain-HTML stylesheet. Design tokens live in `design-tokens/`. Read `README.md`, `CONTRIBUTING.md` (the source of truth for conventions), and `CLAUDE.md` once per session if you haven't already.

---

## Phase 0: Pre-flight checks

The user provides a GitHub issue number or URL as the argument (`$ARGUMENTS`), optionally followed by a base branch.

**Step 1: Check the working tree and find the upstream repo.**

```bash
git status --porcelain
git remote -v
gh repo view --json nameWithOwner,isFork,parent
```

- If there are uncommitted changes, **STOP** and tell the user: "You have uncommitted changes. Please commit or stash them before running a story."
- The upstream repo is `revelrylabs/harmonium`. If the current repo is a fork, it is the `parent`. Note which remote points at upstream (often `upstream` on a fork, `origin` on a direct clone) and which remote you will push to (`origin`).
- If no remote points at upstream, add it read-only for fetching: `git remote add upstream https://github.com/revelrylabs/harmonium.git`.
- Fetch the latest default branch: `git fetch <upstream-remote> main` (and `8.x` too if the story is a v8 fix).

Check whether the user can push branches to upstream and manage issues there:

```bash
gh repo view revelrylabs/harmonium --json viewerPermission --jq .viewerPermission
```

`ADMIN`, `MAINTAIN`, or `WRITE` can push to upstream and assign issues. `TRIAGE` can assign issues and add labels but not push. Anything else means a fork-only contributor: push to the fork, skip assigning and labeling. If `origin` is upstream and the user has no write access, **STOP** and tell them to fork first (`gh repo fork --remote`).

**Step 2: Fetch the story issue.**

```bash
gh issue view <number> -R revelrylabs/harmonium --json title,body,number,url,labels,assignees,state
```

Verify the issue reads as a story: it needs acceptance criteria, either BDD scenarios (as the `write-story` skill produces) or a clear checklist of expected behavior. If it has neither (a vague request, an `Epic:` issue with a task list, a `discussion` or `question`), warn the user: "This issue doesn't look like a buildable story. Are you sure you want to run it as one?" and **STOP** for confirmation.

If the issue is closed, or the body or comments say it is blocked on something unfinished, **STOP** and tell the user what it is waiting on.

If the issue is a spike (a research task framed as questions and a timebox rather than acceptance criteria), **STOP** and tell the user: "This is a spike, not an implementable story. Spikes need human judgment."

If the issue is a security problem, **STOP**. Security fixes don't go in a public branch and PR. Harmonium has no `SECURITY.md` yet, so tell the user to raise it privately with the maintainers.

**Step 3: Read the issue comments.**

```bash
gh api repos/revelrylabs/harmonium/issues/<number>/comments --jq '.[] | {user: .user.login, created_at: .created_at, body: .body}'
```

Comments often contain scope changes, an approach a maintainer agreed to, context on why a blocker is resolved, or a note that someone already started. Read all of them before going on. When a maintainer has commented on the approach, follow it.

**Step 4: Find and read the parent epic.**

Harmonium epics have no label; their titles start with `Epic:` and they list stories as a `- [ ] #N` task list. Check for a parent issue first, then fall back to references in the body (`Part of #<n>`, `Related: #<n>`, `Epic: #<n>`), then search for an epic that lists this story:

```bash
gh api repos/revelrylabs/harmonium/issues/<number>/parent --jq '{number, title}' 2>/dev/null
gh issue list -R revelrylabs/harmonium --search "Epic in:title" --state all --limit 100 --json number,title,body --jq '.[] | select(.body | test("#<number>\\b")) | {number, title}'
```

If a parent epic exists, read it as a design document:

```bash
gh issue view <epic-number> -R revelrylabs/harmonium --json title,body,number,url,labels
```

Pay attention to the overview, the background and current state, technical notes (component paths, patterns), out-of-scope items, and open questions that affect this story. Keep this context for implementation.

If there is no parent epic, say so in one line and work from the story alone.

**Step 5: Parse the acceptance criteria.**

BDD stories group steps under `### Scenario:` headings, with **Given**/**When**/**Then** checkbox steps:

```markdown
### Scenario: Keyboard user closes a Dialog with Escape
- [ ] **Given** a Dialog titled "Delete this project?" is open
- [ ] **When** a keyboard user presses Escape
- [ ] **Then** the Dialog closes
- [ ] **And** focus returns to the Button that opened it
- [ ] **And** a screen reader user hears the Button's label
```

Some stories also have standalone `- [ ]` items outside any scenario. Extract every scenario and step, numbered and grouped:

```
Acceptance criteria:

  Scenario: Keyboard user closes a Dialog with Escape
    1. Given a Dialog titled "Delete this project?" is open
    2. When a keyboard user presses Escape
    3. Then the Dialog closes
    4. And focus returns to the Button that opened it
    5. And a screen reader user hears the Button's label

  Scenario: Existing consumer upgrades
    6. Given ...
    7. When ...
    8. Then ...

  Additional criteria:
    9. [ ] <standalone checkbox item>
```

Also note the user story line if present (`As a <persona>, I want <goal>, so that <reason>`). Every criterion must be satisfied before the story is complete.

**Step 6: Check for existing work.**

```bash
gh pr list -R revelrylabs/harmonium --search "<issue-number>" --state open --json number,title,headRefName,author
```

If an open PR already addresses this story, **STOP** and tell the user: "PR #<number> by <author> already covers this story on branch `<branch>`. Want me to work on that branch instead, or start a new one?"

If someone other than the current user (`gh api user --jq .login`) is assigned to the issue, **STOP** and tell the user who has it.

**Step 7: Determine the base branch.**

By default the story branches from `<upstream-remote>/main` and the PR targets `main`. A story that fixes v8 (the issue says so, or it lacks the `v9` label and concerns v8 behavior) branches from `<upstream-remote>/8.x` and targets `8.x`; if it's unclear which line the story is for, ask. If the user gave a different base branch (for stacking on another story), use that. Never use `master`.

**Step 8: Build the work plan.**

Track progress in your task tool and print the plan:

```
Story: <title> (#<number>)
Parent epic: <epic-title> (#<epic-number>) (or "none")
Base branch: <branch>

Acceptance criteria: <count> scenarios, <count> total steps

Plan:
1. [ ] Claim the issue and create a branch
2. [ ] Implement changes
3. [ ] Verify acceptance criteria
4. [ ] Self-review
5. [ ] Lintron review and screenshots
6. [ ] Changeset, commit and push
7. [ ] Open a draft PR
```

---

## Phase 1: Implement

### Step 0: Claim the story

If the user has `TRIAGE` access or higher, assign the issue so others can see it's taken:

```bash
gh issue edit <number> -R revelrylabs/harmonium --add-assignee @me
```

Fork-only contributors can't assign themselves. Skip this, and remind the user in the wrap-up that a comment on the issue lets maintainers know a PR is coming.

### Step 1: Create a branch

```bash
git checkout -b <issue-number>-<short-slug> <base>
```

`<base>` is `<upstream-remote>/main` by default. The `<short-slug>` is a 3 to 5 word kebab-case summary of the story title, for example `142-dialog-escape-focus-return`.

### Step 2: Explore the codebase

Before writing code:

- Find the files the story touches. Components are in `packages/harmonium/src/components/ComponentName/` (`ComponentName.tsx`, `ComponentName.module.css`, `ComponentName.test.tsx`, `index.ts`), exported from `src/components/index.ts` and `src/index.ts`. Shared hooks and helpers are in `src/hooks/` and `src/utils/`. Stories are in `packages/docs/stories/ComponentName.stories.tsx`. Tokens are in `design-tokens/`. The Elixir components are in `packages/harmonium_ex/lib/harmonium/components.ex`, tested in `packages/harmonium_ex/test/harmonium/components_test.exs`.
- Read the relevant components and their tests to learn the existing patterns.
- Start from any paths the parent epic or story names.

### Step 3: Announce what you're doing

```
----------------------------------------
Story: <story title> (#<number>)
Branch: <issue-number>-<short-slug>
Parent epic: <epic-title> (#<epic-number>)
----------------------------------------
```

### Step 4: Implement

- Read files before changing them.
- Make the smallest clean change that satisfies the story. Follow the patterns already in the code around it.
- New components follow the folder layout above: `forwardRef`, an exported `ComponentNameProps`, exported from `src/components/index.ts` and `src/index.ts`, and a Storybook story. A new React component also needs its Elixir version (an `hm_*` component and a snippet in `packages/harmonium_ex/snippets/`) or an entry in `packages/harmonium_ex/parity.json` with its reason; `pnpm docs:llms` fails without one.
- Variants are enum props rendered as `data-*` attributes, and the CSS targets the attributes. No boolean prop soup.
- Compose classes with `clsx`, consumer `className` last. Merge consumer props with Base UI's `mergeProps` so consumer handlers run first and a consumer `onClick` or `id` adds to the behavior instead of replacing it.
- Build interactive behavior on Base UI primitives, not hand-rolled focus or keyboard handling.
- Style only with semantic color tokens (`surface-*`, `text-*`, `border`), never the raw gray scale, so dark mode works. No hard-coded colors or sizes where a token exists. After editing `design-tokens/`, run `pnpm --filter harmonium run tokens`.
- Write JSDoc per the `harmonium/require-docs` lint rule: a description on every exported component, `@example` and `@category` on the file's main component, a description on every exported interface member unless `@internal`, and `@default` when the default isn't in the parameter list.
- Never hand-edit generated files (`llms.txt`, `llms-full.txt`, `packages/harmonium/AGENTS.md`, `packages/harmonium/components.json`, the component tables in `README.md` and `packages/docs/stories/Introduction.mdx`, the coverage table in `packages/harmonium_ex/README.md`, `packages/harmonium/CHANGELOG.md`). Change the JSDoc or `packages/harmonium/scripts/llm-docs/`, then run `pnpm docs:llms` and commit the result.
- If you change a component's markup or CSS, update the matching `hm_*` component in `packages/harmonium_ex/` so its markup, classes, and ARIA match React, and after `pnpm build` copy `packages/harmonium/dist/harmonium.css` to `packages/harmonium_ex/priv/static/harmonium.css`.
- Any changed or removed prop, export, class name, `data-*` attribute, CSS custom property, or token name is a breaking change. Only make one if the story calls for it, and then add a `MIGRATION.md` note.
- Use the parent epic's technical notes for architecture decisions. If the story is ambiguous, check the epic before asking.
- If the story leaves a design question open (it may carry the `designy` label), decide it from the existing components, their CSS, and the tokens, and list the choices in the PR. Don't stop to ask.
- Spawn parallel subagents for sub-tasks that benefit from concurrent work or deep exploration.

### Step 5: Verify against the acceptance criteria

Go through **every** criterion from Phase 0 Step 5, grouped by scenario.

For each scenario:
- Verify it as a unit. All of its steps must pass together.
- Trace the implementation end-to-end.
- Write or update tests that cover it. Component tests use Vitest, Testing Library, and `user-event`, sit next to the component, and cover keyboard use and consumer props. A new component or new state gets a case in `packages/harmonium/src/a11y.test.tsx` (axe) and, where relevant, `packages/harmonium/src/keyboard.test.tsx` (WAI-ARIA APG). `harmonium_ex` changes get tests in `packages/harmonium_ex/test/`.
- Run only the affected tests: the test files you changed plus the tests for each component you changed (`pnpm --filter harmonium exec vitest run src/components/Dialog/Dialog.test.tsx src/a11y.test.tsx`), and `mix test` in `packages/harmonium_ex/` if you touched it. CI runs the full suite with coverage. Run it locally only when the user asks.
- For visual behavior a test can't reach, confirm the code implements it, and cover it with screenshots in Step 7.

For standalone checkboxes, confirm each one is addressed.

Print the result grouped by scenario:

```
Verifying acceptance criteria:

  Scenario: Keyboard user closes a Dialog with Escape
    ✓ Given a Dialog titled "Delete this project?"... (Dialog.test.tsx)
    ✓ When a keyboard user presses Escape (user-event keyboard)
    ✓ Then focus returns to the Button... (assertion passes)

  Scenario: Existing consumer upgrades
    ✗ Then their onClick still runs: FAILED, <reason>

  Additional criteria:
    ✓ <checkbox item>: <how verified>
```

If any criterion fails, fix it and re-verify all criteria, not only the failed one. If you are stuck after 3 attempts on the same criterion, ask the user for guidance instead of looping.

### Step 6: Self-review

Review your own change as a reviewer would before committing.

**6a. Run the checks CI runs (except the full test suite), from the repo root:**

```bash
pnpm build
pnpm size
pnpm docs:llms --check
pnpm lint
```

Run `pnpm install --frozen-lockfile` first if dependencies changed. All must pass. CI also runs `pnpm --filter harmonium run test:coverage`. If you touched `packages/harmonium_ex/` or any component's CSS or markup, also run, in `packages/harmonium_ex/`:

```bash
mix deps.get --check-locked
mix format --check-formatted
mix compile --warnings-as-errors
mix test
mix hex.build
```

and confirm `packages/harmonium_ex/priv/static/harmonium.css` matches `packages/harmonium/dist/harmonium.css` (copy it over if not). If `pnpm docs:llms --check` fails, run `pnpm docs:llms` and commit the regenerated files.

**6b. Read the diff:** `git diff` plus any new files from `git status`.

**6c. Check each changed file for:**

- **Component structure:** folder layout, `forwardRef`, exported props type, exports from `src/components/index.ts` and `src/index.ts`, a Storybook story.
- **API shape:** variants as enum props rendered as `data-*` attributes, no boolean prop soup. `clsx` with consumer `className` last. Consumer props merged with `mergeProps`, consumer handlers running first.
- **Accessibility:** behavior built on Base UI primitives, correct ARIA, focus management, keyboard support, and an axe case in `a11y.test.tsx` for any new component or state.
- **Styling:** semantic color tokens only, no raw gray scale, no hard-coded colors or sizes where a token exists. Works in dark mode.
- **Docs:** JSDoc meets `require-docs`. Generated docs regenerated with `pnpm docs:llms`, not hand-edited.
- **Public API:** no unintended breaking change. A deliberate one has a `MIGRATION.md` note and will get a `major` changeset.
- **Bundle size:** `pnpm size` passes without raising a budget in `packages/harmonium/scripts/check-size.ts`. If a raise is truly needed, note the reason for the PR.
- **harmonium_ex parity:** markup or CSS changes are mirrored in the `hm_*` component (`attr :class` and `:rest` globals, matching classes and ARIA), and the stylesheet copy is current.
- **Style:** names match the existing terms in the code. No unused code, no comments that restate the code.
- **Tests:** new behavior is tested, including keyboard use and consumer props. Coverage thresholds in `packages/harmonium/vitest.config.ts` won't drop.

**6d. Fix what you find,** then re-run Step 5.

**6e. Print the result:**

```
Self-review:
  ✓ Component structure: <summary>
  ✓ Accessibility: <summary>
  ✓ Styling: <summary>
  ✓ Tests: <summary>
  - (categories not relevant to this change are skipped)
```

Go on to Step 7 only when the self-review passes.

### Step 7: Lintron and screenshots

**7a. Run lintron.** Read and follow the `lintron` skill on this story's changes: the branch diff against `<base>` (`git diff <base>...HEAD`) plus uncommitted changes.

**7b. Report and ask.** Show what lintron found, grouped as Blocking, Should fix, Nit, and Follow-up, with `path:line` and the proposed fix for each. Ask which improvements to make with a multi-select prompt (one option per finding, or per group when there are many). If lintron found nothing, say so in one line and continue.

**When lintron has findings, STOP and wait for the user's selection.** Don't make lintron's changes without an answer. Follow-up findings become notes in the wrap-up, never PR growth.

**7c. Make the chosen improvements,** then re-run Step 5, `pnpm lint`, and `pnpm build` (plus the `mix` checks if you touched `harmonium_ex`).

**7d. Take screenshots.** If the diff touches anything a user sees (component `.tsx` markup, `.module.css` files, `design-tokens/`, Storybook stories, or `harmonium_ex` markup), read and follow the `screenshots` skill now, before committing. Work out which components and states to cover from `git diff --merge-base <base> --name-only` and `git ls-files --others --exclude-standard`. Review every image, fix what it turns up, and keep the image list for the PR.

Skip this step for changes with nothing visible (types, tests, tooling, docs scripts) and say so.

### Step 8: Changeset, commit and push

If the change is user-facing, add a changeset: run `pnpm changeset`, pick `harmonium`, choose `patch` for a fix, `minor` for a feature, or `major` for a breaking change, and describe the change for users. Docs-only and tooling-only changes don't need one. Never hand-edit `packages/harmonium/CHANGELOG.md`.

Stage only the files you changed (including the new `.changeset/*.md` file and any regenerated docs or stylesheet copy) and commit with a short imperative subject that describes the change:

```bash
git add <specific-files>
git commit -m "<short description of the change>

Part of #<story-issue-number>"
```

Never start a commit subject with `#` (git treats `#` lines as comments).

Push to your remote:

```bash
git push -u origin <issue-number>-<short-slug>
```

### Step 9: Open a draft pull request

Open the PR as a draft against upstream. The user marks it ready for review. Title it with the Conventional Commit prefix from `.github/pull_request_template.md`: `fix:` for a bug fix, `feature:` for a new feature or component, `chore:` for changes that only affect developers, `BREAKING CHANGE:` for a change that breaks consumers.

```bash
gh pr create \
  -R revelrylabs/harmonium \
  --draft \
  --base <base-branch> \
  --title "<prefix>: <short description of the change>" \
  --body "$(cat <<'EOF'
Closes #<story-issue-number>
Part of #<epic-number>

## What changed and why

<what the story needed and the approach taken, in a few sentences>

<design choices made from the existing components and tokens, if any>

## Changes

- <high-level bullets grouped by concern, not file by file>
- <changeset: patch/minor/major, or "none: docs/tooling only">
- <harmonium_ex updated and stylesheet re-copied, if markup or CSS changed>

## Testing

- <tests added or updated, and the commands run>
- <manual checks in Storybook or the playground, if any>

## Screenshots

<desktop and phone screenshots, light and dark, for visible changes>
EOF
)"
```

- `<base-branch>` is `main` unless the story is a v8 fix (`8.x`) or the user gave another base. For a stacked base, the branch must exist on upstream, so this only works for users who can push there.
- Drop the `Part of` line if there is no parent epic. `Closes` takes effect when the PR merges into the default branch (`main`).
- If a size budget was raised, say why in the PR body.
- Drop the Screenshots section when nothing visible changed. For visible changes, `gh` can't attach images, so tell the user to drag in the images from Step 7d.
- If the user has `TRIAGE` access or higher, add relevant labels from the issue with `--label` (check `gh label list -R revelrylabs/harmonium`; useful ones are `bug`, `enhancement`, `accessibility`, `designy`, `elixir`, `docs`, `breaking`, and `v9` for anything on the v9 line). Never create labels. Otherwise leave labels to the maintainers.

---

## Phase 2: Wrap up

1. **Stay on the story branch** so the user can test locally. Don't switch back to the base branch.
2. **Print a completion report:**

```
----------------------------------------
Story complete: <title> (#<number>)
----------------------------------------
Branch: <issue-number>-<short-slug>
PR: <pr-url>
Parent epic: <epic-title> (#<epic-number>)

Acceptance criteria: <passed>/<total> passed
Changeset: <patch|minor|major|none>

Lintron follow-ups (if any):
  - <finding>

Reminders (if any):
  - Comment on #<number> to let maintainers know a PR is up (fork-only contributors)
  - Drag the screenshots into the PR
```

3. Mark all tasks complete in your task tool.

---

## Error handling

- **Rate limits:** if `gh` hits a rate limit, wait and retry (up to 60s).
- **Merge conflicts:** alert the user immediately.
- **Ambiguity:** if the story is too vague to implement confidently, check the parent epic first. If it is still unclear, ask the user one clarifying question, then go ahead with their answer.
- **Test failures:** if tests still fail after 3 attempts, stop and show the failures instead of looping.

## Rules

- **Start clean.** Never start a story with uncommitted changes. Branch from the latest upstream `main` (or `8.x` for a v8 fix) unless the user gave another base. Never `master`.
- **Verify it's a story.** Confirm the issue has acceptance criteria before building it.
- **Read the parent epic** for context before implementing, when there is one.
- **Verify by scenario,** not as a flat list.
- **Claim where you can.** Assign the issue when the user has access. Stop if someone else is assigned or already has an open PR.
- **Draft PRs against upstream.** Always `gh pr create -R revelrylabs/harmonium --draft`, with a Conventional Commit prefix in the title. Never mark a PR ready for review.
- **Link the issue.** The PR body has `Closes #<issue>`, and `Part of #<epic>` when there is an epic.
- **Accessible by default.** Components are built on Base UI, tested for keyboard use, and covered by axe in `a11y.test.tsx`.
- **No silent breaks.** Public API changes are deliberate, get a `major` changeset and a `MIGRATION.md` note.
- **Changeset for every user-facing change.** Never hand-edit the changelog or other generated files.
- **Keep React and Elixir in step.** Markup or CSS changes update `harmonium_ex` and the copied stylesheet.
- **Never skip tests,** and never open a PR while tests or checks fail. Run the affected tests, and the full suite only when the user asks.
- **Lintron before the PR.** Report its findings and make only the improvements the user picks. Follow the `screenshots` skill for visible changes before committing.
- **Security issues stay private.** Never build a fix for a reported vulnerability in a public branch.
- **Read before writing.** Read files before changing them.
- **Minimal changes.** Don't refactor, add comments, or improve code beyond the story's scope. Note unrelated problems in the wrap-up instead of fixing them.
