# Harmonium

CSS design system for Phoenix and LiveView. Design tokens, layout primitives,
component styles and Phoenix function components. Most components need no
JavaScript; the interactive ones (dialog, drawer, popover, tooltip, toast) use
one small, dependency-free script that ships in this package.

This is the Elixir/Hex companion to the [Harmonium npm package](https://www.npmjs.com/package/harmonium).
Same design tokens, same CSS classes, same `data-*` attribute conventions.

## Installation

Add to your `mix.exs`:

```elixir
def deps do
  [
    {:harmonium, "~> 9.0.0-alpha"}
  ]
end
```

Versions match the npm package: `9.0.0-alpha.N` on Hex is the same release as
`harmonium@9.0.0-alpha.N` on npm. See the
[changelog](https://github.com/revelrylabs/harmonium/blob/main/packages/harmonium/CHANGELOG.md).

### Upgrading from `phoenix_harmonium` (2.x)

Harmonium 2.x on Hex was the separate `phoenix_harmonium` helper library, now
archived. 9.x is a new package with different components and class names, not
an upgrade of 2.x. An app that depends on `{:harmonium, "~> 2.3"}` keeps
getting 2.3.0, so nothing changes until you switch the requirement to
`"~> 9.0.0-alpha"` and move your templates over.

Then import the CSS. Pick one approach:

### Option A: CSS import (recommended)

In `assets/css/app.css`:

```css
@import "../../deps/harmonium/priv/static/harmonium.css";
```

### Option B: Static plug

In your endpoint:

```elixir
plug Plug.Static,
  at: "/vendor",
  from: {:harmonium, "priv/static"},
  gzip: true
```

Then in your root layout:

```html
<link rel="stylesheet" href="/vendor/harmonium.css" />
```

## Usage

Use `.hm-*` CSS classes with `data-*` attributes in HEEX templates:

```heex
<button class="hm-button" data-variant="primary" data-size="md">
  Save changes
</button>

<div class="hm-card" data-variant="elevated">
  <div class="hm-card-header">
    <h3>Settings</h3>
  </div>
  <div class="hm-card-body">
    <div class="hm-stack" data-gap="md">
      <div class="hm-field">
        <label class="hm-field-label" for="name">Name</label>
        <input class="hm-input" id="name" type="text" />
      </div>
      <button class="hm-button" data-variant="primary">Save</button>
    </div>
  </div>
</div>
```

### Optional: Phoenix Components

If you have `phoenix_live_view` (1.1 or later) installed, you can use the
provided function components:

```elixir
use Harmonium.Components
```

```heex
<.hm_button variant="primary">Save</.hm_button>
<.hm_card variant="elevated">
  <.hm_card_body>Content</.hm_card_body>
</.hm_card>
<.hm_stack gap="md">
  <.hm_field>
    <.hm_field_label for="email">Email</.hm_field_label>
    <.hm_input id="email" name="email" type="email" placeholder="you@example.com" />
  </.hm_field>
</.hm_stack>
```

Every component takes a `class` attribute, which is appended to its own
`hm-*` class, and passes other HTML attributes (`id`, `aria-*`, `phx-*`, ...)
through to its root element:

```heex
<.hm_badge variant="success" class="status-badge" id="status">Active</.hm_badge>
```

Inputs, textareas and selects accept a `Phoenix.HTML.FormField`. The field
fills in `id`, `name` and `value`, and marks the control `aria-invalid` once
the field has been used and has errors:

```heex
<.form for={@form} phx-change="validate" phx-submit="save">
  <.hm_field field={@form[:email]}>
    <.hm_field_label field={@form[:email]}>Email</.hm_field_label>
    <.hm_input field={@form[:email]} type="email" />
    <.hm_field_error field={@form[:email]} />
  </.hm_field>
  <.hm_field field={@form[:role]}>
    <.hm_field_label field={@form[:role]}>Role</.hm_field_label>
    <.hm_select field={@form[:role]} placeholder="Choose a role" options={["Admin", "Member"]} />
  </.hm_field>
</.form>
```

For help text, give `hm_field_description` the same `field` and set `described`
on the control, so screen readers read them together:

```heex
<.hm_field_description field={@form[:email]}>We'll never share it.</.hm_field_description>
<.hm_input field={@form[:email]} type="email" described />
```

To translate error messages with Gettext, point Harmonium at your translator:

```elixir
config :harmonium, :error_translator, {MyAppWeb.CoreComponents, :translate_error}
```

Dialogs and drawers render inside their overlay while `open` is true.
`on_close` takes an event name or a `Phoenix.LiveView.JS` command and, with
`harmonium.js`, runs on a click outside the panel or on Escape. A
`hm_dialog_header` labels the dialog:

```heex
<.hm_dialog open={@show_dialog} on_close="close_dialog">
  <.hm_dialog_header>Delete this flight?</.hm_dialog_header>
  <.hm_dialog_body>This cannot be undone.</.hm_dialog_body>
  <.hm_dialog_footer>
    <.hm_button variant="outline" phx-click="close_dialog">Cancel</.hm_button>
  </.hm_dialog_footer>
</.hm_dialog>
```

Popovers and tooltips need an `id`. A popover's `trigger` slot is its button
(it takes `hm_button`'s `variant` and `size`); a tooltip describes the
focusable element inside it:

```heex
<.hm_popover id="filters" side="bottom">
  <:trigger variant="outline">Filters</:trigger>
  <.hm_stack gap="sm">...</.hm_stack>
</.hm_popover>

<.hm_tooltip id="copy-tip" content="Copy link">
  <.hm_button variant="ghost" aria-label="Copy link">...</.hm_button>
</.hm_tooltip>
```

Render one toast container in your layout, so it is on the page before any
toast arrives; it is the live region that announces each toast once. Toasts
dismiss themselves after `duration` milliseconds (default 5000; `0` or
`:infinity` keeps them open), pausing while hovered or focused. The dismiss
button runs `on_dismiss`, and so does the timeout:

```heex
<.hm_toast_container position="top-right">
  <.hm_toast
    :if={msg = Phoenix.Flash.get(@flash, :info)}
    variant="success"
    on_dismiss={JS.push("lv:clear-flash", value: %{key: "info"})}
  >
    {msg}
  </.hm_toast>
</.hm_toast_container>
```

## Interactive components

Dialog, drawer, popover, tooltip and toast need a little browser behavior:
focus management, Escape and outside-click dismissal, positioning that keeps
popups on screen, and toast timers. It ships in this package as one
dependency-free ES module, `priv/static/harmonium.js`, with no build step.
Add it once.

With esbuild (the Phoenix default), in `assets/js/app.js`:

```js
import "../../deps/harmonium/priv/static/harmonium.js"
```

Or, if you serve `priv/static` with the static plug (Option B above), in your
root layout:

```html
<script type="module" src="/vendor/harmonium.js"></script>
```

Loading it twice is harmless. It defines four custom elements, which the
components render around their markup with `display: contents` (so layout is
the same with or without the script), and attaches behavior whenever they
appear, in controller-rendered pages and in LiveView, including markup that
LiveView patches in later:

| Element | Used by | Behavior |
|---------|---------|----------|
| `<hm-overlay>` | `hm_dialog`, `hm_drawer` | Moves focus in (the `autofocus` element, else the first focusable one), keeps Tab inside, locks page scroll, runs `on_close` on Escape or an outside click, returns focus to the opener when it closes, labels the dialog by its header |
| `<hm-popover>` | `hm_popover` | Trigger toggles it; Escape, an outside click or focus leaving closes it and returns focus to the trigger; positioned on `side`, flipping and staying 8px inside the viewport |
| `<hm-tooltip>` | `hm_tooltip` | Shows on hover (after `delay`) and keyboard focus, hides on blur, Escape and when the pointer leaves the trigger and the tooltip; `aria-describedby` on the trigger; positioned like the popover |
| `<hm-toast>` | `hm_toast` | Dismisses after `duration`, pausing on hover, focus and hidden tabs; F6 moves focus to the toasts |

Whether a dialog or drawer is open stays with the server: Escape and an
outside click run `on_close` once, and it closes when `open` turns false. When
several are open, only the top one gets them, and an Escape that closes a
popover or tooltip in a dialog doesn't also close the dialog. A `JS` command in
`on_close` needs an explicit `to` for its target.

The open state the script sets (`hidden`, `aria-expanded`, `data-side`, the
popup's position) is kept across LiveView re-renders with
`phx-mounted={JS.ignore_attributes(...)}`, which needs LiveView 1.1 or later;
an open popover stays open and keeps focus when the page around it updates.

Without the script, everything else still works: the other components are
plain HTML and CSS. Dialogs and drawers still render, but only your own
buttons close them, and focus isn't managed. Toasts still show and dismiss from
their button, but don't time out. Popovers and tooltips stay closed.

See the `Harmonium.Components` docs for the full list of components and
attributes.

## Theming

Override CSS custom properties:

```css
:root {
  --harmonium-color-brand-primary: #E91E63;
  --harmonium-radius-md: 8px;
  --harmonium-font-family-sans: 'Inter', sans-serif;
}
```

## Class Reference

| Component | CSS Class | Data Attributes |
|-----------|-----------|-----------------|
| Button | `.hm-button` | `data-variant`, `data-size`, `data-expanded` |
| Card | `.hm-card` | `data-variant`, `data-padding` |
| CardHeader | `.hm-card-header` | — |
| CardBody | `.hm-card-body` | — |
| CardFooter | `.hm-card-footer` | — |
| Stack | `.hm-stack` | `data-direction`, `data-gap`, `data-align`, `data-justify`, `data-wrap` |
| Group | `.hm-group` | `data-gap`, `data-align`, `data-justify`, `data-wrap`, `data-grow` |
| Grid | `.hm-grid` | `data-gap`, `data-align` + `--grid-columns` CSS var |
| GridCol | `.hm-grid-col` | `--col-span` CSS var |
| Input | `.hm-input` | `data-size` |
| Textarea | `.hm-textarea` | — |
| Select | `.hm-select` | `data-size` |
| Badge | `.hm-badge` | `data-variant`, `data-size` |
| Alert | `.hm-alert` | `data-variant` |
| Table | `.hm-table` | `data-striped`, `data-hoverable` |
| Progress | `.hm-progress` | `data-variant`, `data-size` |
| Spinner | `.hm-spinner` | `data-size` |
| Separator | `.hm-separator` | `data-orientation`, `data-spacing` |
| Avatar | `.hm-avatar` | `data-size` |
| Container | `.hm-container` | `data-size`, `data-padding` |

## License

MIT — [Revelry Labs](https://revelry.co)
