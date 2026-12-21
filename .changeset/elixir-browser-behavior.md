---
'harmonium': patch
---

Interactive Elixir components get their browser behavior from one dependency-free script.

- **harmonium_ex**: ships `priv/static/harmonium.js`, an ES module with no build step. Add `import "../../deps/harmonium/priv/static/harmonium.js"` to `assets/js/app.js` (or load `/vendor/harmonium.js` with `<script type="module">`). It defines `<hm-overlay>`, `<hm-popover>`, `<hm-tooltip>` and `<hm-toast>`, which the components render as `display: contents` wrappers, so it works in controller-rendered pages and LiveView alike.
- **harmonium_ex**: `hm_dialog` and `hm_drawer` move focus in, keep Tab inside, lock page scroll, return focus to the opener when closed and are labelled by their `hm_dialog_header`. `on_close` runs once on Escape or an outside click, for the top one only when several are open; it needs the script.
- **harmonium_ex**: `hm_popover` and `hm_tooltip` are now complete components, like React's: `<.hm_popover id="x"><:trigger>Filters</:trigger>...</.hm_popover>` and `<.hm_tooltip id="y" content="Copy link">...</.hm_tooltip>`. Both need an `id`, open next to their trigger, flip and stay on screen, close on Escape, and stay open across LiveView re-renders. `hm_popover_trigger`, `hm_popover_content` and `hm_tooltip_content` are removed.
- **harmonium_ex**: `hm_toast` takes `duration` (default 5000 ms; `0` or `:infinity` keeps it open) and dismisses itself, pausing on hover and focus. `hm_toast_container` is the persistent `aria-live` region (with a `label`, default "Notifications"), and toasts are no longer live regions themselves, so each is announced once. Warning and error toasts are `role="alert"`, as in React.
- **harmonium_ex**: attributes you pass, such as `role`, `aria-label` or `phx-mounted`, override or add to a component's own instead of being ignored.
- **harmonium_ex**: `hm_field_description` takes `field`, and `described` on a control links the two for screen readers.
- **harmonium_ex**: `use Harmonium.Components` works in a module that defines its own `translate_error/1`, such as Phoenix's `CoreComponents`.
- **harmonium_ex**: requires `phoenix_live_view` 1.1 or later, for `JS.ignore_attributes`.
- **CSS**: `hm-popover-content` and `hm-tooltip-content` inside a `-positioner` wrapper in plain HTML are no longer offset by the CSS-only positioning, since the script positions the wrapper.
- **Tooltip** (React too): the pointer can move onto the tooltip without it closing, so people using a screen magnifier can read it.
