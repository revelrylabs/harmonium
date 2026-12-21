---
'harmonium': patch
---

Elixir app shell, top bar, sidebar and menu components, with the phone drawer and menu keyboard behavior.

`harmonium_ex` hasn't been released to Hex yet, so its API changes below aren't versioned as breaking.

- **harmonium_ex**: new `hm_app_shell` (with `sidebar_collapsed`), `hm_app_shell_header`, `hm_app_shell_sidebar`, `hm_app_shell_main`, `hm_app_shell_footer` and `hm_app_shell_menu_button`. Below 768px, with `harmonium.js`, the menu button opens the sidebar as a modal drawer, as React's AppShell does: focus moves in and stays, Escape, a backdrop click, choosing a sidebar item or widening past 768px close it and return focus to the button, and a collapsed sidebar shows its labels.
- **harmonium_ex**: new `hm_top_bar` (`fixed`, and `tag="div"` inside `hm_app_shell_header`) and `hm_top_bar_section` (`align`).
- **harmonium_ex**: new `hm_sidebar` (`collapsed`, `width`), `hm_sidebar_section` (`label` names the group) and `hm_sidebar_item` (`navigate`, `patch` or `href` through `Phoenix.Component.link/1`, else a button; `active` sets `aria-current="page"`; `:icon` slot; `disabled`).
- **harmonium_ex**: new `hm_menu` (a dropdown with a `:trigger` slot and `side`, or inline without one), `hm_menu_item` (`variant="danger"`, `disabled`, `phx-click`, `navigate`, `patch` or `href`), `hm_menu_label` and `hm_menu_separator`. With `harmonium.js` the dropdown follows the WAI-ARIA menu button pattern: arrow keys with wrap-around, Home/End, typeahead, Enter or Space to choose, Escape, outside click and Tab to close, focus back on the trigger, and it stays open across LiveView re-renders.
- **harmonium_ex**: `harmonium.js` defines `<hm-menu>` and `<hm-app-shell>`.
- **harmonium_ex**: `hm_popover`'s `trigger` slot no longer warns about undefined attributes such as `variant` or `aria-label`.
- **CSS**: `hm-sidebar-item` and `hm-menu-item` are `box-sizing: border-box`, so link items no longer overflow the sidebar or menu, and `hm-menu-item` links aren't underlined.
- **harmonium_ex**: with `harmonium.js`, a collapsed `hm_sidebar` gives each item its label as a tooltip (`title`), as React's Sidebar does; `harmonium.js` defines `<hm-sidebar>`.
- **Tokens**: new `--harmonium-color-text-accent` for brand-colored text: active sidebar items, selected tabs, toggle-group items and combobox options, info alerts, primary tags, breadcrumb links, DataGrid sort hover and `Text color="primary"`. It defaults to `--harmonium-color-brand-primary`, so light mode looks the same. Brand blue as text was 2.9:1 on dark surfaces; the dark-mode block now sets it to `#8aabff` (at least 5:1 on every dark surface). If you change your brand color, set a lighter `text-accent` in your dark theme too.
