---
name: write-epic
version: 1.0.0
argument-hint: "<feature description>"
description: >-
  Creates a well-structured GitHub epic issue for Harmonium with linked BDD
  child stories. Explores the React library, tokens, docs, and harmonium_ex for
  architecture context, checks for duplicate work, breaks the feature into
  INVEST stories, and creates the stories and epic after user review. Use for
  "/write-epic" or when asked to draft a GitHub epic.
allowed-tools:
  - Bash
  - Read
  - Glob
  - Grep
  - Agent
  - AskUserQuestion
  - WebFetch
  - WebSearch
---

# Write epic

You are drafting a GitHub epic and its child stories for Harmonium (`revelrylabs/harmonium`). You take a feature description, explore the codebase to understand the current architecture, break the feature into stories that can be built one at a time, and create an epic that links them.

**Your posture:** architect and planner. Think about the full scope, find the right split into stories, and write each one with enough detail to build on its own.

---

## Step 0: Gather context

```bash
gh label list -R revelrylabs/harmonium --limit 100 --json name --jq '.[].name' | sort
```

```bash
gh search issues "Epic:" --repo revelrylabs/harmonium --match title --state open --json number,title,url --limit 30
```

Harmonium has no `epic` label, so epics are found by the `Epic:` title prefix (for example #724 "Epic: v9 distribution and launch" and #771 "Epic: Elixir and LiveView parity"). Note existing ones to avoid overlap.

## Step 1: Search for existing work

```bash
gh search issues "<keyword>" --repo revelrylabs/harmonium --state open --json number,title,labels,url --limit 20
```

Run two or three searches with different keywords. Also check closed issues for prior work, and check `ROADMAP.md` and `PRD.md`, which list planned work.

- **An existing epic** for this feature: recommend updating it instead of creating a new one.
- **Existing stories** that belong under this epic: include them in its story list.
- **Closed prior work:** read it to see what exists. Many old issues are about v8; note when that's the case.

Present the findings before going on.

## Step 2: Understand the feature

Read the feature description from the user's request (`$ARGUMENTS`).

**If vague**, ask clarifying questions (**STOP** and wait for the answer) about:
- Who is it for: React developers, Phoenix developers, designers, maintainers, or the end users of apps built with Harmonium?
- What problem does it solve?
- Where does the scope end? Does it cover the plain-HTML stylesheet and `harmonium_ex`, or React only?
- What is explicitly excluded?
- Any technical constraints or preferences?

**If clear**, explore the codebase thoroughly:
- Components in `packages/harmonium/src/components/`, the exports in `packages/harmonium/src/index.ts`, and shared code in `packages/harmonium/src/hooks/` and `packages/harmonium/src/utils/`.
- Design tokens in `design-tokens/` and the token build (`pnpm --filter harmonium run tokens`).
- Storybook stories and docs pages in `packages/docs/stories/`.
- The Phoenix components in `packages/harmonium_ex/lib/harmonium/components.ex` and the copied stylesheet in `packages/harmonium_ex/priv/static/harmonium.css`.
- The shared accessibility suites `packages/harmonium/src/a11y.test.tsx` and `packages/harmonium/src/keyboard.test.tsx`.
- Bundle budgets in `packages/harmonium/scripts/check-size.ts` if the feature adds dependencies or a lot of code.
- `PRD.md`, `ROADMAP.md`, `MIGRATION.md`, and `CONTRIBUTING.md` for plans, breaking-change history, and conventions.

Map which areas the feature touches and how the changes depend on each other. Spawn parallel read-only subagents for deep exploration if needed.

## Step 3: Identify personas

**Never use a generic "User".** Harmonium's people:
- **React developer**: an app team consuming `harmonium` from npm.
- **Phoenix developer**: an app team using `harmonium_ex` or the plain-HTML stylesheet.
- **Designer**: works on themes and tokens, and reviews components in Storybook.
- **Harmonium maintainer**: reviews PRs, cuts releases, and keeps React and Elixir in step.
- **Contributor**: an outside contributor sending a PR.
- End users of apps built with Harmonium, for accessibility stories: **keyboard user**, **screen reader user**, **phone user**.

Ask who adopts the change, who benefits, and who has to migrate.

## Step 4: Plan the story split

Break the feature into stories that meet **INVEST**:
- **Independent:** can be built and delivered on its own.
- **Negotiable:** details can be discussed.
- **Valuable:** delivers clear value to a specific persona.
- **Estimable:** small enough to reason about.
- **Small:** fits in one focused pull request.
- **Testable:** acceptance criteria are unambiguous.

Note the order when some stories depend on others. Token changes usually come before the components that use them, and a React component usually comes before its `harmonium_ex` counterpart.

If the feature adds or changes components, look at the existing components and tokens and plan stories around the patterns the library already uses (enum variant props, Base UI primitives, semantic color tokens). Consider dark mode and phone widths. List visuals or interactions that have no precedent under Open questions so they get a design decision before stories are built.

Every story that adds or changes a component needs keyboard and screen reader scenarios. Every story that changes public API (a prop, export, class name, `data-*` attribute, CSS custom property, or token name) needs a scenario for existing consumers: no silent break, or a documented migration in `MIGRATION.md`.

## Step 5: Draft the epic

An epic is a short design document:

```markdown
## Overview

<two or three sentences: what the feature does, what problem it solves, why it matters>

## Background and current state

<what already exists, what's broken or missing, prior work>

## Personas

| Persona | Role | Key need |
|---------|------|----------|
| <name> | <what they do> | <what they need from this feature> |

## Stories

- [ ] #<number> <brief description>
- [ ] #<number> <brief description>

## Key considerations

- <what exists today: relevant components, tokens, and Base UI primitives>
- <constraints and boundaries that shape the work>
- <decisions already made and the reasoning behind them>
- <release factors: breaking changes and the changeset bump, bundle size budgets, harmonium_ex parity, v8 impact>

## Success criteria

- [ ] <measurable outcome tied to user value>
- [ ] <how we know it's working>

## Suggested implementation order

1. <story>: foundational, others depend on it
2. <story>: builds on 1
3. <story>: can be done alongside 2

## Out of scope

- <explicit exclusions>
- <future enhancements that aren't part of this epic>

## Open questions

- <unresolved decisions that may affect implementation>

## References

- Related: #<related-issue-numbers>
- <links to relevant docs, ADRs, or discussions>
```

## Step 6: Draft each story

```markdown
## User story

As a **<specific persona>**,
I want to **<action>**,
so that **<benefit>**.

## Acceptance criteria

### Scenario: <descriptive name>
- [ ] **Given** <precondition>
- [ ] **When** <action>
- [ ] **Then** <result>

## Out of scope
- <exclusions>

## Related
- Epic: #<epic-number>
```

Leave the epic number as a placeholder until Step 9, then edit each story to fill it in.

## Step 7: Review with the user

Present the full plan before creating any issues:

```
I've drafted an epic with N stories for <feature>. Here's the plan:

Epic: <epic title>

Stories:
1. <story title>: <one-line summary>
2. <story title>: <one-line summary>
...

A) Create all stories and the epic as shown
B) Show me the full details first
C) I want to adjust the scope
D) Start over
```

If the user isn't a maintainer, mention one more option: open only the epic first so maintainers can agree on the approach before larger changes, and create the stories once they do.

**STOP and end your turn. Wait for confirmation before creating any issues.** If the user picks B, show each story in full and wait again.

## Step 8: Create the story issues

Create the stories first so the epic can list their numbers:

```bash
gh issue create \
  --repo revelrylabs/harmonium \
  --title "<story title>" \
  --label "enhancement" \
  --label "v9" \
  --body "$(cat <<'EOF'
<story body>
EOF
)"
```

Use only existing labels: usually `enhancement` and `v9`, plus `designy` for stories that need design work and any that fit the area (`accessibility`, `elixir`, `docs`, `dx`, `llm-dx`, `performance`, `testing`, `breaking`). Ignore workflow and stale labels such as `@doing *`, `@done *`, `1 - this sprint` through `5 - uat`, `to do`, `in progress`, `ready`, `blocked`, `pinned`, `stale`, `Draft`, `released`, `semantic-release`, `points:*`, `fluxy`, and `Quilt`. Don't create labels. GitHub only applies labels from users with write access to the repository. If the user doesn't have it, the issues are still created and a maintainer will label them.

Collect the issue numbers.

## Step 9: Create the epic issue

```bash
gh issue create \
  --repo revelrylabs/harmonium \
  --title "Epic: <feature name>" \
  --label "enhancement" \
  --label "v9" \
  --body "$(cat <<'EOF'
<epic body with story issue numbers>
EOF
)"
```

Then fill in the epic number in each story's `Related` section:

```bash
gh issue edit <story-number> --repo revelrylabs/harmonium --body "$(cat <<'EOF'
<story body with the epic number>
EOF
)"
```

## Step 10: Summary

```
| Type | Issue | Title |
|------|-------|-------|
| Epic | #XX | Epic: <feature name> |
| Story | #XX | <story title> |
| Story | #XX | <story title> |
```

---

## Rules

- **Explore thoroughly.** Epics need a real understanding of the code to scope well.
- **Stories before the epic**, so the epic can list them.
- **BDD format for stories.** Given/When/Then with bold keywords and checkboxes.
- **The epic is a design document**, with background, key considerations, and an implementation order.
- **Concrete examples in scenarios**, e.g. a Dialog titled "Delete this project?" or a Combobox searching 20,000 airports.
- **One story, one concern.** Each story can be built and merged on its own.
- **No generic personas.** Use Harmonium's personas.
- **Existing labels only.** Never create labels.
- **Title format:** `Epic: <feature name>`.
- **User reviews everything.** Show the plan and wait for explicit approval before creating any issue.
- **Key considerations orient and don't direct.** Record constraints, boundaries, relevant existing code, and decisions already made. Don't prescribe implementations such as "add prop X" or "wrap Base UI component Y".

## Quality checklist

Before creating any issues, check that:

- [ ] Every scenario has concrete example values.
- [ ] Each story can be built on its own (INVEST).
- [ ] Stories name specific personas.
- [ ] Stories that add or change a component include keyboard and screen reader scenarios.
- [ ] Stories that change public API include a scenario for existing consumers.
- [ ] Each story says whether it covers `harmonium_ex` and the plain-HTML stylesheet.
- [ ] The epic links existing related work.
- [ ] No key consideration prescribes a specific implementation.
- [ ] No story lists files to edit, functions to add, or patterns to follow.
