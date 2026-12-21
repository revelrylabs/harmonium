---
'harmonium': patch
---

Theming docs for brand colors, fonts, dark mode and upgrades, and a list of every design token.

- **Docs**: the README's Theming section now says which components the brand color reaches, which pairs to check for contrast, how to load a font, that Harmonium doesn't turn on dark mode by itself and how to follow the system setting without a flash. The Phoenix package README has a Theming section with a worked example (`#0B6E4F`, with its contrast ratios in light and dark mode), self-hosting Inter, and how the installer's theme toggle sets dark mode.
- **TOKENS.md**: every `--harmonium-*` custom property with its default. Token names stay the same within a major version; a default value can change in any release, and the changelog says so.
- **Checkbox and Switch**: the checkmark and the checked switch's thumb use `--harmonium-color-on-primary` (white by default, so nothing changes unless you set it), so they stay visible when you pair a light brand color with dark text.
- **Fonts**: the × on Alert, Toast, Tag and MultiSelect dismiss buttons and the AppShell menu button now use `--harmonium-font-family-sans` like the rest of the component, instead of the browser's default button font.
- **Progress**: a label inside the bar (older markup) uses the fill's label color: `--harmonium-color-on-primary` and `--harmonium-color-on-secondary` on primary and secondary bars. A success, warning or error bar with a label inside uses the darker text shade as its fill, with the page background as the label color, like Badge. White on the success fill was 3.1:1; every variant is now at least 5.48:1 in light and dark mode.
- **Phoenix installer**: in apps from Phoenix 1.8.0 to 1.8.7, `mix harmonium.install` fixes the theme script in `root.html.heex`, so the System theme follows the operating system's dark mode and the theme toggle marks the active choice. Their script removed `data-theme` for System, which always showed the light theme. Later Phoenix releases already do this, and a changed script is listed for you to change by hand.
- **styles.css** is smaller (12.7 KB gzipped, was 13.1 KB): the token descriptions are left out of it. They're still in `harmonium/dist/tokens.css` and TOKENS.md.
