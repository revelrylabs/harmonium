---
'harmonium': patch
---

Elixir table, pagination and breadcrumbs components.

- **harmonium_ex**: new `hm_table`, modeled on Phoenix's generated `core_components` table (`rows`, `row_id`, `row_item`, `row_click`, `:col` and `:action` slots), with React's `Table` classes. It works with LiveView streams (`phx-update="stream"` on the `<tbody>`, row ids from the stream), shows an `:empty` slot while there are no rows, takes `striped` and `hoverable`, and by default scrolls sideways inside its container instead of widening the page.
- **harmonium_ex**: clickable `hm_table` rows work from the keyboard: with `row_navigate` or `row_patch` (a function from a row to a path) the first column's content is a link and the rest of the row follows it on click; with `row_click` it is a button that runs the same `phx-click`.
- **harmonium_ex**: the table's scroll container is a Tab stop (and, when the table is named, a region) while it overflows. The server renders it focusable; the new `<hm-scroll-region>` in `harmonium.js` drops the stop while the table fits, as React does.
- **harmonium_ex**: new `hm_pagination`, with React's markup: page links from `patch`, `navigate` or `href` (a function from a page number to its path) or buttons that send `on_page_change`; `aria-current="page"` on the current page, disabled buttons for "Previous" and "Next" at the ends, and React's ellipsis window (`max_visible`).
- **harmonium_ex**: new `hm_breadcrumbs`, a `<nav aria-label="Breadcrumb">` whose `:item`s are links (`navigate`, `patch` or `href`) except the current page, which has `aria-current="page"`.

The plain-HTML table gets `.hm-table-empty` (the empty-state row's `<tbody>`, hidden while the body has rows), `.hm-table-row-link` (the clickable row's link or button), `.hm-table-visually-hidden` and `data-clickable` rows, and pagination buttons can be links. React's `Table` and `Pagination` styles are unchanged.

`Pagination`'s current page keeps its color on hover: its white number was unreadable on the light hover color.
