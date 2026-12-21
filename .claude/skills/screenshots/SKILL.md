---
name: screenshots
argument-hint: "[components, stories, or states to cover]"
description: Capture screenshots of Harmonium component changes in local Storybook (or the playground) at desktop and phone widths, in light and dark mode, using whatever browser tool the session has, inspect every image, and list them for the PR's Screenshots section. Use for "/screenshots" or when verifying component or style changes visually.
---

# UI screenshots

Take screenshots of the components this branch changes, at desktop and phone widths and in light and dark mode, review them, and list them for the PR. The user's arguments (`$ARGUMENTS`) can name components, stories, or states to cover. Otherwise work them out from the diff.

Every app built on Harmonium inherits these styles, at every screen size and in both themes. A change that only looks right at desktop width in light mode breaks somebody's phone layout or dark theme.

## Steps

1. **Check Storybook.** `curl -s -o /dev/null -w "%{http_code}" http://localhost:6006` should print 200. If nothing answers, ask before starting it, then run `pnpm storybook` from the repo root in the background and note its pid. Storybook resolves `harmonium` to `packages/harmonium/src` and also imports the built `packages/harmonium/dist/harmonium.css` (the plain-HTML `hm-*` classes), so run `pnpm build` first if `dist/` is missing. When a change is about composing components in an app, use the playground instead (`pnpm --filter @harmonium/playground dev`, `http://localhost:5173` unless Vite reports another port). Never start a second Storybook. If the port is held by something other than Storybook or the playground, don't stop it: start on a free port instead (`pnpm --filter @harmonium/docs exec storybook dev -p <port>`). Only stop a process you started, by its own pid.

2. **Pick a browser tool.** Use what the session has, in this order: Claude in Chrome or a built-in browser pane, a Playwright MCP server, or Playwright through `npx playwright` if the user has it installed (ask before installing anything). If none is available, say so and list the stories and states the user should capture by hand. Don't report the UI as checked.

3. **Find the stories.** Run `git diff <base>...HEAD --name-only -- packages/harmonium/src packages/docs design-tokens packages/playground` (base is `main` or `8.x`, from `upstream` if that remote points at `revelrylabs/harmonium`, otherwise `origin`). Map each changed component folder or CSS Module to its stories in `packages/docs/stories/ComponentName.stories.tsx`. The story `title` (`Components/Button`) and export names give the story id (`components-button--primary`). A change to a shared utility, `Field`, or a token reaches every component that uses it: `git grep` the users and pick a representative story for each kind. A token change also shows on the `Introduction` docs page.

4. **Pick the states.** Use the existing stories first. When a state the change affects has no story, use the Controls panel (`/?path=/story/<story-id>`) to set the props. If that can't reach it, ask before adding a scratch story, and don't commit it. Cover each state the change affects:
   - Each variant and size the change touches (`data-variant`, `data-size`).
   - Default, hover, focus-visible (Tab to it), disabled, and error or invalid states for controls.
   - Open states for overlays (Dialog, Drawer, Popover, Menu, Select, Combobox, Tooltip, Toast), including how they sit at phone width.
   - Empty, long-content, and many-rows cases for lists, tables, and DataGrid.
   - Long labels and wrapping text.

5. **Capture each state.** Open the story without the Storybook chrome at `/iframe.html?id=<story-id>&viewMode=story`. Take each shot at a desktop width (1280 px) and a phone width (390 px), in light mode and in dark mode. Storybook has no theme switch: for dark mode, set `document.documentElement.dataset.theme = 'dark'` in the iframe and add a `<style>` with the `[data-theme="dark"]` block from `README.md`, then retake. Frame long pages on the change instead of the top of the page.

   Save the images outside the repo, in `${TMPDIR:-/tmp}/harmonium-screenshots/<branch>/` (replace `/` in the branch name with `-`), with names like `dialog-open-phone-dark.png`. The repo's `.gitignore` doesn't cover a `tmp/` folder, so keep them out of the working tree.

6. **Review every image.** Open each file and check:
   - Content is not clipped, overlapped, or cut off at phone width, and overlays fit the viewport.
   - Text wraps cleanly, controls stay reachable, and tables scroll inside their container rather than the page.
   - Focus rings are visible.
   - In dark mode, text, borders and icons stay readable, and no surface keeps a light-mode color (a sign of a raw gray or hard-coded color instead of a semantic token).
   - Spacing, radii and type match the sibling components.
   - No Storybook error overlay or blank render was captured as if it were the component.

   Fix what you find, retake the affected shots, and look again. Report anything you chose not to fix.

7. **Report.** List the images by component, state, width and theme with their full paths. The `gh` CLI can't attach images, so the user drags them into the PR description or a comment. Say whether a server you started is still running, and offer to stop it.

## Notes

- Storybook hot-reloads component source and CSS Modules from `src/`. `dist/harmonium.css` only changes with `pnpm build`; rebuild and reload when a story uses `hm-*` classes.
- If the page doesn't render, check the Storybook terminal output before retrying. Don't loop on retries.
