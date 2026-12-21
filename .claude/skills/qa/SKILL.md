---
name: qa
argument-hint: "<issue-number-or-url> [host-url]"
description: QA a Harmonium GitHub issue in a browser against Storybook (the local `pnpm storybook` by default), the playground, or a URL the user gives, walking every acceptance criteria scenario with mouse, keyboard, phone width and dark mode, and reporting pass/fail/untested with failure screenshots. Use for "/qa" or when asked to QA an issue or a PR's behavior in the components.
---

# QA a GitHub issue

QA a Harmonium issue in a browser, scenario by scenario, and report what passes, what fails, and what couldn't be tested.

The user's arguments (`$ARGUMENTS`) include:
- **The issue:** a number (in `revelrylabs/harmonium`) or URL. If it's missing, ask for it and stop.
- **The host (optional):** a URL for a running Storybook or app using Harmonium, such as the deployed docs at https://revelrylabs.github.io/harmonium/ (they show `main` as last deployed). Without one, QA runs against local Storybook at `http://localhost:6006`.

## Steps

1. **Read the issue.** `gh issue view <n> -R revelrylabs/harmonium --json title,body,state,labels,comments`. List each acceptance criteria scenario, since those are what you test. If the issue has no scenarios, list the behaviors it describes and confirm the list with the user before testing.

2. **Read the PR.** A plain search for the number also matches PRs that only mention the issue, so filter to the PR that closes it:

   ```bash
   gh pr list -R revelrylabs/harmonium --state all --search "<n> in:body" --json number,title,state,mergedAt,baseRefName,headRefName,headRefOid,body \
     --jq '.[] | select(.body | test("(?i)(closes|fixes|resolves|connects to) #<n>\\b"))'
   ```

   If nothing matches, or more than one PR does, ask the user which PR to use and wait. Read its description, comments, and reviews. PRs often change wording or behavior on purpose after review. Note those changes so you don't report them as failures.

   Then check that the code under test is what's running:
   - **Local:** compare `git rev-parse HEAD` with the PR's `headRefOid` (or with its base branch, `main` or `8.x`, if the PR is merged). If they differ, tell the user and ask before checking anything out, because switching branches reloads the code under a running Storybook.
   - **Deployed docs or any other host:** ask the user which commit or release it runs. The deployed docs only show merged work on `main`.

3. **Start or find the server.** Use `curl -s -o /dev/null -w "%{http_code}" http://localhost:6006` to see whether Storybook is up.
   - **Storybook (default):** if nothing answers, ask before starting it. Start it with `pnpm storybook` from the repo root, in the background, and note its pid. Storybook resolves `harmonium` to `packages/harmonium/src` and also imports the built `packages/harmonium/dist/harmonium.css`, so run `pnpm build` first if `dist/` is missing. Wait until port 6006 answers.
   - **Playground:** when the issue is about composing components in an app, or the user asks for it, use `pnpm --filter @harmonium/playground dev` (Vite, `http://localhost:5173` unless Vite reports another port).
   - Never start a second Storybook. If a port is held by some other program, don't stop it: start on a free port instead (`pnpm --filter @harmonium/docs exec storybook dev -p <port>`). Only stop a process you started, by its own pid.

4. **Open the browser.** Open a new tab with whatever browser tool the session has (Claude in Chrome, a built-in browser pane, or a Playwright MCP server). Find the stories in `packages/docs/stories/ComponentName.stories.tsx`: the `title` (`Components/Button`) and the story export names give the story id (`components-button--primary`). Open a single story without the Storybook chrome at `/iframe.html?id=<story-id>&viewMode=story`, and use the Controls panel at `/?path=/story/<story-id>` when a scenario needs a prop the stories don't set. If no browser tool is available, say so and stop.

5. **Set up test states.** Prefer existing stories and Controls. When a scenario needs a state no story shows, ask before adding anything; if the user agrees, add it in the playground or a scratch story named `QA <issue-number> ...`, tell the user what you added, and don't commit it.

