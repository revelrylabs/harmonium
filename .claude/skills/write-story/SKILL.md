---
name: write-story
version: 2.0.0
argument-hint: "<feature description>"
description: >-
  Creates a well-structured GitHub story issue for Harmonium with BDD acceptance
  criteria, without prescribing implementation. Explores the React library, the
  Storybook docs, and harmonium_ex to check for duplicates, judge whether design
  work is needed, and pick existing labels, then confirms with the user before
  filing. Use for "/write-story" or when asked to draft a story issue.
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

# Write story

You are drafting a GitHub story issue for Harmonium (`revelrylabs/harmonium`). You take a description of desired functionality, explore the codebase to understand the current state, decide whether design work is needed, and produce a story with BDD acceptance criteria.

**Your posture:** precise specifier. The story should be clear to any contributor or maintainer without further explanation. It describes *what* needs to be true, not *how* to build it. Whoever picks it up owns the technical approach.

A story is often the first step of a contribution, so write it so a maintainer can agree on the scope from the issue alone.

---

## Step 0: Gather context

```bash
gh label list -R revelrylabs/harmonium --limit 100 --json name --jq '.[].name' | sort
```

```bash
gh issue list -R revelrylabs/harmonium --limit 20 --state open --json number,title,labels --jq '.[] | {number, title, labels: [.labels[].name]}'
```

Keep the label list for Step 6.

## Step 1: Search for related issues

```bash
gh search issues "<keyword>" --repo revelrylabs/harmonium --state open --json number,title,labels,url --limit 20
```

Run two or three searches with different keywords (the component name, the prop or behavior, and the problem in plain words). Also check closed issues for prior work. Many old issues are about v8; note when a match only applies to v8.

