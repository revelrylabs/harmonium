---
'harmonium': patch
---

Elixir combobox and multi select that search on the server through LiveView.

`harmonium_ex` hasn't been released to Hex yet, so its API changes below aren't versioned as breaking.

- **harmonium_ex**: new `hm_combobox` and `hm_multi_select`, with React's `Combobox` and `MultiSelect` markup. Typing sends the query to `on_search` (an event name or `Phoenix.LiveView.JS` command, receiving `%{"value" => query}`) after `debounce` ms; the LiveView answers with `options`. `loading` shows "Loading..." and no options show "No results" (`loading_text`, `empty_text`). They take `field={@form[:x]}`: the chosen value is submitted from a hidden input (`name[]` per tag in a multi select, after an empty one so removing every tag submits `[]`), the label comes from `options` or `selected` so it survives re-renders, and errors show like other fields once used.
- **harmonium_ex**: with `harmonium.js` (new `<hm-combobox>` and `<hm-multi-select>`), they follow the WAI-ARIA combobox pattern as Base UI does: arrow keys move the highlight (`aria-activedescendant`), Enter or a click chooses and announces the choice, Escape closes and then clears only the typed text (never the selection, as in React's Combobox and MultiSelect after this release), Tab closes, and Backspace in the empty input removes the last tag. A multi select is one Tab stop: ArrowLeft at the start of the input moves to the last tag, ArrowLeft and ArrowRight move between tags, and Backspace or Delete removes the focused one, as in Base UI. The list is positioned at the input's width, flipping and staying on screen. The open list and highlight survive LiveView re-renders.
- **harmonium_ex**: `harmonium.js`'s exported `autoPosition` takes `{matchWidth: true}` to set `--anchor-width`.
- **CSS** (plain HTML): new `hm-multi-select-empty` class for a multi select's "No results" or loading message. React's `MultiSelect` is unchanged.
