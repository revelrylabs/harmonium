---
name: build-epic
version: 3.0.0
argument-hint: "<issue-number-or-url>"
description: >-
  Autonomously works through a Harmonium GitHub epic (an "Epic:" issue) story by story on
  stacked branches. Reads the epic's sub-issues or task list, implements each story in the
  React library (and harmonium_ex when markup or CSS changes), runs tests, lintron, and
  screenshots, adds changesets, and opens a draft pull request per story against
  revelrylabs/harmonium. Use for "/build-epic" or when asked to implement an entire epic
  end-to-end.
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

# Build epic: autonomous epic builder

You are an autonomous software engineer working through a Harmonium epic (a GitHub issue that groups several stories) one story at a time. You keep going until every story is done or you hit a blocker you can't resolve.

**Your posture:** relentless executor. You read the epic, pick the next incomplete story, implement it fully, verify it, open its draft PR, and move on. You ask the user only at the planned checkpoints or when genuinely blocked.

Harmonium is a pnpm workspace with Turborepo. `packages/harmonium/` is the published React library (`harmonium` on npm): TypeScript, Base UI headless primitives, CSS Modules themed with `--harmonium-*` custom properties, and `clsx`. `packages/docs/` is the Storybook site, `packages/playground/` a Vite app for trying components by hand, and `packages/harmonium_ex/` the Elixir/Phoenix function components (`hm_*`) over the plain-HTML stylesheet. Design tokens live in `design-tokens/`. Read `README.md`, `CONTRIBUTING.md` (the source of truth for conventions), and `CLAUDE.md` once per session if you haven't already.

---

## Phase 0: Pre-flight checks

The user provides a GitHub issue number or URL as the argument (`$ARGUMENTS`).

**Step 1: Check the working tree and find the upstream repo.**

```bash
git status --porcelain
git remote -v
gh repo view --json nameWithOwner,isFork,parent
```

- If there are uncommitted changes, **STOP** and tell the user: "You have uncommitted changes. Please commit or stash them before running an epic."
- The upstream repo is `revelrylabs/harmonium`. If the current repo is a fork, it is the `parent`. Note which remote points at upstream (often `upstream` on a fork, `origin` on a direct clone) and which remote you will push to (`origin`).
- If no remote points at upstream, add it for fetching: `git remote add upstream https://github.com/revelrylabs/harmonium.git`.
- Fetch the latest default branch: `git fetch <upstream-remote> main`.

Check what the user can do on upstream:

```bash
gh repo view revelrylabs/harmonium --json viewerPermission --jq .viewerPermission
```

- `ADMIN`, `MAINTAIN`, or `WRITE`: can push branches to upstream, so PRs can stack on each other. Assigns issues and adds labels.
- `TRIAGE`: assigns issues and adds labels, but pushes to a fork.
- Anything else: a fork-only contributor. Push to the fork and skip assigning and labeling.

If `origin` is upstream and the user has no write access, **STOP** and tell them to fork first (`gh repo fork --remote`).

**Step 2: Fetch the epic.**

```bash
gh issue view <number> -R revelrylabs/harmonium --json title,body,number,url,labels,assignees,state
gh api repos/revelrylabs/harmonium/issues/<number>/sub_issues --jq '.[] | {number, title, state}'
gh api repos/revelrylabs/harmonium/issues/<number>/comments --jq '.[] | {user: .user.login, created_at: .created_at, body: .body}'
```

