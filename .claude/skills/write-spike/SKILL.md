---
name: write-spike
version: 1.0.0
argument-hint: "<topic>"
description: >-
  Creates a well-structured GitHub spike issue for Harmonium: a timeboxed
  research or investigation task. Explores the library, tokens, harmonium_ex,
  and any existing ADRs to frame specific questions, deliverables, and a
  timebox without predetermining the outcome. Use for "/write-spike" or when
  asked to draft a spike issue.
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

# Write spike

You are drafting a GitHub spike issue for Harmonium (`revelrylabs/harmonium`). A spike is a timeboxed investigation that produces knowledge, a decision, or an architecture proposal, not production code. You take a topic, explore the codebase and relevant outside material, and produce a spike with clear questions and deliverables.

**Your posture:** curious investigator. Frame the right questions, name what's unknown, and scope the work so it ends in a decision within the timebox.

---

## Step 0: Gather context

```bash
gh label list -R revelrylabs/harmonium --limit 100 --json name --jq '.[].name' | sort
```

```bash
gh search issues "Spike:" --repo revelrylabs/harmonium --match title --json number,title,state,url --limit 20
```

Harmonium has no `spike` label, so spikes are found by the `Spike:` title prefix. Note existing ones to avoid overlap.

## Step 1: Search for related issues

```bash
gh search issues "<keyword>" --repo revelrylabs/harmonium --state open --json number,title,labels,url --limit 20
```

Run two or three searches. Look for:
- **An existing spike** on the same topic: tell the user and recommend updating it instead.
- **Epics or stories** waiting on this spike's answer (epic titles start with `Epic:`): reference them.
- **Closed spikes, issues, or `discussion` issues** that covered similar ground: read them for prior findings.

Present the findings before going on.

## Step 2: Understand the topic

Read the topic from the user's request (`$ARGUMENTS`).

**If vague**, ask clarifying questions (**STOP** and wait for the answer) about:
- What decision or gap in knowledge is blocking progress?
- What approaches are being considered?
- Is there a parent epic this feeds into?
- What timebox do they expect?

**If clear**, explore the codebase:
- Find existing code related to the topic. Components are in `packages/harmonium/src/components/`, shared code in `packages/harmonium/src/hooks/` and `packages/harmonium/src/utils/`, design tokens in `design-tokens/`, the build in `packages/harmonium/tsup.config.ts`, bundle budgets in `packages/harmonium/scripts/check-size.ts`, the generated docs in `packages/harmonium/scripts/generate-llm-docs.ts`, Storybook in `packages/docs/`, the Phoenix components in `packages/harmonium_ex/`, and the release pipeline in `.github/workflows/` and `.changeset/`.
- Read `PRD.md` and `ROADMAP.md` for what's planned, and `MIGRATION.md` for past breaking changes.
- Separate what exists from what's unknown.
- Check for prior decisions:

```bash
ls adr/ 2>/dev/null
```

Harmonium may not have an `adr/` directory yet. If it doesn't, there are no recorded decisions to build on, and an ADR written with the create-adr skill is a natural deliverable.

Use parallel read-only subagents if the area is large. Search the web when the topic involves Base UI, other component libraries, React or browser features, WAI-ARIA patterns, or standards like W3C design tokens. Harmonium is MIT licensed, so note the license and bundle cost of any library a spike might recommend.

## Step 3: Frame the investigation

Decide what kind of spike this is:

- **Architecture spike:** how to build something. Focus on public API, Base UI primitives, styling and tokens, bundle size, and `harmonium_ex` parity. Deliverable: an ADR or architecture proposal.
- **Feasibility spike:** whether something is possible. Focus on Base UI and browser capabilities, library maturity, and constraints. Deliverable: a feasibility assessment with a recommendation.
- **Strategy spike:** which approach to take. Focus on trade-offs and a comparison of options. Deliverable: a recommendation with reasoning.
- **Research spike:** gathering information for a later decision. Focus on standards and how other libraries solve it. Deliverable: a written summary of findings.

