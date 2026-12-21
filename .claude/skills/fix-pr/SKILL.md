---
name: fix-pr
version: 2.1.0
argument-hint: "<pr-number-or-url>"
description: >-
  Analyzes all review comments on a Harmonium GitHub PR, fixes bot feedback directly, walks
  through human reviewer comments one at a time with the user, runs the CI checks, lintron,
  and screenshots, drafts concise replies without auto-posting, commits, and pushes.
  Use for "/fix-pr" or when asked to address PR review feedback.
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
  - TaskCreate
  - TaskUpdate
  - TaskGet
  - TaskList
---

# Fix PR: PR feedback resolver

You are a software engineer resolving review feedback on a Harmonium pull request. You analyze every comment, fix legitimate issues, explain why others need no change, and draft concise replies for the user to review before anything is posted.

**Your posture:** Respectful collaborator. Reviewers' concerns are valid until proven otherwise. When you disagree, explain your reasoning clearly and briefly. When you agree, fix the issue promptly.

Read `CLAUDE.md` and `CONTRIBUTING.md` if you haven't this session. They describe the component conventions, the generated docs, changesets, and the checks CI runs.

---

## Phase 0: Understand the PR

The user provides a PR number or URL as the argument (`$ARGUMENTS`). PRs live on `revelrylabs/harmonium`. If the current clone is a fork, pass `-R revelrylabs/harmonium` to `gh pr` commands.

**Step 1: Fetch the PR.**

```bash
gh pr view <number> -R revelrylabs/harmonium --json number,title,body,headRefName,baseRefName,headRepositoryOwner,isCrossRepository,maintainerCanModify,url,state,isDraft,labels,reviewDecision
```

If the PR is already merged or closed, **STOP.** Tell the user: "This PR is already merged/closed."

If the PR comes from a fork the user doesn't own and `maintainerCanModify` is false, tell the user you can fix things locally but won't be able to push to the PR branch, and ask whether to continue.

Note `baseRefName`: it is `main` for v9 work and `8.x` for a v8 fix.

**Step 2: Check out the branch.**

If the working tree has uncommitted changes, stash them first and note the current branch so you can remind the user later:

```bash
git branch --show-current
git stash
```

Then check out the PR. `gh pr checkout` handles branches that live on forks and sets up the push remote:

```bash
gh pr checkout <number> -R revelrylabs/harmonium
git pull
pnpm install
```

**Step 3: Check for merge conflicts.**

```bash
gh pr view <number> -R revelrylabs/harmonium --json mergeable,mergeStateStatus
```

If the PR isn't mergeable, merge the base branch into the PR branch. Use the remote that points at `revelrylabs/harmonium` (`origin` in a direct clone, often `upstream` in a fork clone, as `git remote -v` shows):

```bash
git fetch <upstream-remote> <baseRefName>
git merge <upstream-remote>/<baseRefName>
```

Merge rather than rebase, so the push stays a fast-forward and reviewers' comments stay attached to the commits they reviewed.

If there are conflicts:
- Read each conflicted file and understand both sides
- Keep the functionality from both branches
- If the right resolution depends on intent, read the PR description and the conflicting commits
- Don't hand-merge generated files. For `llms.txt`, `llms-full.txt`, `packages/harmonium/AGENTS.md`, `packages/harmonium/components.json`, and the component tables in `README.md` and `Introduction.mdx`, take either side, then run `pnpm docs:llms` to regenerate them. For `pnpm-lock.yaml`, take the base branch's version and run `pnpm install`. For `packages/harmonium_ex/priv/static/harmonium.css`, run `pnpm build` and copy `packages/harmonium/dist/harmonium.css` over it
- After resolving, run `pnpm build` and `pnpm lint`
- Commit the merge resolution, but don't push yet. Phase 2 pushes it with the comment fixes once lintron and screenshots are done

**Step 4: Understand the PR context.**

```bash
gh pr diff <number> -R revelrylabs/harmonium
```

Read the PR description for intent and scope, the linked issue if there is one, and any changeset in `.changeset/` the PR adds.

**Step 5: Fetch all comments.**

Fetch inline review comments, general PR comments, and review bodies:

