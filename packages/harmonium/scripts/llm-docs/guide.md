## Setup

Harmonium 9 is in pre-release under the `next` tag; `npm install harmonium` still installs v8.

```bash
npm install harmonium@next
```

```tsx
import {Button, Card, CardBody, Input} from 'harmonium'
import 'harmonium/styles.css' // required, once, in your app entry
```

Importing from `harmonium` only pulls in the components you use. Each component also has its own entry, `harmonium/<kebab-case-name>`: `import {Button} from 'harmonium/button'`, `import {ToggleGroup} from 'harmonium/toggle-group'`. Sub-components come from their parent's entry (`CardBody` from `harmonium/card`). Two exceptions: `Text` and `Heading` come from `harmonium/typography`, and `ToastProvider` and `useToast` from `harmonium/toast`. `harmonium/Button` (PascalCase) does not exist. Import `harmonium/styles.css` either way.

Components are marked `'use client'`, so they can be imported from React Server Components.

## Conventions

- Every component forwards its `ref` and accepts the HTML attributes of the element it renders.
- Variants are enum props (`variant`, `size`), not boolean props, and render as `data-*` attributes (`data-variant="primary"`) you can inspect and style.
- `className` is merged last. Variant rules (`[data-variant]`, `[data-size]`) out-rank a single class in `harmonium/styles.css`; import `harmonium/styles.layer.css` instead when your CSS must always win.
- Components support both controlled (`value` + `onChange`) and uncontrolled (`defaultValue`) use where it applies.
- Props you pass add to a component's behaviour instead of replacing it. Your event handlers (`onClick`, `onKeyDown`, ...) run first, then the component's own; call `event.preventBaseUIHandler()` in yours to skip the component's handling. `className` and `style` are merged.

## Forms: the Field pattern

`Field` wires its label, description and error to the control inside it (`id`, `htmlFor`, `aria-describedby`, `aria-errormessage`):

```tsx
<Field error={!!errors.email}>
  <FieldLabel>Email</FieldLabel>
  <FieldDescription>We won't share this.</FieldDescription>
  <Input type="email" placeholder="you@example.com" />
  <FieldError>{errors.email}</FieldError>
</Field>
```

Field-aware controls: Input, Textarea, Select, Checkbox, RadioGroup, Switch, Slider, NumberInput, DatePicker, TimePicker, Combobox, MultiSelect. If you pass the control an `id`, `FieldLabel` points at it. An `aria-describedby` you pass is merged with the Field's. Custom controls can wire themselves up with `useFieldContext()`.

## Theming

Override CSS custom properties on `:root`, in CSS loaded after Harmonium's; no build step. Every token, with its default and use, is in `node_modules/harmonium/dist/tokens.css`. Token names are stable within a major version; default values can change in any release (the changelog says so).

```css
:root {
  --harmonium-color-brand-primary: #E91E63;
  --harmonium-color-brand-secondary: #9C27B0;
  --harmonium-radius-md: 8px;
  --harmonium-font-family-sans: 'Inter', sans-serif;
}
```

- `brand-primary` fills primary buttons, badges, checked controls, the current page and progress bars. `text-accent` (brand-colored text), `focus-ring` (focus outlines and focused input borders) and `info` follow it when it's set on `:root`. Hover shades are computed. Keep `on-primary` (label color, white) at 4.5:1 on it, it at 4.5:1 as text on `bg` and `surface`, and `focus-ring` at 3:1 on every surface.
- Harmonium doesn't load fonts: load the font you name in `font-family-sans`, and set `body { font-family: var(--harmonium-font-family-sans); }`, since most components inherit the page font. No component uses `font-family-mono` or `font-family-serif`.
- Style your own UI with the tokens (`var(--harmonium-color-surface)`, `var(--harmonium-spacing-md)`), not hard-coded values, so themes and dark mode reach it.

Dark mode: Harmonium doesn't turn it on by itself. Components only use semantic color tokens, so overriding them is enough. Put `data-theme="dark"` on `<html>` (or any wrapper) and `import 'harmonium/dark.css'` after `harmonium/styles.css`. It holds these values:

{{dark-mode}}

It sets its own `text-accent` and `focus-ring`: with a custom brand color, also set `--harmonium-color-text-accent` and `--harmonium-color-focus-ring` (a lighter shade of the brand, at least 4.5:1 and 3:1 on `#1c1c1c` and `#262626`) in `[data-theme="dark"]`. To follow the system setting, set `data-theme` from `matchMedia('(prefers-color-scheme: dark)')` in a script at the top of `<head>` (Phoenix 1.8.8+ apps already have one in `root.html.heex`), so there's no flash of the light theme.

## Without React

`harmonium/harmonium.css` is the same styles as global `hm-*` classes, for plain HTML, Phoenix, Rails or any other stack. Variants use the same `data-*` attributes. `llms-full.txt` lists each component's classes.

```html
<link rel="stylesheet" href="node_modules/harmonium/dist/harmonium.css">

<button class="hm-button" data-variant="primary">Save</button>
<div class="hm-card"><div class="hm-card-body">Content</div></div>
```

Interactive components (dialogs, menus, comboboxes, tabs) need your own JavaScript for their behaviour in plain HTML.

For Phoenix, the `harmonium` Hex package renders this markup from function components (`<.hm_button variant="primary">Save</.hm_button>`) and ships the script the interactive ones need. `llms-full.txt` lists them under "Elixir components", with a HEEx example for each component.