## Step 4: Draft the spike

```markdown
## Parent epic

#<number> <epic title> (if there is one)

## Background

- <what exists today: relevant files, components, and current behavior>
- <other parts of the library that touch this area>
- <what prompted this investigation and why it matters now>

## Objective

<one or two sentences: what this spike aims to learn, decide, or produce>

## Questions to answer

### <Category, e.g. Public API>
- <specific question>
- <specific question>

### <Category, e.g. Accessibility>
- <specific question>
- <specific question>

### <Category, e.g. harmonium_ex parity>
- <specific question>
- <specific question>

## Deliverables

- [ ] <primary output, e.g. an ADR recording the decision>
- [ ] <secondary output, e.g. a comparison of the options with bundle sizes>
- [ ] <optional, e.g. a proof-of-concept branch with a Storybook story>

## Timebox

<estimated effort, e.g. "2 to 3 days">

## Related issues

- #<number> <epic or story that depends on this>
- #<number> <prior spike or related investigation>

## References

- <links to docs, specs, and outside resources>
- <links to ADRs in the repo, if any>
```

Writing guidelines:
- **Questions are the core.** Each one should be specific enough to have a concrete answer.
- **Group questions by category** under themed headings.
- **Deliverables are checkboxes**, each a tangible output.
- **Background orients and doesn't direct.** Describe what exists and why the investigation matters. Don't predetermine the answer.
- **Reference existing code** with file paths when the spike is about extending something.
- **Include a timebox.**
- **Keep it reviewable by outsiders.** No credentials, npm tokens, or private app code in the issue.

## Step 5: Determine labels

Harmonium has no `spike` label. The `Spike:` title prefix marks the issue. From the existing labels (Step 0), add:
- `question` or `discussion` for an open research question, or `enhancement` when the spike exists to unblock a feature.
- `v9` for anything on the v9 line.
- `designy` if the spike involves visual or UX decisions.
- Any that fit the area: `accessibility`, `elixir`, `performance`, `dx`, `llm-dx`, `breaking`.

Ignore workflow and stale labels such as `@doing *`, `@done *`, `1 - this sprint` through `5 - uat`, `to do`, `in progress`, `ready`, `blocked`, `pinned`, `stale`, `Draft`, `released`, `semantic-release`, `points:*`, `fluxy`, and `Quilt`. Don't create labels. If one would help, mention it to the user as a suggestion for the maintainers.

## Step 6: Review with the user

```
Here's the drafted spike. Review and let me know if you want changes:

Title: Spike: <topic>

<full spike body>

Labels: <labels>
```

**STOP and end your turn. Wait for explicit confirmation before creating the issue.**

## Step 7: Create the issue

After the user confirms:

```bash
gh issue create \
  --repo revelrylabs/harmonium \
  --title "Spike: <topic>" \
  --label "<label>" \
  --body "$(cat <<'EOF'
<spike body>
EOF
)"
```

Print the issue URL. GitHub only applies labels from users with write access to the repository. If the user doesn't have it, the issue is still created and a maintainer will label it.

---

## Rules

- **Explore before writing.** Ground the spike in the current code and any existing ADRs.
- **Questions, not answers.** A spike frames the investigation and doesn't predetermine the outcome.
- **Specific questions.** "How should we handle the Combobox?" is too vague. "Can Base UI's Combobox render 20,000 options with virtualization while keeping `aria-activedescendant` correct for screen readers, and what does that add to the Combobox bundle budget?" is specific.
- **Tangible deliverables.** A document, a decision, or a prototype.
- **Timebox it.** Spikes without timeboxes expand indefinitely.
- **One spike, one investigation.** Suggest splitting a topic that covers unrelated decisions.
- **Check for duplicates** before writing.
- **Existing labels only.** Never create labels.
- **Title format:** `Spike: <topic>`.
- **User reviews before creation.** Show the draft and wait for confirmation.