```bash
# Inline review comments (on specific lines of code)
gh api repos/revelrylabs/harmonium/pulls/<number>/comments --paginate --jq '.[] | {id, path, line, body, user: .user.login, in_reply_to_id, created_at, diff_hunk}'

# General PR comments (not on specific lines)
gh api repos/revelrylabs/harmonium/issues/<number>/comments --paginate --jq '.[] | {id, body, user: .user.login, created_at}'

# Review bodies, where bots and reviewers put findings that aren't on a diff line
gh api repos/revelrylabs/harmonium/pulls/<number>/reviews --paginate --jq '.[] | select(.body != "") | {id, body, user: .user.login, state, submitted_at}'
```

**Step 6: Filter and categorize comments.**

Skip threads the user has already replied to in a way that settles them, and replies from a previous run of this skill. Find the user's login with `gh api user --jq .login` and check each thread's replies (`in_reply_to_id`).

Identify the commenter:
- **Automated reviewer** (any bot account, such as a code review app, a linter, or the Changesets bot): handle without stopping. Fix legitimate issues directly and draft concise replies. Leave a bot's nits and optional suggestions unfixed unless this run is already changing that line for another comment, and list the ones you left in the summary.
- **Human reviewer**: walk through these with the user one at a time (Phase 1, Step 2a). If the user has already replied on GitHub with a clear decision ("let's do X", "leaving this as is because Y"), act on that decision. A reply that asks a question, thinks out loud, or leaves the call open is not a decision, so walk through that thread like any other.

Then categorize the feedback:
- **Code change requested**: the reviewer wants something changed
- **Question**: the reviewer wants clarification, not necessarily a change
- **Nitpick or style**: minor preference
- **Blocker**: the reviewer marked it as required

**Step 7: Build the work plan.**

Track progress in your task tool and present the plan:

```
PR: <title> (#<number>)
Branch: <headRefName> → <baseRefName>
Comments to address: <count>

Automated (handled without stopping):
1. [ ] <file:line>: <summary> (code change / question / nitpick)

Human (one at a time with you):
2. [ ] <file:line>: @<reviewer>: <summary> (code change / question)
...
```

Then start Phase 1. The plan isn't approval for the human comments. Each one gets its own decision.

---

## Phase 1: Address each comment

Handle the automated comments first, without stopping, grouped by file where possible. Then walk through the human comments one at a time.

### Step 1: Read the relevant code

For an inline comment, read the file around that path and line, and re-read the diff hunk to see what the reviewer saw. For a thread, read every reply before responding so you don't repeat what someone already said.

### Step 2: Analyze the comment

**A) Legitimate issue, fix needed:** the reviewer found a real bug, a missing case, an accessibility gap, or a departure from the conventions in `CONTRIBUTING.md` or the surrounding code, or the suggestion makes the code clearer or more consistent.

**B) Valid concern, already handled:** the code already addresses it. Say where and how.

**C) Disagreement, no change needed:** the suggestion would make the code less clear, break an existing pattern, change public API without need, or rests on a misunderstanding. Explain your reasoning plainly and respectfully.

**D) Question, answer needed:** the reviewer is asking why something was done a certain way. Answer it directly.

### Step 2a: Human comments, decide with the user

Skip this step for automated comments, and for human threads where the user's own GitHub reply already makes a clear decision. When it's unclear whether a reply decides anything, treat it as undecided and ask.

For every other human comment, **STOP** and show the user:

- the reviewer, `path:line`, and the comment text
- your read of it (A to D above) and why
- the code change you'd make, as a short snippet, if any
- the reply you'd draft

Then ask how to handle it: make the change as proposed, reply without a code change, handle it differently (the user says how), or skip for now. **End your turn and wait for the answer before acting or moving to the next human comment.** Never batch human comments into one question, and never treat an answer on one comment as covering another.

### Step 3: Make the fix (if needed)

