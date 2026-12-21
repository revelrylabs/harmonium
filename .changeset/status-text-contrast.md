---
'harmonium': minor
---

Status colors now meet WCAG AA contrast as text, in light and dark mode.

- **Tokens**: new `--harmonium-color-text-success`, `-text-warning`, `-text-error` and `-text-accent-secondary` for colored text. `success`, `warning` and `error` stay as they were for fills, borders and progress bars. Success text was 3.1:1 on white, and error text 2.7:1 on dark menus and dialogs.
- **Light mode**: success, warning and error text is a slightly darker shade (`#047857`, `#B4340C`, `#C0002F`), at least 4.8:1 on white and on the status tints behind alerts and tags.
- **Dark mode**: the dark-mode block sets lighter shades (`#3ccf9e`, `#ff9466`, `#ff8599`, `#b39cff`), at least 4.8:1 on every dark surface. If you set your own dark theme, add these four lines, or its status text will be too dark to read.
- **If you override `--harmonium-color-success`, `-warning` or `-error`**: set the matching `--harmonium-color-text-<status>` too. Text, badges and toasts no longer follow the fill color.
- **Uses them**: `Text color="success|warning|error"`, Field errors, Alert, Tag, Stat changes, the danger Menu item and PricingTable checkmarks.
- **Badge and Toast**: solid success, warning and error badges and toasts now use the text shade as their fill, with the page background as the text color. That's white on a darker shade in light mode, and dark text on a light shade in dark mode, at least 5.4:1 either way (white on the success fill was 3.1:1).
