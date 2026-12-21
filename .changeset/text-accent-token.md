---
'harmonium': minor
---

Brand-colored text is readable in dark mode.

- **Tokens**: new `--harmonium-color-text-accent` for brand-colored text: active sidebar items, selected tabs, toggle-group items and combobox options, info alerts, primary tags, breadcrumb links, DataGrid sort hover and `Text color="primary"`. It defaults to `--harmonium-color-brand-primary`, so light mode looks the same. Brand blue as text was 2.9:1 on dark surfaces; the dark-mode block now sets it to `#8aabff` (at least 5:1 on every dark surface). If you change your brand color, set a lighter `text-accent` in your dark theme too.
