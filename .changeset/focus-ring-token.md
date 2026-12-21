---
'harmonium': minor
---

New `--harmonium-color-focus-ring` token for focus indicators, so focus rings stay visible in dark mode and with a dark brand color.

- **Token**: `--harmonium-color-focus-ring` colors every focus-visible outline, and the border and halo of a focused input, select, textarea, date or time picker, number input, combobox and multi select. It follows `--harmonium-color-brand-primary` by default, so light mode looks the same as before.
- **Dark mode**: the dark-mode block sets it to `#8aabff`, at least 4.99:1 on every dark surface. Focus rings used the brand color there, which was 2.73:1 on menus and dialogs (`#262626`) and 2.02:1 on a pressed item. If you copied the dark-mode block into your app (the Phoenix installer puts it in `assets/css/app.css`), add `--harmonium-color-focus-ring: #8aabff;` to it.
- **Brand colors**: with a custom brand color, set a lighter shade of it as `--harmonium-color-focus-ring` in `[data-theme="dark"]`, next to `--harmonium-color-text-accent`.