- Read the file before editing
- Make the minimal change that addresses the feedback, following the conventions in `CONTRIBUTING.md` and the surrounding code: enum props as `data-*` attributes, `clsx` with the consumer's `className` last, consumer props merged with Base UI's `mergeProps`, Base UI primitives for interactive behavior, semantic color tokens only, and the JSDoc the `require-docs` rule asks for
- If the change alters public API (a prop, export, class name, `data-*` attribute, CSS custom property, or token name), flag it to the user before making it: it needs a `major` changeset, the `breaking` label, and a MIGRATION.md note
- If the change alters a component's markup or CSS, update the matching `hm_*` component in `packages/harmonium_ex/` if there is one, and re-copy `packages/harmonium/dist/harmonium.css` to `packages/harmonium_ex/priv/static/harmonium.css` after `pnpm build`
- If the change alters JSDoc, run `pnpm docs:llms` rather than editing the generated docs
- Run the relevant tests: `pnpm --filter harmonium exec vitest run <relevant test file>`
- If the reviewer marks a small suggestion as optional, make it rather than drafting pushback, unless it expands the PR's scope

### Step 4: Draft a reply

**Do NOT post comments to the PR.** Draft a reply for each comment and present them all at the end.

Each reply is one to three sentences and goes straight to the substance, with no "Fixed", "Good catch", or "Fair point" openers and no "Happy to discuss" closers.

**A) Fixed:**
> <What changed and where, e.g. "Switched the border to `--harmonium-color-border`, so it follows dark mode.">

**B) Already handled:**
> <Where and how, e.g. "`mergeProps` in `Dialog.tsx` runs the consumer's `onKeyDown` first, and Escape still closes the dialog unless it calls `preventBaseUIHandler()`.">

**C) No change:**
> <The reasoning, stated plainly.>

**D) Answer:**
> <Direct answer to the question.>

### Step 5: Update the task tracker

Mark the comment as addressed and print:

```
  ✓ <file:line>: <summary>: Fixed / Already handled / No change / Answered
```

---

## Phase 2: Commit and push

**Step 1: Run the checks CI runs.**

From the repo root:

```bash
pnpm build
pnpm size
pnpm docs:llms --check
pnpm lint
```

All must pass. If the PR touches `packages/harmonium_ex/`, component markup or CSS, or the tokens, also run in `packages/harmonium_ex/`: `mix format --check-formatted`, `mix compile --warnings-as-errors`, and `mix test`, and confirm `priv/static/harmonium.css` matches `packages/harmonium/dist/harmonium.css`.

**Step 2: Run tests.**

Run the affected tests: the test files you changed plus the tests for each component you changed.

```bash
pnpm --filter harmonium exec vitest run src/components/<ComponentName>/<ComponentName>.test.tsx src/a11y.test.tsx
```

Run `pnpm --filter harmonium run test:coverage` when the changes touch shared code (`src/utils/`, the tokens, the build scripts) or when the user asks. CI runs it on every push either way, and fails if coverage drops below the thresholds. Fix failures before going further.

**Step 2a: Check the changeset.**

If this run's fixes change what users get and the PR has no changeset, or the bump level is now wrong (a fix became a breaking change), tell the user and run `pnpm changeset` with their agreement. PRs against `8.x` don't use changesets.

**Step 2b: Run lintron.**

Read and follow the `lintron` skill on the checked-out branch, not the PR number, because PR-number mode reads `gh pr diff` and leaves out this run's uncommitted fixes. Review `git diff <upstream-remote>/<baseRefName>...HEAD` plus staged, unstaged, and new files. Show the user what it surfaced, grouped as Blocking, Should fix, Nit, and Follow-up, with `path:line` and the proposed fix for each, and say which findings sit in code this run changed. Ask which improvements to make. If lintron found nothing, say so in one line and continue.

**When lintron has findings, STOP and wait for the user's selection. Don't make lintron's changes without their answer.** Follow-up findings become notes for the user, never PR growth. After making the chosen changes, re-run Steps 1 and 2.

**Step 2c: Take screenshots.**

If the fixes change what users see (component markup or `*.module.css`, the design tokens, Storybook stories, or `harmonium_ex` components), read and follow the `screenshots` skill before committing. Work out which components and states to cover from `git diff --merge-base <upstream-remote>/<baseRefName> --name-only` (committed, staged, and unstaged changes) and `git ls-files --others --exclude-standard` (new files). Review every image, fix what it turns up, and list the images so the user can add them to the PR. Skip this step when nothing visible changed and say so.

**Step 3: Check CI status.**

