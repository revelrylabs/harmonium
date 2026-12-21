---
'harmonium': minor
---

AppShell works on phones: below 768px the sidebar becomes a drawer instead of disappearing.

- **AppShell**: below the md breakpoint, `AppShellSidebar` renders as a modal drawer from the left (focus trap; its close button, Escape and a backdrop click close it; focus returns to the menu button). `closeLabel` renames the close button. Desktop layout and `sidebarCollapsed` are unchanged.
- **AppShell**: new `sidebarOpen`, `defaultSidebarOpen` and `onSidebarOpenChange(open)` props. Leave them out and the drawer manages itself; control it to close the drawer when your router navigates. It also closes when a `SidebarItem` in it is activated (unless the item's `onClick` calls `preventDefault()`) and when the screen grows past md.
- **AppShellMenuButton** (new): add `<AppShellMenuButton />` to your header, e.g. in a `TopBar`. Without it (or `sidebarOpen`) phones have no way to open the sidebar. It shows only below 768px. It's named "Menu" by default and sets `aria-expanded` and `aria-controls`.
- **Sidebar**: shows full labels inside the mobile drawer even when `collapsed`.
- **TopBar**: sections and items that don't fit now wrap onto another row instead of overflowing the screen sideways.
- **CSS** (plain HTML): new `hm-app-shell-menu-button`, `hm-app-shell-close-button` and `hm-app-shell-backdrop` classes. Below 768px, `hm-app-shell-sidebar` is hidden unless it has `data-open`, and then shows as a fixed drawer; give `hm-app-shell-backdrop` `data-open` too.
- **Bundle size**: `AppShell` now includes Base UI's Dialog for the mobile drawer, so importing it costs about 24 KB of JS (gzip) instead of under 1 KB.
