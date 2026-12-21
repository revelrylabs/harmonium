---
name: deep-review
argument-hint: "[PR number] [what to focus on]"
description: Deep lintron review of a Harmonium PR or the current branch. Triages the diff for sensitive areas and blast radius, runs parallel subagents (three lens reviewers, plus a sensitive-area reviewer when the diff touches public API, accessibility, design tokens, bundle size, the release pipeline, generated docs, harmonium_ex parity, or workflows), then merges and verifies their findings. Use for "/deep-review", "deep lintron", or when a PR is big or risky enough that one lintron pass might miss things.
---

# deep-review

Run `lintron` as several focused subagents in parallel, then merge, verify, and report their findings. The standards, sensitive-area checklists, component checklist, severity scale, and output format all come from `.claude/skills/lintron/SKILL.md`. This skill decides where each reviewer looks.

## 1. Get the target

The arguments come from the user's request (`$ARGUMENTS`): an optional PR number, then any direction from the requester. Resolve the base ref and the target as lintron's "Get the target" section does (`main`, or `8.x` for a v8 fix), and note how reviewers should read it:

- **PR:** checked out, so the working tree is the PR head. Read files directly and diff with `git diff <base>...HEAD`.
- **No PR number:** the current branch. Read files directly and diff with `git diff <base>` so uncommitted changes are included.

Collect the title, body, head commit, linked issue number, and changed file list. Without a PR, take the intent from the branch's commits. Read the body and the linked issue, and write one sentence on what the change is meant to do.

Follow lintron's "Direction from the requester" section: let the direction shape the triage and the merge, and pass it to every reviewer.

Read the PR's reviews and comments as lintron's "The conversation so far" section describes. A deep review still covers the whole diff, but it doesn't repeat what was already raised, so pass every reviewer the list of earlier findings and what was decided about them.

## 2. Triage

Do lintron's "Sensitive areas" pass once yourself, so every reviewer starts from the same map:

- Tag each changed file with the areas whose signals it matches. When a file spans areas, tag the hunks.
- Trace the blast radius as lintron describes, and list the users whose behavior changes as `path:line`: other components, shared utilities, stories, `harmonium_ex` components, and the public surface (exports, `hm-*` classes, `--harmonium-*` properties, tokens) that consumers outside the repo depend on.
- Write the risk map: each tagged area, its files or hunks, and the users it reaches.

Run the checks once here, as lintron's "Checks" section lists them (`pnpm build`, `pnpm size`, `pnpm docs:llms --check`, `pnpm lint`, the touched test files plus the shared a11y, keyboard and consumer-props suites, and the `harmonium_ex` checks and stylesheet diff when they apply), so the reviewers don't each run them. Keep the results for the report.

## 3. Spawn the reviewers in one message

Launch them as parallel subagents in a single turn so they run concurrently. Each prompt is the shared brief plus that reviewer's focus.

- Always spawn the three lens reviewers.
- When triage tagged Public API and breaking changes, Accessibility, Design tokens and theming, Bundle size and tree-shaking, Release pipeline and dependencies, Generated docs, harmonium_ex parity and the copied stylesheet, or Workflows, add a sensitive-area reviewer for those areas.
- When areas from both groups below have substantial changes, split the work across two sensitive-area reviewers:
  - **Consumer-facing:** Public API and breaking changes, Accessibility, Design tokens and theming.
  - **Build and delivery:** Bundle size and tree-shaking, Release pipeline and dependencies, Generated docs, harmonium_ex parity and the copied stylesheet, Workflows.

Shared brief (fill in the placeholders):

> Review revelrylabs/harmonium <PR #n or the current branch> ("<title>", base `<base>`, linked issue #<issue>). The change is meant to <intent>. The requester's direction: <direction, or "none">. Put your effort where it points within your focus. Already raised in earlier reviews, with what was decided, so don't report these again: <titles with path:line and status, or "nothing">. First read `.claude/skills/lintron/SKILL.md` in full. Follow steps 1, 3, 5, and 7 of its "How to review" plus its severity and phrasing rules. In step 1, skip "The conversation so far": the list above replaces it, and you review the whole diff. Skip steps 2, 4, and 6: the risk map below replaces the triage, the checks have already run (results below), and the checklists belong to whichever reviewer the focus below assigns them to. <How to read the target and which diff command to use>. Don't check out or switch branches, don't run git commands that change state, don't run builds or installs, and never post to GitHub. Return your findings to me. Changed files: <list>.
>
> Risk map from triage: <areas, with their files or hunks and the users each reaches>.
>
> Check results: <each check and its result>.
>
> Your focus is below. Go deep on it only, because other reviewers cover the rest. Back every finding with code you read. Return only findings, each as: severity (Blocking / Should fix / Nit / Follow-up), `path:line`, the problem in one or two sentences with the principle, the concrete fix (snippet if short), and the evidence you checked (file and line of the existing code you compared against). If nothing in your focus is wrong, return "no findings".

Focuses:

1. **Design and ownership.** Lenses 1 (reuse what exists), 2 (logic lives where it belongs), 3 (consumers own their control flow), and 8 (scope). Hunt for an existing utility, Base UI part, token, or sibling-component pattern the PR duplicates, styling decided in TSX that belongs in the CSS Module, behavior hand-rolled where Base UI has it, and new props where composition would do. Use the users in the risk map to judge whether the change sits at the right level.
2. **Correctness.** Lens 4 (types and the rendered DOM), plus lintron's component checklist for every added or changed component: files and exports, `forwardRef`, `data-*` variants, `clsx` with `className` last, `mergeProps` so consumer handlers run first and add to behavior. Trace every new prop and state end to end: what it renders, which `data-*` attribute and CSS selector it drives, what a consumer `onClick`, `id` or `ref` does to it, and what happens in the matching `harmonium_ex` component. Work the checklists for any tagged sensitive area, unless a sensitive-area reviewer has them.
3. **Surface.** Lenses 5 (names), 6 (comments and docs), and 7 (tests), plus the JSDoc (`require-docs`), story, and changeset items of the component checklist. Read JSDoc and story copy as a React developer picking the component would. Judge whether the tests cover the acceptance criteria in the linked issue, including keyboard use, consumer props, and an axe case in `src/a11y.test.tsx` for each new component or state, without re-proving existing tests.
4. **Sensitive areas.** Only the tagged areas assigned to you: <areas>. Work each area's checklist from lintron's "Sensitive areas" section item by item, for every file and every user the risk map lists. Trace each path end to end: what a consumer upgrading sees, what a keyboard or screen reader user meets, what changes in light and dark mode, what the bundle pulls in, what a release run would publish, and whether `harmonium_ex` still matches. Besides findings, return one line per checklist item you confirmed holds, with the code that shows it, so the merge step can see what was covered.

## 4. Merge and verify

When every reviewer returns:

- Check coverage. Every tagged area's checklist was worked item by item. Check any item a reviewer skipped yourself.
- Drop duplicates, keeping the sharpest wording.
- Verify each Blocking and Should fix finding yourself against the PR head before reporting it. Drop any that the code doesn't support, and downgrade any that overstate the problem. Spot-check Nits.
- Hold every finding to lintron's "How to judge severity": a Should fix says what goes wrong if it's ignored, and at most five Nits survive.
- Where two reviewers disagree, settle it with lintron's "Where the lenses pull against each other" section.

## 5. Report

Report as lintron's "Output" section describes, as one merged review with no per-reviewer sections. Include the check results from triage. Name any tagged sensitive area whose checklist couldn't be fully verified, so a maintainer knows to look at it. Never post to GitHub from this skill.