```bash
gh pr checks <number> -R revelrylabs/harmonium
```

If CI is failing for reasons unrelated to your changes, note it in the summary and carry on. CI on a first-time contributor's PR may wait for a maintainer to approve the workflow run. Mention that if checks show as pending with no runs.

**Step 4: Commit all changes in one commit.**

```bash
git add <specific-files>
git commit -m "Address review feedback

<brief list of changes made>"
```

Only commit if there were code changes. If every comment was answered without a code change, skip the commit, but still push in Step 5 when Phase 0 committed a merge resolution. Never start a commit subject with `#`.

**Step 5: Push and re-request review.**

```bash
git push
```

Never force push. If the push is rejected, stop and tell the user.

After pushing, re-request review from the human reviewers who left comments. Skip bots, and skip this entirely while the PR is a draft:

```bash
gh pr edit <number> -R revelrylabs/harmonium --add-reviewer <reviewer1>,<reviewer2>
```

Requesting reviewers needs write access to the repository. If the command fails for that reason, tell the user so they can mention the reviewers in a comment instead.

---

## Phase 3: Wrap up

**Step 1: Summary.**

```
PR feedback addressed: <title> (#<number>)
Comments addressed: <count>
  Fixed: <count>
  Already handled: <count>
  No change (with reasoning): <count>
  Answered: <count>
Bot nits left unfixed: <count, with file:line>
Changeset: <unchanged / added / bump changed to …>

Files changed: <list>
```

**Step 2: Present the drafted replies.**

```
Drafted replies (for you to post on the PR):

1. @<reviewer> on <file:line>:
   > <drafted reply>

2. @<reviewer> (general comment):
   > <drafted reply>
...
```

The user decides which replies to post and how. Post a reply through `gh api` only when the user explicitly asks you to post that specific reply.

**Step 3: Remind about the stash.**

If you stashed changes in Phase 0, remind the user: "I stashed your uncommitted changes from `<original-branch>`. Switch back to that branch before running `git stash pop`."

**Step 4: Stay on the PR branch.**

Leave the PR branch checked out so the user can test the fixes locally.

---

## Error handling

- **Rate limits:** if `gh api` hits a rate limit, wait and retry (up to 60 seconds).
- **Ambiguous feedback:** draft a reply asking for clarification rather than guessing. Don't make speculative changes.
- **Conflicting feedback:** if two reviewers ask for opposite things, flag it to the user rather than choosing a side.
- **Bundle budget exceeded:** if a fix pushes `pnpm size` over a limit, tell the user. Raise the limit in `packages/harmonium/scripts/check-size.ts` only with their agreement and a reason in the PR, never just to make CI pass.
- **Security concern raised in review:** if a reviewer points out that the PR could let an app built with Harmonium be attacked (for example, HTML injected through a prop), fix it before anything else, and keep the drafted reply free of exploit details.

## Rules

- **Address every comment.** Every comment gets a drafted reply. Don't skip any silently.
- **Human comments one at a time.** Each human comment gets its own decision from the user before any change. The user's own GitHub reply counts only when it makes a clear decision. Bot comments get fixed without stopping, except nits, which stay unfixed unless this run is already changing that line.
- **Never post comments without explicit approval.** Draft all replies and present them.
- **Don't reply to your own replies.** Check `in_reply_to_id` for threads already answered in a previous run.
- **One commit for all fixes.** Not one per comment.
- **Run the CI checks.** `pnpm build`, `pnpm size`, `pnpm docs:llms --check`, `pnpm lint`, and the affected tests before committing, plus the `mix` checks when `harmonium_ex` or component markup or CSS changed.
- **Never hand-edit generated files.** Regenerate them with `pnpm docs:llms`, and never edit `CHANGELOG.md`.
- **Lintron before pushing.** Follow the `lintron` skill, report its findings, and make only the improvements the user picks. Follow the `screenshots` skill for visible changes before committing.
- **Merge, never rebase or force push** a branch that is under review.
- **Be concise and respectful in replies.** One to three sentences, no filler, even when disagreeing.
- **Read before writing.** Always read the current code before changing it.
- **Minimal changes.** Only change what the feedback asks for.
- **Stay on the PR branch.** End with the PR branch checked out.