- **Exact duplicate:** tell the user and recommend commenting on the existing issue instead.
- **Partial overlap:** list it under `## Related`.
- **Existing epic** (titles start with `Epic:`, such as #724 "Epic: v9 distribution and launch" or #771 "Epic: Elixir and LiveView parity"): propose adding this story to it.
- **Closed prior work:** read it to see what exists and what's still missing.

Present the findings before going on.

## Step 2: Understand the feature

Read the feature request from the user's request (`$ARGUMENTS`).

**If vague**, ask ONE clarifying question (**STOP** and wait for the answer) about:
- Who is this for: a React developer, a Phoenix developer, a designer, a maintainer, or the end users of apps built with Harmonium?
- What problem does it solve?
- Any constraints or must-haves (React only, or the plain-HTML stylesheet and `harmonium_ex` too)?
- What is out of scope?

**If clear**, explore the codebase enough to:
- Catch overlap with existing components, props, or tokens.
- Judge whether the story needs design work (Step 4).
- Pick the right personas (Step 3) and labels (Step 6).

The main places to look are the components in `packages/harmonium/src/components/` (and their exports in `packages/harmonium/src/index.ts`), the Storybook stories in `packages/docs/stories/`, the design tokens in `design-tokens/`, the Phoenix components in `packages/harmonium_ex/lib/harmonium/components.ex`, and `PRD.md` and `ROADMAP.md` for what is planned. `packages/harmonium/components.json` lists every component and its props. Use parallel read-only subagents if the area is large.

Do not use this exploration to prescribe an implementation in the story.

## Step 3: Identify personas

Use the real people who use Harmonium. **Never use a generic "User".**

- **React developer**: an app team consuming `harmonium` from npm.
- **Phoenix developer**: an app team using `harmonium_ex` or the plain-HTML stylesheet.
- **Designer**: works on themes and tokens, and reviews components in Storybook.
- **Harmonium maintainer**: reviews PRs, cuts releases, and keeps React and Elixir in step.
- **Contributor**: an outside contributor sending a PR.
- End users of apps built with Harmonium, when the story is about accessibility: **keyboard user**, **screen reader user**, **phone user**.

Confirm the persona against the request. A new prop is usually for a React developer; a story about how a component announces itself is for a screen reader user.

## Step 4: Assess design needs

Harmonium's components are styled with CSS Modules themed by `--harmonium-*` custom properties from the design tokens, support light and dark mode, and are reviewed in Storybook (https://revelrylabs.github.io/harmonium/). The same styles ship as the plain-HTML stylesheet that `harmonium_ex` uses.

**Needs design if:**
- It adds a component, or a variant or size with no precedent in the library.
- It adds or renames design tokens, or changes how theming works.
- It introduces a new interaction pattern.
- It changes how a component looks in dark mode, on a phone, or with forced colors.

**Doesn't need design if:**
- It follows an existing component or variant pattern.
- It's behavior-only (types, event handling, a bug in props merging, tooling).
- It's a docs or copy change.

When design is needed, add a Design considerations section and suggest the `designy` label:

```markdown
## Design considerations
- **New or existing pattern:** <whether an existing component or variant already does something similar>
- **Existing components and tokens to reuse:** <e.g. the Card header, the `surface-*` and `text-*` tokens>
- **Open UX questions:** <questions that need an answer before building>
- **Accessibility:** <keyboard use, focus, labels, contrast, reduced motion>
- **Themes and screens:** <dark mode, phone widths, consumer token overrides>
```

When design isn't needed, leave the section out.

## Step 5: Draft the story

```markdown
## User story

As a **<specific persona>**,
I want to **<action or capability>**,
so that **<outcome>**.

## Acceptance criteria

### Scenario: <happy path name>
- [ ] **Given** <initial context, specific component and props>
- [ ] **And** <additional preconditions>
- [ ] **When** <user action, one clear trigger>
- [ ] **Then** <expected observable outcome>
- [ ] **And** <additional verifiable results>

### Scenario: <keyboard or screen reader use>
- [ ] **Given** <the component rendered with specific props>
- [ ] **When** <a keyboard user tabs to it and presses a key, or a screen reader user reaches it>
- [ ] **Then** <what happens or what is announced>

### Scenario: <existing consumers>
- [ ] **Given** <an app already using the component the old way>
- [ ] **When** <it upgrades to the release with this change>
- [ ] **Then** <it keeps working, or the change is documented in MIGRATION.md>

### Scenario: <error or edge case name>
- [ ] **Given** <context that leads to the edge case>
- [ ] **When** <action that triggers it>
- [ ] **Then** <the developer or end user sees clear feedback>
- [ ] **And** <the component remains in a valid state>

## Design considerations
<only if design is needed, see Step 4>

## Out of scope
- <explicit exclusions>
- <future enhancements that aren't part of this story>

## Related
- #<related-issue-numbers>
```

Writing guidelines:
- Each scenario is a checkbox group under a `### Scenario:` heading, with **Given**, **When**, **Then**, and **And** in bold.
- Use concrete values: a Button with `variant="primary"`, a Dialog titled "Delete this project?", a Combobox searching 20,000 airports, a Card with the header "Billing", the token `--harmonium-color-brand-primary: #E91E63`.
- Happy path first, then edge cases and errors. Each scenario should be testable on its own.
- If the story adds or changes a component, include keyboard and screen reader scenarios.
- If the story changes public API (a prop, export, class name, `data-*` attribute, CSS custom property, or token name), include a scenario for existing consumers: no silent break, or a documented migration.
- If the story should also apply to the plain-HTML stylesheet and `harmonium_ex`, say so in a scenario. If it shouldn't, say so under Out of scope.
- Make the title action-oriented, not "As a...".
- Don't list files to edit, functions to add, or patterns to follow.
- Drop the template scenarios that don't apply, and leave out `## Related` if there's nothing to link.

## Step 6: Determine labels

Use only labels that exist (from Step 0). For a story, that's usually:
- `enhancement` for new or changed behavior.
- `v9` for anything on the v9 line (`main`).
- `designy` if Step 4 found design work.
- Any that fit the area: `accessibility`, `elixir`, `docs`, `dx`, `llm-dx`, `performance`, `testing`, `breaking` (the story changes public API).
- `good first issue` or `help wanted` if the user wants to invite outside contributors and the story is small and well-defined.

Ignore workflow and stale labels such as `@doing *`, `@done *`, `1 - this sprint` through `5 - uat`, `to do`, `in progress`, `ready`, `blocked`, `pinned`, `stale`, `Draft`, `released`, `semantic-release`, `points:*`, `fluxy`, and `Quilt`. If a label that would help doesn't exist, mention it to the user as a suggestion for the maintainers. Don't create labels.

## Step 7: Review with the user

```
Here's the drafted story. Review and let me know if you want changes:

Title: <story title>

<full story body>

Labels: <labels>
Design needed: yes/no
```

**STOP and end your turn. Wait for explicit confirmation before creating the issue.**

## Step 8: Create the issue

After the user confirms:

```bash
gh issue create \
  --repo revelrylabs/harmonium \
  --title "<story title>" \
  --label "<label1>" \
  --label "<label2>" \
  --body "$(cat <<'EOF'
<story body>
EOF
)"
```

Print the issue URL. GitHub only applies labels from users with write access to the repository. If the user doesn't have it, the issue is still created and a maintainer will label it.

---

## Rules

- **Explore only to scope the story.** Use the code to catch duplicates, pick personas and labels, and judge design needs, not to write an implementation plan.
- **BDD format.** Given/When/Then scenarios with bold keywords and checkboxes.
- **Concrete examples.** Specific components, props, and values, not abstract placeholders.
- **One story, one concern.** Suggest splitting a story that covers several features.
- **Cover accessibility and consumers.** A story that adds or changes a component has keyboard and screen reader scenarios; a story that changes public API has a scenario for existing consumers.
- **Check for duplicates** before writing.
- **No generic personas.** Use Harmonium's personas.
- **Existing labels only.** Never create labels.
- **User reviews before creation.** Show the draft and wait for confirmation.
- **No implementation prescription.** The story says what the user can do and how we know it works.
