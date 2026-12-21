---
'harmonium': patch
---

The LLM docs cover the Elixir package. `llms-full.txt` has an "Elixir components" section listing every `hm_*` function component with its attributes (types, defaults, allowed values) and slots, and each component's section ends with a HEEx example, or says it has no Elixir version yet; `llms.txt` lists the Elixir components and `AGENTS.md` points to them.

- **Docs**: every component's Storybook page has React and Elixir tabs with a copyable example. A component without an Elixir version says so and lists the CSS classes to use instead.
- **harmonium_ex**: a Phoenix example app, `elixir packages/harmonium_ex/example/example.exs`, with a page showing every function component and a form that validates as you type.
- **harmonium_ex**: `hm_file_upload` works like React's `FileUpload`. Pass `upload={@uploads.name}` and it renders the LiveView upload's `live_file_input` inside the drop zone (with its `accept` and `multiple`) and takes dropped files. With `harmonium.js` the zone is a button (a Tab stop unless `disabled`) that opens the file picker on click, Enter or Space; it is highlighted while files are dragged over it, and the chosen files are announced (`selected_text`). Without the script the native input shows in the zone. The default placeholder is built in, so the inner block is now optional; a controller-rendered form leaves out `upload` and puts its own file input in the inner block.
- **harmonium_ex**: `hm_tabs_trigger` sets `data-active` on the selected tab, as React's does. With `harmonium.js`, a tab list is one Tab stop, and the arrow keys, Home and End move between its tabs; a tab panel is a Tab stop too.
- **Docs**: a test checks that each Elixir example renders the same Harmonium classes, styled data attributes and roles as the React story beside it, and pull requests build Storybook.
