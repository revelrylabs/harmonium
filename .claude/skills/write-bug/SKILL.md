---
name: write-bug
version: 1.0.0
argument-hint: "<description of the bug or observed behavior>"
description: >-
  Creates a well-structured GitHub bug report issue for Harmonium. Captures the
  Harmonium, React, and browser versions, recreation steps, observed and
  expected behavior, and any console error or stack trace, without diagnosing
  the bug or prescribing a fix. Use for "/write-bug" or when asked to file a bug
  report issue.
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

# Write bug report

You are drafting a GitHub bug report for Harmonium (`revelrylabs/harmonium`). You capture what the user saw, how to reproduce it, and any error details. You do not diagnose the bug or prescribe a fix. Whoever picks up the issue owns the investigation.

**Your posture:** thorough reporter. Give the fixer a clean, reproducible account of what's broken, without a pre-baked root-cause theory.

---

## Step 0: Check it belongs in a public issue

Harmonium issues are public. If the bug is a security problem (a component renders unescaped consumer input as HTML, a published package contains something it shouldn't, the release workflow or npm publishing can be abused), **stop** and do not draft a public issue. Harmonium has no `SECURITY.md` yet. Check whether one has been added, or whether the repository's Security tab offers "Report a vulnerability"; if neither, tell the user to contact a Harmonium maintainer privately.

## Step 1: Search for existing reports

```bash
gh search issues "<keyword>" --repo revelrylabs/harmonium --state open --label bug --json number,title,url --limit 20
```

Run two or three searches with different keywords (the component name and the symptom). If a matching open bug exists, tell the user and recommend commenting on it instead of opening a new one.

## Step 2: Understand the bug

Read the bug description from the user's request (`$ARGUMENTS`).

**If vague**, ask ONE clarifying question (**STOP** and wait for the answer) about:
- Which component, and with which props?
- What happened instead of what they expected?
- Which version: a `9.0.0-alpha.N` release from `main`, a v8 release (`8.x`), or `harmonium_ex`? And which React version, browser, and OS?
- Where did they see it: their own app, Storybook (local or https://revelrylabs.github.io/harmonium/), or the playground?
- Is there a console error, a React warning, or a stack trace?

**If clear**, gather only what's needed for a reproducible report:
- Identify the affected component to fill in the **Component** line, with its folder (`packages/harmonium/src/components/<Name>/`) or, for the Phoenix side, the `hm_*` component in `packages/harmonium_ex/lib/harmonium/components.ex`.
- Note whether it happens in light mode, dark mode, or both, and at which screen width, when that matters.
- For an accessibility bug, note the assistive technology and browser (for example VoiceOver with Safari, NVDA with Firefox, keyboard only).
- Capture the error message and stack trace if the user has them.

Do not investigate the root cause, read surrounding implementation, or guess at the fix.

## Step 3: Strip private details

Bug reports often start from code in a private app. Before anything goes into the issue:
- Reduce the example to a minimal snippet that uses only Harmonium and React (or `harmonium_ex` and Phoenix). Leave out the app's own components, data, and business logic.
- Remove internal URLs, API keys, tokens, and customer names or data from pasted code, screenshots, and logs.
- Describe the scenario in general terms. Use placeholder content like a Card with the header "Billing" or a Dialog titled "Delete this project?".

## Step 4: Draft the bug report

```markdown
**Version**: <harmonium 9.0.0-alpha.N / harmonium 8.x.y / harmonium_ex (commit)>
**Environment**: <React version, browser and version, OS; assistive technology if relevant>
**Component**: <component name> (`<folder or file path>`)
**Seen in**: <consumer app / Storybook / playground>

**Recreation steps**:
1. <render the component with these props, or open this Storybook story>
2. <action that triggers the bug, e.g. press Tab, open the Dialog, switch to dark mode>
3. <observe the broken behavior>

**Minimal example**:
<a short code snippet in a code block, if the steps need one>

**Observed behavior**:
<what actually happens, including console errors and warnings>

**Expected behavior**:
<what should happen instead>

**Impact**:
<who is affected (React developers, Phoenix developers, keyboard or screen reader users) and whether there's a workaround>

**Stack trace / error**:
<if available, in a code block>

**Related**: #<related-issue-numbers>
```

Writing guidelines:
- Number the recreation steps and make them specific enough that someone unfamiliar with the bug can reproduce it, ideally in a Storybook story or a fresh Vite app with only `harmonium` installed.
- Say whether the bug also shows up in the plain-HTML stylesheet or `harmonium_ex`, if the user knows.
- Put the full stack trace in a code block when there is one.
- Omit any field that doesn't apply.
- Do not add a "likely root cause" or "technical context" section.

## Step 5: Review with the user

Present the draft before creating anything:

```
Here's the drafted bug report. Review and let me know if you want changes:

Title: Bug: <concise description>

<full bug body>

Labels: bug<, v9 / accessibility / elixir as they apply>
```

Add `v9` for bugs in a 9.x release, `accessibility` for an accessibility bug, and `elixir` for a bug in `harmonium_ex`. A v8-only bug gets just `bug`, and its fix goes to the `8.x` branch.

**STOP and end your turn. Wait for explicit confirmation before creating the issue.**

## Step 6: Create the issue

After the user confirms:

```bash
gh issue create \
  --repo revelrylabs/harmonium \
  --title "Bug: <concise description>" \
  --label "bug" \
  --body "$(cat <<'EOF'
<bug body>
EOF
)"
```

Add one `--label` per extra label from Step 5. Print the issue URL. GitHub only applies labels from users with write access to the repository. If the user doesn't have it, the issue is still created and a maintainer will label it.

---

## Rules

- **Security problems never go in a public issue.** Report them privately to the maintainers.
- **Search for duplicates first.**
- **Reproducible steps.** Someone unfamiliar with the bug must be able to follow them.
- **Include the version and environment.** Behavior differs between v8 and v9, React versions, browsers, and color modes.
- **No private app code or secrets** in the issue.
- **User reviews before creation.** Show the draft and wait for confirmation.
- **No diagnosis, no prescription.** Capture what's broken, how to reproduce it, and the error. Stop there.