6. **Walk every scenario.** For each Given / When / Then, set up the state, take the action, and check every Then line in the page and the accessibility tree.
   - Inspect elements by ref or selector instead of guessing coordinates. Check roles, accessible names, `aria-*` and `data-*` attributes in the DOM, not only how the component looks.
   - **Keyboard.** For any interactive component, walk it with the keyboard alone: Tab and Shift+Tab, Enter and Space, Escape, the arrow keys, Home and End where the WAI-ARIA Authoring Practices pattern for the widget calls for them. Check focus is visible, lands in the right place when an overlay opens, and returns to the trigger when it closes.
   - **Screen reader scenarios.** You can't run a screen reader. Check what one would announce from the accessibility tree (role, name, state, description, live regions) and say that's how you checked it. Storybook's Accessibility panel (`@storybook/addon-a11y`) runs axe on the story; report any violations it shows.
   - **Phone width.** Check about 390 px for layout scenarios, anything responsive, and when the issue mentions mobile. If the window won't resize, say so instead of reporting the layout as checked.
   - **Dark mode.** Storybook has no theme switch. To check dark mode, set `document.documentElement.dataset.theme = 'dark'` in the story iframe and add a `<style>` with the `[data-theme="dark"]` block from `README.md`. Check text and borders stay readable and nothing keeps a light-mode color.
   - **Consumer props.** For scenarios about `className`, `id`, `ref` or handlers, check in the DOM that the consumer's value is applied and the component's own behavior still works.
   - When something fails, find where it happens in the code at the commit under test. A `file:line` permalink makes the report much more useful.

7. **Screenshot failures.** Save each failure screenshot outside the repo, in `${TMPDIR:-/tmp}/harmonium-qa/<issue-number>/`, with a descriptive name like `2-dialog-focus-not-returned.png`, and list each by its full absolute path. (The repo's `.gitignore` doesn't cover a `tmp/` folder, so don't save them in the working tree.)

8. **Report.** Start with the verdict. Then one short line per scenario: pass, fail with what you saw and the code location, or not tested and why. Say how each keyboard and screen reader scenario was checked. List deliberate changes from the acceptance criteria separately, each with the PR that made them. Mention any scratch stories or playground changes you left behind, and any server you started and whether it's still running.

## Follow-ups (only when the user asks)

- **Issue comment.** Two to four plain sentences: what passed, what failed with a code link, and what wasn't tested. Show the draft and wait for approval, then post it with `gh issue comment <n> -R revelrylabs/harmonium --body-file <file>`.
- **Screenshots in the comment.** `gh` can't attach images. The user can drag them into the comment on GitHub. If they want you to do it in the browser, GitHub's comment box opens a native file picker on "Add Files", so patch the page first so the click attaches the input without opening the picker:

  ```js
  const orig = HTMLInputElement.prototype.click;
  HTMLInputElement.prototype.click = function () {
    if (this.type !== "file") return orig.call(this);
    if (!this.isConnected) { this.style.display = "none"; document.body.appendChild(this); }
  };
  ```

  Click "Add Files", find the file input, type the comment, and upload the screenshot paths with the browser tool's file upload action. Wait for the `user-attachments` image tags to appear in the textarea before submitting. Reload the page afterward so the patch doesn't affect later clicks, and confirm the comment with `gh api repos/revelrylabs/harmonium/issues/<n>/comments --jq '.[-1].html_url'`.
- **Follow-up bug.** For a failure that shouldn't block the issue, follow the `write-bug` skill with the steps to reproduce, the story or page where it was tested, and the screenshots.
- **Security problems.** If QA turns up something exploitable (for example, a component that renders consumer-supplied strings as HTML), don't put it in a public comment or issue. Tell the user and let them decide how to report it privately.
- **Cleanup.** Offer to remove any scratch stories or playground changes, stop any server you started (by its pid), and close the tab you opened.

## Rules

- Never enter credentials or create accounts on any host.
- Posting a comment, uploading screenshots, and filing a bug each need the user's explicit go-ahead.
- Don't report a deliberate change made in the PR as a failure. Say it differs from the issue and link where it was decided.
- Don't report anything as passing unless you saw it. Untested is a valid result.
- If a browser action fails two or three times, stop and ask instead of trying more ways to do it.
