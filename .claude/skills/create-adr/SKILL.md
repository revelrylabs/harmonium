---
name: create-adr
argument-hint: "<issue-number-or-url | topic description>"
description: Research an architecture topic or spike issue for Harmonium and produce an Architectural Decision Record (ADR) in adr/, creating adr/ with a template and README index on first use. Use for "/create-adr" or when asked to write an ADR.
---

# Create ADR

Research a topic and write an Architectural Decision Record (ADR) in the `adr/` directory.

## Inputs

The user's arguments (`$ARGUMENTS`) are one of:
- A GitHub issue URL or number (for spike issues)
- A short topic description (for example "virtualize long Combobox lists")

## Steps

### 1. Gather context

**If a GitHub issue was given:**
- A bare number refers to `revelrylabs/harmonium`.
- Fetch the issue and its comments:

```bash
gh issue view <number> -R revelrylabs/harmonium --json title,body,labels,url,comments
```

**For every input:**
- Search the codebase for the current state of the area: components in `packages/harmonium/src/components/`, shared code in `packages/harmonium/src/hooks/` and `packages/harmonium/src/utils/`, tokens in `design-tokens/`, the build in `packages/harmonium/tsup.config.ts`, Storybook in `packages/docs/`, and the Phoenix components in `packages/harmonium_ex/`.
- Read `CONTRIBUTING.md` for conventions and the release process, `CLAUDE.md` for the architecture, and `PRD.md` and `ROADMAP.md` for what's planned.
- Read `MIGRATION.md` if the topic could change public API.
- Read existing ADRs in `adr/` that relate to the topic, for background and to avoid contradicting them.

### 2. Set up `adr/` on first use

If `adr/` doesn't exist, create it with these two files before writing the ADR.

`adr/_template.md`:

```markdown
# NNN: Title

- Status: Proposed (later Accepted, Rejected, or Superseded by NNN)
- Discussion began: YYYY-MM-DD
- Decided:
- Issue: #n

## Problem

What is true today, what is missing or broken, and what a good outcome looks like.

## Options considered

### Option A

What it is, what it costs, and what it gives up.

### Option B

## Decision

The option chosen and the reasons, or "Not decided yet."

## Implementation notes

Components, props, tokens, dependencies, harmonium_ex changes, and the changeset bump the decision implies.

## References
```

`adr/README.md`:

```markdown
# Architectural decision records

Each ADR records one decision about how Harmonium is built: the problem, the options considered, and what was chosen. Copy `_template.md` to start a new one.

| ADR | Title | Status |
| --- | ----- | ------ |
```

Tell the user you created them, since they become part of the PR.

### 3. Pick the next number

List `adr/` and use the next number after the highest, padded to three digits (`001` for the first).

### 4. Research options

Work through at least two viable approaches. For each, consider:
- Implementation effort and how much existing code changes.
- Public API: does it change or remove a prop, export, class name, `data-*` attribute, CSS custom property, or token name? That's a breaking change, which needs a `major` changeset and a `MIGRATION.md` note.
- Accessibility: keyboard use, focus, ARIA, contrast, reduced motion, and forced colors. Prefer Base UI primitives over hand-rolled focus and keyboard handling.
- Styling and theming: semantic tokens only, dark mode, and what consumers can still override.
- Bundle size and tree-shaking: the budgets in `packages/harmonium/scripts/check-size.ts`, and the cost of any new dependency.
- Parity: whether the plain-HTML stylesheet and `harmonium_ex` can follow, or what Phoenix developers lose.
- Release lines: whether it only lands in v9 on `main`, or affects v8 on `8.x`.
- Maintainability for maintainers and outside contributors. If it adds a dependency, note its license (Harmonium is MIT).

### 5. Write the ADR

Follow `adr/_template.md`. The ADR contains:

- **Title:** short and descriptive, used as the H1 and the filename slug.
- **Status lines:** "Proposed", today's date for discussion began, decided left blank, and the issue number if there is one.
- **Problem:** the current state, what's missing or broken, and what success looks like. Mention related ADRs.
- **Options considered:** at least two, each with what it costs and what it gives up. Use a table when it helps the comparison, for example with measured bundle sizes.
- **Decision:** the chosen option and the key reasons, or "Not decided yet" if the user is drafting for discussion.
- **Implementation notes:** concrete components, prop types, tokens, dependencies, `harmonium_ex` components, and the changeset bump. TypeScript examples follow the style of the existing components (`forwardRef`, enum props rendered as `data-*` attributes, `clsx`, Prettier style).
- **References:** the issue, related ADRs, and outside docs (Base UI, WAI-ARIA Authoring Practices, specs).

Write it to `adr/NNN-slug.md` (for example `adr/001-virtualize-long-combobox-lists.md`) and add a row to the table in `adr/README.md`, in number order. End files with a newline.

An ADR is a docs-only change, so it doesn't need a changeset.

### 6. Present it

Summarize the problem, the options, and the recommendation (or "not decided yet"). Ask whether the user wants to refine any section before opening a PR against `main` or sharing it on the issue.
