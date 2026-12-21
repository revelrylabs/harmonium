---
'harmonium': patch
---

The Phoenix package README has a component coverage table: every React component, and whether it has Elixir function components (and which), can be used with its `hm-*` classes alone, or needs behavior only the React version has so far, with the reason for each gap. Its class reference is generated too, so it lists every class, `data-*` attribute and custom property.

`components.json` gives each component family an `elixir` field: `"Elixir"` when the Phoenix package has function components for it, `"Partial"` when some of its parts are still written as markup, `"CSS only"` when its `hm-*` classes work on their own, or `"Neither"` when its behavior comes from the React component. Each component's Storybook docs page and `llms-full.txt` section say why one has no Elixir version yet.
