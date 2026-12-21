---
'harmonium': minor
---

The dark theme is a stylesheet you import, instead of a block to copy.

- **Dark theme**: `import 'harmonium/dark.css'` after `harmonium/styles.css` or `harmonium/harmonium.css`; it applies inside `data-theme="dark"`. The Hex package has it as `priv/static/dark.css`, and `mix harmonium.install` imports it. New dark values now arrive with an upgrade. A block you copied keeps working.
- **Token**: `--harmonium-color-backdrop` is the color behind an open Dialog, Drawer, CommandPalette or phone sidebar (`rgba(0, 0, 0, 0.5)`, as before).
- **harmonium.css** is smaller: the source's comments are left out.
