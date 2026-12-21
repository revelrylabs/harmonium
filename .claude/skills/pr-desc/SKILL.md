---
name: pr-desc
argument-hint: "[base-branch]"
description: Generate a concise Harmonium PR description and Conventional Commit title from the current branch diff against main (or 8.x, or a specified base branch), print it, and copy it to the clipboard when a clipboard tool is available. Use for "/pr-desc" or when asked to draft a PR description.
---

# PR description generator

Write a PR description from the diff between the current branch and the base branch. Print it, and copy it to the clipboard when you can.

Reviewers read the diff. The description gives them what the diff can't: the problem, why the change takes the shape it does, and what it means for people who use Harmonium. It should take under a minute to read.

## Steps

1. Determine the current branch.
2. Use the user's argument (`$ARGUMENTS`) as the base if given. Otherwise the base branch is `main`, or `8.x` when the branch is a v8 fix (it was branched from `8.x`, or the user says so). Use `upstream/<branch>` when a remote named `upstream` points at `revelrylabs/harmonium`, or `origin/<branch>`.
3. Run `git log --oneline <base>..HEAD` and `git diff <base>...HEAD --stat` to see the full set of changes.
4. Read changed files as needed to understand them. Check for a changeset in `.changeset/` and note its bump type.
5. Write the title. `.github/pull_request_template.md` asks for a Conventional Commit prefix: `chore:` for a change that only affects developers and needs no new package version, `fix:` for a bug fix, `feature:` for new features or components, `BREAKING CHANGE:` for a change that breaks some projects. The template holds only that title guidance, so the body uses the sections below.
6. Reread the draft and cut every sentence and bullet a reviewer wouldn't miss.
7. Print the title and the final markdown in a fenced block. On macOS, also pipe the body to `pbcopy` with a heredoc (no indentation) and say it's on the clipboard. On Linux, use `wl-copy` or `xclip -selection clipboard` if one is installed.

## Sections

- **Issue:** `Closes #<n>` with the issue number from the branch name, the commits, or the user. Drop the line when there's no issue.
- **What and why:** one or two short paragraphs, about 100 words at most. Lead with the problem, as a React developer, Phoenix developer, designer, or keyboard or screen reader user would feel it when that applies, then the approach, then the reason for any call a reviewer might question (a new prop instead of composition, a raised size budget, a hand-rolled handler where Base UI had nothing). Don't walk through the diff or the history of the branch.
- **Changes:** 3 to 6 one-line bullets grouped by concern ("close the Drawer on Escape through Base UI", "add `size="lg"` to Button"). No sub-bullets and no file-by-file list.
- **Screenshots:** for a visual change, leave a spot for the desktop and phone screenshots, light and dark (the `screenshots` skill makes them). Write "None" when nothing visual changes.
- **Testing:** the checks CI runs (`pnpm build`, `pnpm size`, `pnpm --filter harmonium run test:coverage`, `pnpm docs:llms --check`, `pnpm lint`, plus the `harmonium_ex` mix checks when it changed) as an unchecked list for the author, plus manual steps only when a reviewer needs them to see the change, such as the Storybook story to open and the keys to press.
- **Release:** the changeset's bump type for `harmonium` (`patch`, `minor`, or `major`), or "No changeset: docs/tooling only". For a breaking change, say what consumers must change and that `MIGRATION.md` covers it, and remind the author to add the `breaking` label to the PR.
- **Notes:** only what a reviewer needs and fits nowhere else: a raised bundle budget and why, a regenerated `priv/static/harmonium.css`, a Base UI bump, follow-up work. Leave it out otherwise.

## Style

- Plain sentences in the present tense. No headings beyond the sections, no bold, no tables, no emoji.
- Leave out test output, file lists, a restated title, and anything that didn't change.
- Say each thing once.
- A small PR gets a small description. One sentence and two bullets is fine.