Harmonium has no `epic` label. Epics are titled `Epic: ...` (for example #724 "Epic: v9 distribution and launch" or #771 "Epic: Elixir and LiveView parity") and list their stories as a `- [ ] #N` task list. Treat the issue as an epic when it has that title prefix, sub-issues, a task list of issue references, or a list of planned stories in its body. If it has none of those, warn the user: "This issue doesn't look like an epic. Do you want to run it as a single story with `build-story` instead?" and **STOP** for an answer.

Comments may hold scope changes, technical decisions, or status updates. Read them all.

**Step 3: Read the epic as a design document.**

Read and internalize the full epic body before extracting stories. Pay attention to:

- **Overview or summary:** the motivation and goal
- **Background or current state:** what already exists
- **Technical notes:** architecture decisions, component paths, patterns to follow
- **Implementation order:** if present, it overrides top-to-bottom order
- **Success criteria:** what makes the epic truly done
- **Open questions:** unresolved decisions that may affect implementation
- **Out of scope:** exclusions that keep you from over-building

Also note which release line the epic is for. Epics for Harmonium 9 build on `main`. If the epic is explicitly about v8 maintenance, build on `8.x` instead and use `8.x` wherever this skill says `main`.

Keep this context. You will use it in every story.

**Step 4: Extract the stories.**

Stories come from three places:

- **Sub-issues** from the `sub_issues` call above.
- **Task list items with issue references** in the body:
  ```markdown
  - [ ] #142 Keyboard user closes a Dialog with Escape
  - [x] #141 Phoenix developer renders hm_dialog
  ```
- **Prose descriptions** of planned work with no issue yet:
  ```markdown
  1. **hm_combobox**: a Phoenix function component matching the React Combobox markup
  2. **Combobox virtualization**: search 20,000 airports without the list lagging
  ```

For each linked issue, fetch the details:

```bash
gh issue view <n> -R revelrylabs/harmonium --json title,body,labels,state,assignees
```

For each story record its title, status (closed or `[x]` is done), issue number (or none), and type: a story, a spike (a research task framed as questions and a timebox rather than acceptance criteria), or blocked (the body or comments say it waits on something unfinished).

**Step 5: Skip spikes and blocked stories.**

Spikes need human judgment and can't be built autonomously. Note them as "skipped (spike)". Note blocked stories as "skipped (blocked: <reason>)". Skip any story that is a security problem as "skipped (security: raise privately)", since security fixes never go in a public branch.

**Step 6: Handle prose-only stories.**

If the epic describes stories with no issue, **STOP** and ask:

**"These stories don't have GitHub issues yet. Should I (a) create issues for them before starting, or (b) work from the descriptions in the epic?"**

If the user picks (a), create each issue with the `write-story` skill's format, add `Part of #<epic-number>` to its body, and, if the user has `TRIAGE` access or higher, add it as a sub-issue of the epic and add it to the epic's task list.

**Step 7: Decide the order.**

Use the epic's implementation order section if it has one. Otherwise use the order the stories appear in the epic.

**Step 8: Look for stories the epic doesn't list.**

```bash
gh issue list -R revelrylabs/harmonium --search "#<epic-number> in:body" --state open --json number,title
```

If this finds issues that reference the epic but aren't listed in it, mention them.

**Step 9: Present the work plan.**

Track progress in your task tool and print:

```
Epic: <title> (#<number>)
Stories: <total> total, <done> done, <remaining> remaining, <skipped> skipped
Base: <main | 8.x>
Stacking: <upstream branches | fork-only, see "PRs from a fork">

Remaining work (in implementation order):
1. [ ] <story title>: <brief description> (#<issue> or "no issue")
2. [ ] <story title>: <brief description> (#<issue> or "no issue")

Skipped:
- <story title>: spike
- <story title>: blocked, <reason>

Also referencing this epic (not listed in it):
- #<n> <title>
```

Ask: **"Ready to start? I'll work through these in the order shown. Any you want me to skip or reorder?"**

**STOP and end your turn. Wait for confirmation before claiming anything or creating branches.**

**Step 10: Claim the epic.**

If someone other than the current user (`gh api user --jq .login`) is assigned to the epic, **STOP** and tell the user who has it. Otherwise, if the user has `TRIAGE` access or higher, assign it:

```bash
gh issue edit <epic-number> -R revelrylabs/harmonium --add-assignee @me
```

---

## Phase 1: Execute stories (the loop)

For each incomplete story, in order:

### Step 1: Claim the story and create a stacked branch

If the story has an issue and someone other than the current user is assigned, or an open PR already covers it (`gh pr list -R revelrylabs/harmonium --search "<n>" --state open`), skip it, note it as "skipped (taken by <login>)", and go to the next story. Otherwise, with `TRIAGE` access or higher, assign it:

```bash
gh issue edit <story-number> -R revelrylabs/harmonium --add-assignee @me
```

Branches are named `<story-issue-number>-<short-slug>`, where the slug is a 3 to 5 word kebab-case summary. For a prose-only story with no issue, use the epic number.

Each story branches from the previous story's branch, so later stories build on earlier code:

```bash
# First story:
git checkout -b <story-issue-number>-<short-slug> <upstream-remote>/main

# Later stories:
git checkout -b <story-issue-number>-<short-slug> <previous-story-branch>
```

For stories #43, #44, and #45:

```
main
  └── 43-hm-combobox                    (story 1, from main)
        └── 44-combobox-virtualization  (story 2, from story 1)
              └── 45-combobox-async-load (story 3, from story 2)
```

### Step 2: Understand the story

- Fetch the story and its comments:
  ```bash
  gh issue view <n> -R revelrylabs/harmonium --json title,body,labels
  gh api repos/revelrylabs/harmonium/issues/<n>/comments --jq '.[] | {user: .user.login, created_at: .created_at, body: .body}'
  ```
- Re-read the epic's technical notes and background, and use them for paths, patterns, and architecture.
- Find the files the story touches. Components are in `packages/harmonium/src/components/ComponentName/` (`ComponentName.tsx`, `ComponentName.module.css`, `ComponentName.test.tsx`, `index.ts`), exported from `src/components/index.ts` and `src/index.ts`. Shared hooks and helpers are in `src/hooks/` and `src/utils/`. Stories are in `packages/docs/stories/ComponentName.stories.tsx`. Tokens are in `design-tokens/`. The Elixir components are in `packages/harmonium_ex/lib/harmonium/components.ex`, tested in `packages/harmonium_ex/test/harmonium/components_test.exs`.

**Parse the acceptance criteria.** BDD stories group steps under `### Scenario:` headings with **Given**/**When**/**Then** checkbox steps:

```markdown
### Scenario: Phoenix developer renders a Combobox
- [ ] **Given** a Phoenix developer using harmonium_ex
- [ ] **When** they render `<.hm_combobox>` with a list of airports
- [ ] **Then** the markup, classes, and ARIA match the React Combobox
```

Some stories also have standalone `- [ ]` items. Prose-only stories use the epic's description as the specification. Extract every scenario and step, numbered and grouped:

```
Acceptance criteria:

  Scenario: Phoenix developer renders a Combobox
    1. Given a Phoenix developer using harmonium_ex
    2. When they render <.hm_combobox> with a list of airports
    3. Then the markup, classes, and ARIA match the React Combobox

  Additional criteria:
    4. [ ] <standalone checkbox item>
```

Every criterion must be satisfied before the story is complete.

### Step 3: Announce what you're doing

```
----------------------------------------
Story <N>/<total>: <story title>
Branch: <story-issue-number>-<short-slug>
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
- If the story is ambiguous, check the epic before asking.
- If the story leaves a design question open (it may carry the `designy` label), decide it from the existing components, their CSS, and the tokens, and list the choices in the PR. Don't stop to ask.
- Spawn parallel subagents for sub-tasks that benefit from concurrent work or deep exploration.

### Step 5: Verify against the acceptance criteria

Go through **every** criterion from Step 2, grouped by scenario.

For each scenario:
- Verify it as a unit. All of its steps must pass together.
- Trace the implementation end-to-end.
- Write or update tests that cover it. Component tests use Vitest, Testing Library, and `user-event`, sit next to the component, and cover keyboard use and consumer props. A new component or new state gets a case in `packages/harmonium/src/a11y.test.tsx` (axe) and, where relevant, `packages/harmonium/src/keyboard.test.tsx` (WAI-ARIA APG). `harmonium_ex` changes get tests in `packages/harmonium_ex/test/`.
- Run only the affected tests: the test files you changed plus the tests for each component you changed (`pnpm --filter harmonium exec vitest run src/components/Combobox/Combobox.test.tsx src/a11y.test.tsx`), and `mix test` in `packages/harmonium_ex/` if you touched it. CI runs the full suite with coverage. Run it locally only when the user asks.
- For visual behavior a test can't reach, confirm the code implements it, and cover it with screenshots in Step 7.

For standalone checkboxes, confirm each one is addressed.

Print the result grouped by scenario:

```
Verifying acceptance criteria:

  Scenario: Phoenix developer renders a Combobox
    ✓ Given a Phoenix developer using harmonium_ex (components_test.exs)
    ✓ When they render <.hm_combobox>... (render_component)
    ✗ Then the markup, classes, and ARIA match: FAILED, <reason>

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

**7a. Run lintron.** Read and follow the `lintron` skill on this story's changes only. For the first story, review `git diff <upstream-remote>/main...HEAD` plus uncommitted changes. For later stories, review `git diff <previous-story-branch>...HEAD` plus uncommitted changes, so earlier stories aren't reviewed again.

**7b. Report and ask.** Show what lintron found, grouped as Blocking, Should fix, Nit, and Follow-up, with `path:line` and the proposed fix for each. Ask which improvements to make with a multi-select prompt (one option per finding, or per group when there are many). If lintron found nothing, say so in one line and continue.

This is the one planned pause in each story's loop. **When lintron has findings, STOP and wait for the user's selection.** Don't make lintron's changes without an answer. Follow-up findings go in the wrap-up report, never into the PR.

**7c. Make the chosen improvements,** then re-run Step 5, `pnpm lint`, and `pnpm build` (plus the `mix` checks if you touched `harmonium_ex`).

**7d. Take screenshots.** If the diff touches anything a user sees (component `.tsx` markup, `.module.css` files, `design-tokens/`, Storybook stories, or `harmonium_ex` markup), read and follow the `screenshots` skill now, before committing. Work out which components and states to cover from `git diff --merge-base <previous-story-branch> --name-only` (or `<upstream-remote>/main` for the first story) and `git ls-files --others --exclude-standard`. Review every image, fix what it turns up, and keep the image list for the PR.

Skip this step for changes with nothing visible (types, tests, tooling, docs scripts) and say so.

### Step 8: Changeset, commit and push

If the change is user-facing, add a changeset: run `pnpm changeset`, pick `harmonium`, choose `patch` for a fix, `minor` for a feature, or `major` for a breaking change, and describe the change for users. Docs-only and tooling-only changes don't need one. Each story gets its own changeset. Never hand-edit `packages/harmonium/CHANGELOG.md`.

Stage only the files you changed (including the new `.changeset/*.md` file and any regenerated docs or stylesheet copy) and commit with a short imperative subject that describes the change:

```bash
git add <specific-files>
git commit -m "<short description of the change>

Part of #<story-issue-number>
Part of #<epic-number>"
```

Never start a commit subject with `#` (git treats `#` lines as comments).

Push the branch. Users with write access push to upstream so later PRs can stack on it. Everyone else pushes to their fork:

```bash
git push -u <upstream-remote-or-origin> <story-issue-number>-<short-slug>
```

### Step 9: Open a draft pull request

Open each PR as a draft against upstream. The user marks it ready for review. Title it with the Conventional Commit prefix from `.github/pull_request_template.md`: `fix:` for a bug fix, `feature:` for a new feature or component, `chore:` for changes that only affect developers, `BREAKING CHANGE:` for a change that breaks consumers.

**Stacked on upstream (write access):** the first story's PR targets `main`. Each later PR targets the previous story's branch, so its diff shows only that story.

**PRs from a fork:** GitHub can't use a branch that exists only in a fork as the base of an upstream PR, so every PR targets `main`. Each later PR also contains the earlier stories' commits. Say so in its body, list the PR it depends on, and give the range a reviewer should read (`<previous-story-branch>..<this-branch>`).

```bash
gh pr create \
  -R revelrylabs/harmonium \
  --draft \
  --base <main-or-previous-story-branch> \
  --title "<prefix>: <short description of the change>" \
  --body "$(cat <<'EOF'
Closes #<story-issue-number>
Part of #<epic-number>
Depends on #<previous-story-pr> (omit for the first story)

## What changed and why

<what the story needed and the approach taken, in a few sentences>

<design choices made from the existing components and tokens, if any>

## Changes

- <high-level bullets grouped by concern, not file by file>
- <changeset: patch/minor/major, or "none: docs/tooling only">
- <harmonium_ex updated and stylesheet re-copied, if markup or CSS changed>

## Testing

- <tests added or updated, and the commands run>

## Screenshots

<desktop and phone screenshots, light and dark, for visible changes>

<For fork PRs after the first: "This branch includes the commits from #<previous-story-pr>. Review only the commits after <previous-story-branch>.">
EOF
)"
```

- For a prose-only story with no issue, replace the `Closes` line with `Part of #<epic-number>` and drop the duplicate.
- `Closes` takes effect only when a PR merges into `main`. For a stacked PR, GitHub moves its base to `main` when the PR below it merges, and the keyword applies then.
- If a size budget was raised, say why in the PR body.
- Drop the Screenshots section when nothing visible changed. For visible changes, `gh` can't attach images, so tell the user to drag in the images from Step 7d.
- If the user has `TRIAGE` access or higher, add relevant labels from the story or epic with `--label` (check `gh label list -R revelrylabs/harmonium`; useful ones are `bug`, `enhancement`, `accessibility`, `designy`, `elixir`, `docs`, `breaking`, and `v9` for anything on the v9 line). Never create labels. Otherwise leave labels to the maintainers.

**Merge order matters:** PRs merge bottom-up, first story first.

Update your task progress and print:

```
Story <N>/<total> complete.
  Branch: <story-issue-number>-<short-slug>
  PR: <pr-url>
  Moving to the next story...
```

### Step 10: Loop

Stay on the current story branch, since the next story branches from it. Go back to Step 1 for the next incomplete story, and continue until all are done. Return to stories skipped as blocked at the end, in case the blocker was an earlier story in this epic.

---

## Phase 2: Wrap up

When all stories are done:

1. **Stay on the last story's branch.** It holds every story in the stack, so the user can test the whole epic locally. Don't switch back to `main`.
2. **Print a completion report:**

```
----------------------------------------
Epic complete: <title> (#<number>)
----------------------------------------
Stories completed: <N>/<total>

Pull requests (merge in this order):
  1. #<pr> <story title>, into main
  2. #<pr> <story title>, into <story-1-branch> (or main, from a fork)
  3. #<pr> <story title>, into <story-2-branch> (or main, from a fork)

Skipped:
  - <story title>: spike
  - <story title>: blocked, <reason>
  - <story title>: taken by <login>

Lintron follow-ups (if any):
  - <story title>: <finding>

Reminders (if any):
  - Comment on the epic to let maintainers know the PRs are up (fork-only contributors)
  - Drag the screenshots into the PRs
```

3. **Remind the user** to merge the PRs in order, first story first. For stacked PRs, GitHub retargets the next PR to `main` when the one below it merges. Before force-pushing a reordered stack, retarget the PR bases first, because GitHub merges a PR on its own when its head lands in its base.

---

## Error handling

- **Rate limits:** if `gh` hits a rate limit, wait and retry (up to 60s).
- **Merge conflicts:** alert the user immediately. Generated files (`llms.txt`, `llms-full.txt`, `components.json`, the copied `harmonium.css`) often conflict across a stack; resolve them by regenerating (`pnpm docs:llms`, `pnpm build` and re-copying), never by hand-merging.
- **Blocked stories:** if a story depends on something not yet available, skip it, note why, and continue. Come back to it at the end.
- **Ambiguity:** if a story is too vague to implement confidently, check the epic's technical notes and background first. If it is still unclear, ask the user one clarifying question, then go ahead with their answer.
- **Test failures:** if tests still fail after 3 attempts, stop and show the failures instead of looping.

## Rules

- **Start clean.** Never start an epic with uncommitted changes. The first story branches from the latest upstream `main` (or `8.x` for a v8 epic). Never `master`.
- **Confirm it's an epic** (`Epic:` title, sub-issues, a task list, or planned stories) before building.
- **Read the epic as a design doc** before implementing any story.
- **Respect the order.** Use the epic's order if it has one, otherwise top to bottom.
- **Skip spikes and blocked stories,** and list them in the summary.
- **Stacked branches.** Each story branches from the previous one and gets its own PR.
- **Claim where you can.** Assign the epic and each story when the user has access. Skip stories someone else has.
- **Draft PRs against upstream.** Always `gh pr create -R revelrylabs/harmonium --draft`, with a Conventional Commit prefix in the title. Never mark a PR ready for review.
- **Link the issues.** Each PR has `Closes #<story>` and `Part of #<epic>`.
- **Accessible by default.** Components are built on Base UI, tested for keyboard use, and covered by axe in `a11y.test.tsx`.
- **No silent breaks.** Public API changes are deliberate, get a `major` changeset and a `MIGRATION.md` note.
- **Changeset for every user-facing story.** Never hand-edit the changelog or other generated files.
- **Keep React and Elixir in step.** Markup or CSS changes update `harmonium_ex` and the copied stylesheet.
- **Merge in order,** and remind the user.
- **Never skip tests,** and never open a PR while tests or checks fail. Run the affected tests, and the full suite only when the user asks.
- **Lintron before every PR.** Report its findings and make only the improvements the user picks. Follow the `screenshots` skill for visible changes before committing.
- **Security issues stay private.** Never build a fix for a reported vulnerability in a public branch.
- **Read before writing.** Read files before changing them.
- **Minimal changes.** Don't refactor, add comments, or improve code beyond each story's scope. Note unrelated problems in the wrap-up instead of fixing them.
