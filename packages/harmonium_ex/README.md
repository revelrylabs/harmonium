# Harmonium

CSS design system for Phoenix and LiveView. Design tokens, layout primitives,
component styles and Phoenix function components. Most components need no
JavaScript; the interactive ones (dialog, drawer, popover, tooltip, toast,
menu and the app shell's phone drawer) use one small, dependency-free script
that ships in this package.

This is the Elixir/Hex companion to the [Harmonium npm package](https://www.npmjs.com/package/harmonium).
Same design tokens, same CSS classes, same `data-*` attribute conventions.

## Install in a new Phoenix app

`mix phx.new` (Phoenix 1.8) generates an app styled with Tailwind and
daisyUI. `mix harmonium.install` switches it to Harmonium and removes
Tailwind, so the pages Phoenix's generators write use Harmonium without
editing them:

```bash
mix phx.new my_app
cd my_app
# Add {:harmonium, "~> 9.0.0-alpha"} to deps in mix.exs, then:
mix deps.get
mix harmonium.install
mix phx.gen.live Supplies Request requests item:string quantity:integer
# Add the routes it prints to lib/my_app_web/router.ex, then:
mix ecto.migrate
mix phx.server
```

In an umbrella, add the dependency and run the installer in
`apps/my_app_web`. Apps generated with `--no-tailwind`, `--no-live` or
`--no-gettext` work too; an app without esbuild (`--no-esbuild`,
`--no-assets`) needs [Harmonium added by hand](#installation).

The installer:

- Replaces `core_components.ex` with a version built on
  `Harmonium.Components`. It keeps every function and attribute the
  generators call (`<.flash>`, `<.button>`, `<.input>` of every type,
  `<.header>`, `<.table>` with streams, `row_click` and actions, `<.list>`,
  `<.icon>`, `show/2`, `hide/2`, `translate_error/1`), so generated index,
  show and form pages, flash messages, form errors and delete confirmations
  work as they are. `<.icon name="hero-x-mark" />` renders Heroicons as
  inline SVG, read from the `heroicons` dependency when the app compiles.
  An icon is hidden from screen readers unless it has a `label`
  (`<.icon name="hero-trash" label="Delete" />`); the arrow alone on
  generated show pages reads "Back".
- Replaces `layouts.ex` (app layout, flash toasts, light/dark/system theme
  toggle) and the home page with Harmonium versions.
- Replaces `assets/css/app.css` with one that imports `harmonium.css` and
  holds the dark theme and styles for the class names `mix phx.gen.auth`
  writes (its log-in, registration and settings pages, and the account
  menu it adds above the header in `root.html.heex`), imports `harmonium.js` in `assets/js/app.js`, and
  imports `Harmonium.Components` in every template.
- Removes Tailwind and daisyUI: their dependencies (from `mix.exs`,
  `mix.lock` and `deps/`), `config :tailwind`, the Tailwind watcher and
  the Tailwind steps of the `assets.*` aliases, and
  `assets/vendor/heroicons.js`. esbuild bundles `css/app.css` next to
  `js/app.js` instead.
- Points Harmonium's form errors at your Gettext backend, and updates the
  CSS guidelines in `AGENTS.md`.
- In apps from Phoenix 1.8.0 to 1.8.7, fixes the theme script in
  `root.html.heex` so the System theme follows the operating system's dark
  mode (see [Dark mode](#dark-mode)).

Your changes are kept. A file is replaced or removed without asking only
while it is exactly as `mix phx.new` generated it; otherwise the installer
asks, and keeps your file unless you say yes. In other files it changes
only the lines Phoenix generated for Tailwind, and lists anything it can't
find for you to change by hand. `--dry-run` lists the changes without
making them, `--yes` replaces changed files without asking, and running it
again changes nothing, even after you edit the files it wrote. Templates you wrote with Tailwind classes aren't
converted.

## Example app

`example/` in the [repository](https://github.com/revelrylabs/harmonium/tree/main/packages/harmonium_ex/example)
is a small Phoenix app with a page that shows every function component,
including a form that validates as you type (input, select, combobox, multi
select, radio group, date and time pickers, textarea, file upload, switch
and checkbox), and a dark theme toggle. From a clone of the repository:

```bash
elixir packages/harmonium_ex/example/example.exs
```

Then open http://localhost:4000 (set `PORT` to use another port). It needs
no database or asset build; the first run downloads the dependencies.

Every component's docs page in [Storybook](https://revelrylabs.github.io/harmonium)
also has an Elixir tab with a HEEx example.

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
/* Optional: the dark theme, for pages with data-theme="dark" on <html>. */
@import "../../deps/harmonium/priv/static/dark.css";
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
<link rel="stylesheet" href="/vendor/dark.css" />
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

Inputs, textareas, selects, checkboxes, radio groups and switches accept a
`Phoenix.HTML.FormField`. The field fills in `id`, `name` and `value`, and
marks the control `aria-invalid` once the field has been used and has
errors:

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

### App shell, navigation and menus

`hm_app_shell` lays out a page with a header, sidebar, main area and footer.
Below 768px the sidebar becomes a drawer that `hm_app_shell_menu_button`
opens. Sidebar items and menu items take `navigate`, `patch` or `href` (they
render `Phoenix.Component.link/1`) or, without one, are buttons for
`phx-click`. `active` marks the current page with `aria-current="page"`:

```heex
<.hm_app_shell>
  <.hm_app_shell_header>
    <.hm_top_bar as="div">
      <.hm_top_bar_section>
        <.hm_app_shell_menu_button />
        <strong>Dispatch</strong>
      </.hm_top_bar_section>
      <.hm_top_bar_section align="right">
        <.link navigate={~p"/supply-requests"}>Supply requests</.link>
        <.link navigate={~p"/flights"}>Flights</.link>
        <.link href={~p"/users/log_out"} method="delete">Sign out</.link>
        <.hm_menu id="user-menu">
          <:trigger variant="ghost">Dana Broussard</:trigger>
          <.hm_menu_item navigate={~p"/profile"}>Profile</.hm_menu_item>
          <.hm_menu_separator />
          <.hm_menu_item href={~p"/users/log_out"} method="delete">Sign out</.hm_menu_item>
        </.hm_menu>
      </.hm_top_bar_section>
    </.hm_top_bar>
  </.hm_app_shell_header>
  <.hm_app_shell_sidebar>
    <.hm_sidebar aria-label="Main">
      <.hm_sidebar_section label="Admin">
        <.hm_sidebar_item navigate={~p"/admin/users"} active={@page == :users}>
          Users
        </.hm_sidebar_item>
        <.hm_sidebar_item navigate={~p"/admin/flights"} active={@page == :flights}>
          Flight list
        </.hm_sidebar_item>
      </.hm_sidebar_section>
    </.hm_sidebar>
  </.hm_app_shell_sidebar>
  <.hm_app_shell_main>{@inner_content}</.hm_app_shell_main>
</.hm_app_shell>
```

The top bar takes `as="div"` inside `hm_app_shell_header`, which is already
the page's `<header>` banner. `sidebar_collapsed` on the shell and
`collapsed` on the sidebar narrow it to an icon rail (give items an `:icon`
slot); the phone drawer always shows full labels. A menu without a
`trigger` slot renders inline.

### Checkbox, Radio group and Switch

`hm_checkbox`, `hm_radio_group` and `hm_switch` render native inputs with
React's markup, so they need no JavaScript: Space toggles a checkbox or
switch, and the arrow keys move through a radio group. They take a
`Phoenix.HTML.FormField` like `hm_input`:

```heex
<.form for={@form} phx-change="validate" phx-submit="save">
  <.hm_field field={@form[:role]}>
    <.hm_radio_group
      field={@form[:role]}
      legend="Role"
      options={[{"Pilot", "pilot"}, {"Volunteer", "volunteer"}]}
    />
    <.hm_field_error field={@form[:role]} />
  </.hm_field>
  <.hm_switch field={@form[:sms]} label="Send me text notifications" />
  <.hm_field field={@form[:terms]}>
    <.hm_checkbox field={@form[:terms]} label="I agree to the pilot liability terms" />
    <.hm_field_error field={@form[:terms]} />
  </.hm_field>
  <.hm_button type="submit">Sign up</.hm_button>
</.form>
```

```elixir
def changeset(signup, params) do
  signup
  |> cast(params, [:role, :sms, :terms])
  |> validate_required([:role])
  |> validate_acceptance(:terms)
end
```

- A checkbox or switch submits `"true"` when checked and `"false"` when
  not (from a hidden input with the same name before it), so unchecking is
  saved. It is checked when the field's value is `true` or `"true"`. For
  several checkboxes sharing a `name[]`, give each `checked_value`,
  `checked` and `unchecked_value={nil}`.
- The radio group is a `<fieldset role="radiogroup">` labelled by its
  `legend` (or an `aria-label`; without either it raises). A hidden empty
  input submits the field while nothing is chosen, so a required group's error shows on submit. For radios that need more
  than `options` (a disabled one, a rich label), render `hm_radio`s inside
  it: `<.hm_radio field={@form[:role]} value="pilot" label="Pilot" />`.
- Errors show once the field has been used, as with `hm_input`:
  `aria-invalid` and `aria-errormessage` go on the checkbox, the switch or
  the radio group.
- The label is `label` or the inner block. As in React, `class` and `style`
  go on the wrapping `<label>`; other attributes (`aria-describedby`,
  `phx-*`, `required`, ...) go on the `<input>`. `hm_switch` takes `size`
  (`sm`, `md`, `lg`).

### Date and time

`hm_date_picker` and `hm_time_picker` are native `<input type="date">` and
`<input type="time">`, as React's `DatePicker` and `TimePicker` are, so they
need no JavaScript. Keyboard users type the date, phones show their own
picker, and the form submits ISO 8601 values (`"2026-12-26"`, `"09:00"`) that
Ecto `:date` and `:time` fields cast as they are.

```heex
<.form for={@form} phx-change="validate" phx-submit="save">
  <.hm_field field={@form[:departs_on]}>
    <.hm_field_label field={@form[:departs_on]}>Departure date</.hm_field_label>
    <.hm_date_picker field={@form[:departs_on]} min={Date.utc_today()} required />
    <.hm_field_error field={@form[:departs_on]} />
  </.hm_field>
  <.hm_field field={@form[:departs_at]}>
    <.hm_field_label field={@form[:departs_at]}>Departure time</.hm_field_label>
    <.hm_time_picker field={@form[:departs_at]} />
    <.hm_field_error field={@form[:departs_at]} />
  </.hm_field>
</.form>
```

- `value`, `min` and `max` take a `Date` or `Time` or a string. Whole-minute
  times render as `"09:00"`, so browsers don't show a seconds field; pass a
  `step` under 60 for seconds.
- The browser won't let users pick a date outside `min` and `max`, and
  blocks submitting a typed one. Validate on the server too.
- Errors show once the field has been used, as with `hm_input`. Both take
  `size` (`sm`, `md`, `lg`).
- Time zones aren't converted: the values are the wall-clock date and time
  the user entered.

### Combobox and MultiSelect

`hm_combobox` and `hm_multi_select` pick from lists too long to send to the
page, such as 20,000 airports: typing sends the query to your LiveView,
which answers with the matching options. They need `harmonium.js` (see
[Interactive components](#interactive-components)) and a form with
`phx-change`.

```heex
<.form for={@form} phx-change="validate" phx-submit="save">
  <.hm_field field={@form[:departure]}>
    <.hm_field_label field={@form[:departure]}>Departure</.hm_field_label>
    <.hm_combobox
      field={@form[:departure]}
      options={@airports}
      selected={@departure}
      on_search="search_airports"
      loading={@airports_loading}
      placeholder="Search airports"
    />
    <.hm_field_error field={@form[:departure]} />
  </.hm_field>
  <.hm_field field={@form[:crew]}>
    <.hm_field_label field={@form[:crew]}>Crew</.hm_field_label>
    <.hm_multi_select
      field={@form[:crew]}
      options={@people}
      selected={@crew}
      on_search="search_crew"
      placeholder="Add crew"
    />
    <.hm_field_error field={@form[:crew]} />
  </.hm_field>
  <.hm_button type="submit">Save</.hm_button>
</.form>
```

```elixir
def mount(_params, _session, socket) do
  {:ok,
   assign(socket,
     form: to_form(Flights.change_flight(%Flight{})),
     airports: [],
     airports_loading: false,
     departure: nil,
     people: [],
     crew: []
   )}
end

# After the user pauses typing, `on_search` gets the query as "value".
def handle_event("search_airports", %{"value" => query}, socket) do
  {:noreply,
   socket
   |> assign(airports_loading: true)
   |> start_async(:airports, fn -> Airports.search(query, limit: 10) end)}
end

def handle_event("search_crew", %{"value" => query}, socket) do
  {:noreply, assign(socket, people: Crew.search(query))}
end

# Choosing or removing an option runs the form's phx-change, like any field.
def handle_event("validate", %{"flight" => params}, socket) do
  {:noreply, assign_flight(socket, params, :validate)}
end

def handle_event("save", %{"flight" => params}, socket) do
  case Flights.create_flight(params) do
    {:ok, flight} -> {:noreply, push_navigate(socket, to: ~p"/flights/#{flight}")}
    {:error, _changeset} -> {:noreply, assign_flight(socket, params, :insert)}
  end
end

def handle_async(:airports, {:ok, airports}, socket) do
  {:noreply, assign(socket, airports: airports, airports_loading: false)}
end

# Keep the chosen options, so their labels show after any re-render, even
# when the latest search results no longer include them.
defp assign_flight(socket, params, action) do
  changeset = Flights.change_flight(%Flight{}, params)
  departure = Ecto.Changeset.get_field(changeset, :departure)
  crew = Ecto.Changeset.get_field(changeset, :crew) || []

  assign(socket,
    form: to_form(changeset, action: action),
    departure: departure && Airports.get(departure),
    crew: Crew.get_all(crew)
  )
end
```

Options (in `options` and `selected`) are `{label, value}` tuples, maps or
keyword lists with `:label` and `:value`, or plain strings. `on_search` can
also be a `Phoenix.LiveView.JS` command, e.g.
`JS.push("search", target: @myself)` in a LiveComponent.

- The text input only searches: it has no `name`, so it isn't submitted and
  typing doesn't run the form's `phx-change`. The chosen value is in a
  hidden input with the field's name; a multi select submits one `name[]`
  per tag, after an empty one, so removing every tag submits `[""]`, which
  `Ecto.Changeset.cast/4` turns into `[]`.
- The input shows the label of the current value, found in `options` or
  `selected`. Pass `selected` so it survives a failed submit or a new
  search; otherwise the value itself shows.
- Errors show once the field has been used, as with `hm_input`.
- `loading` shows "Loading..." (`loading_text`) instead of results; no
  options show "No results" (`empty_text`). `debounce` (default 300 ms) is
  the pause before searching.
- Keyboard: ArrowDown and ArrowUp move through the results, Enter or a click
  chooses (and it is announced), Escape closes and then clears the typed
  text (never the chosen values), Tab closes. A multi select is one Tab
  stop: ArrowLeft at the start of the input moves to the last tag,
  ArrowLeft and ArrowRight move between tags, and Backspace or Delete
  removes the focused tag; Backspace in the empty input removes the last
  tag, and each tag's "Remove …" button removes it.

Without `harmonium.js`, the input shows the chosen label and the form
submits the current value, but you can't search.

### Tables, Pagination and Breadcrumbs

`hm_table`, `hm_pagination` and `hm_breadcrumbs` render React's markup and
need no JavaScript (`harmonium.js` only refines the table's scroll
container, below). `hm_table` follows the `table` in Phoenix's generated
`core_components`, so LiveView streams work: inserting or deleting a row
changes only that row on the page. Pagination links patch the LiveView, so
`handle_params/3` loads the page without a full page load:

```elixir
@per_page 10

def mount(_params, _session, socket), do: {:ok, socket}

def handle_params(params, _uri, socket) do
  total_pages = max(1, ceil(Accounts.count_users() / @per_page))
  page = params |> Map.get("page", "1") |> String.to_integer() |> max(1) |> min(total_pages)

  {:noreply,
   socket
   |> assign(page: page, total_pages: total_pages)
   |> stream(:users, Accounts.list_users(page: page, per_page: @per_page), reset: true)}
end

def handle_event("delete", %{"id" => id}, socket) do
  user = Accounts.get_user!(id)
  {:ok, _} = Accounts.delete_user(user)
  {:noreply, stream_delete(socket, :users, user)}
end
```

```heex
<.hm_breadcrumbs>
  <:item navigate={~p"/requests"}>Supply requests</:item>
  <:item navigate={~p"/requests/#{@request}"}>200 cases of water to KBTR</:item>
  <:item>Flight 3</:item>
</.hm_breadcrumbs>

<.hm_heading level={1} id="users-title">Users</.hm_heading>

<.hm_table
  id="users"
  rows={@streams.users}
  row_navigate={fn {_id, user} -> ~p"/users/#{user}" end}
  aria-labelledby="users-title"
  striped
  hoverable
>
  <:col :let={{_id, user}} label="Name">{user.name}</:col>
  <:col :let={{_id, user}} label="Email">{user.email}</:col>
  <:col :let={{_id, user}} label="Role">{user.role}</:col>
  <:action :let={{_id, user}}>
    <.hm_button
      variant="ghost"
      size="sm"
      phx-click="delete"
      phx-value-id={user.id}
      aria-label={"Delete #{user.name}"}
    >
      Delete
    </.hm_button>
  </:action>
  <:empty>No users yet.</:empty>
</.hm_table>

<.hm_pagination page={@page} total_pages={@total_pages} patch={&~p"/users?page=#{&1}"} />
```

- `hm_table` puts `id` on the `<tbody>` (with `phx-update="stream"` for a
  stream) and other attributes on the `<table>`. Rows get their ids from
  the stream, or from `row_id` for a list. `row_item` maps each row before
  the slots get it.
- Clickable rows: `row_navigate` or `row_patch` (a function from a row to
  a path) turn the first column's content into a link to it, so keyboard
  and screen reader users can open the row, and a click anywhere else in
  the row (outside `action`) follows it too. `row_click`, as in
  `core_components`, takes a function from a row to a `phx-click` event or
  `JS` command; the first column's content becomes a button that runs it.
  Keep other links and buttons out of the first column (put them in
  `action`), so controls aren't nested.
- The `action` slot fills a last column whose header is read only by
  screen readers (`actions_label`, "Actions").
- The `empty` slot shows in a full-width row while there are no rows,
  including after a stream's last row is deleted.
- `responsive` (on by default) scrolls a wide table sideways inside its
  container instead of widening the page. While it overflows, the
  container is a keyboard Tab stop, so it can be scrolled without a mouse,
  and, when the table has an `aria-label` or `aria-labelledby`, a region
  with that name. The server renders it focusable, so scrolling works
  without JavaScript; `harmonium.js` removes the Tab stop while the table
  fits, as React does.
- `hm_pagination` shows at most `max_visible` (5) page numbers, always the
  first and last, with an ellipsis for skipped pages. The current page has
  `aria-current="page"`. "Previous" on the first page and "Next" on the
  last are disabled buttons, which can't be focused. Pages are links from
  `patch`, `navigate` or `href`, each a function from a page number to its
  path; or, with `on_page_change="paginate"`, buttons that send the event
  with `"page"`. `label`, `previous_label` and `next_label` rename them.
- In `hm_breadcrumbs`, every item but the current page is a link
  (`navigate`, `patch` or `href`, plus any other link attribute). The
  current page is the last item unless one sets `current`; it has
  `aria-current="page"` and is not a link. `separator` defaults to `/`.

### File upload

`hm_file_upload` is React's `FileUpload` drop zone for a LiveView upload.
Pass the upload from `allow_upload/3`; the zone renders its
`live_file_input` (with the upload's `accept` and, for `max_entries` over 1,
`multiple`) and takes dropped files. Point a `hm_field_label` at the
upload's `ref`, and name and describe the zone with `aria-labelledby` and
`aria-describedby`:

```heex
<.form for={@form} phx-change="validate" phx-submit="save">
  <.hm_field>
    <.hm_field_label id="attachments-label" for={@uploads.attachments.ref}>
      Attachments
    </.hm_field_label>
    <.hm_file_upload
      upload={@uploads.attachments}
      aria-labelledby="attachments-label"
      aria-describedby="attachments-help"
    />
    <.hm_field_description id="attachments-help">Up to 3 images or PDFs.</.hm_field_description>
  </.hm_field>
  <p :for={entry <- @uploads.attachments.entries}>{entry.client_name}</p>
</.form>
```

With `harmonium.js` the zone is a button that opens the file picker on
click, Enter or Space, and the chosen files are announced; the inner block
replaces the default "Drop files here or click to browse". Without the
script, the native input shows inside the zone. For a controller-rendered
form, leave out `upload` and put an `<input type="file" name="...">` in the
inner block.

## Interactive components

Dialog, drawer, popover, tooltip, toast, menu, combobox, multi select, file
upload and the app shell's phone drawer need a little browser behavior: focus
management, Escape and outside-click dismissal, keyboard navigation,
positioning that keeps popups on screen, toast timers and server search. It ships in this package as one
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

Loading it twice is harmless. It defines custom elements, which the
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
| `<hm-menu>` | `hm_menu` | Menu button pattern: Enter, Space or ArrowDown open on the first item (ArrowUp on the last); arrow keys wrap, Home/End, typeahead, disabled items skipped; Enter or Space clicks the item (so `phx-click` and links run) and closes; Escape or an outside click close and return focus to the trigger, Tab closes and moves on; positioned like the popover |
| `<hm-combobox>`, `<hm-multi-select>` | `hm_combobox`, `hm_multi_select` | Typing sends the query to `on_search` after `debounce` ms (waiting for LiveView's reply before sending the next one) and opens the results below the input, at its width, flipping and staying on screen; WAI-ARIA combobox: ArrowDown/ArrowUp move the highlight (`aria-activedescendant`, `data-highlighted`), Enter or a click chooses, fills the hidden input(s) and fires the form's `phx-change`, and the choice is announced; Escape closes, then clears the typed text (never the selection); Tab and an outside click close; multi select adds and removes tags, arrow keys move between tags, Backspace or Delete removes one |
| `<hm-scroll-region>` | `hm_table` (`responsive`) | Keeps the scroll container a Tab stop (and a named region) only while the table overflows, watching it resize, as React's `Table` does |
| `<hm-tabs>` | `hm_tabs` | The tabs are one Tab stop; the arrow keys, Home and End move between them, and Enter, Space or a click chooses one |
| `<hm-file-upload>` | `hm_file_upload` | As React's `FileUpload`: hides the file input and makes the drop zone a button (`role="button"`, a Tab stop unless disabled) that opens the file picker on click, Enter or Space; sets `data-drag-active` while files are dragged over it; announces the chosen or dropped files (`selected_text`). Drops go to the LiveView upload, or into the input without one |
| `<hm-app-shell>` | `hm_app_shell` | Below 768px the menu button opens the sidebar as a modal drawer (`role="dialog"`, named "Navigation" unless you give it an `aria-label`): focus moves in and stays, page scroll locks, a collapsed sidebar shows its labels; its close button, Escape, a backdrop click, choosing a sidebar item or widening past 768px close it and return focus to the menu button |
| `<hm-sidebar>` | `hm_sidebar` | While `collapsed`, gives each item its label as a tooltip (`title`) |

Whether a dialog or drawer is open stays with the server: Escape and an
outside click run `on_close` once, and it closes when `open` turns false. When
several are open, only the top one gets them, and an Escape that closes a
popover or tooltip in a dialog doesn't also close the dialog. A `JS` command in
`on_close` needs an explicit `to` for its target.

The open state the script sets (`hidden`, `aria-expanded`, `data-side`, the
popup's position, the drawer's `data-open`, the highlighted option) is kept across LiveView
re-renders with `phx-mounted={JS.ignore_attributes(...)}`, which needs
LiveView 1.1 or later; an open popover, menu or drawer stays open and keeps
focus when the page around it updates. Following a sidebar item closes the
drawer, and a page LiveView navigates to starts with it closed. On wider
screens the layout is plain CSS, so nothing shifts when the script loads.

Without the script, everything else still works: the other components are
plain HTML and CSS. Dialogs and drawers still render, but only your own
buttons close them, and focus isn't managed. Toasts still show and dismiss from
their button, but don't time out. Popovers, tooltips and dropdown menus stay
closed, comboboxes and multi selects can't search (they still show and submit
their value), on phones the app shell's sidebar stays hidden, and a responsive
table's scroll container stays a Tab stop even when the table fits. A file
upload shows the native file input inside its drop zone (LiveView still takes
files dropped on the zone).

See the `Harmonium.Components` docs for the full list of components and
attributes.

## Theming

Harmonium is themed with CSS custom properties (`--harmonium-*`), so there's
nothing to compile and no Harmonium file to edit. Put your overrides in
`assets/css/app.css`, after the `@import` of `harmonium.css`; the app.css
the installer writes already has that order. Which components each token
reaches, the contrast to check and the dark theme's values are in
[Theming](https://github.com/revelrylabs/harmonium#theming) in the main
README, and every token with its default is in
[TOKENS.md](https://github.com/revelrylabs/harmonium/blob/main/TOKENS.md).

### Brand color

For a brand color of `#0B6E4F`, add this to `assets/css/app.css`, below the
`@import`s (`dark.css` uses the same `[data-theme="dark"]` selector, so the
later one wins):

```css
:root {
  --harmonium-color-brand-primary: #0B6E4F;
}

[data-theme="dark"] {
  --harmonium-color-text-accent: #4FD1A5;
  --harmonium-color-focus-ring: #4FD1A5;
}
```

The `:root` line recolors primary buttons and badges, links (the installer's
app.css colors `a` with `--harmonium-color-text-accent`, which follows the
brand color), focus rings (`--harmonium-color-focus-ring` follows it too),
the active sidebar item, selected tabs, checked controls, info alerts,
primary tags and progress bars. Hover and pressed shades are computed from
it.

Dark mode needs its own text and focus colors. `dark.css` sets
`--harmonium-color-text-accent` and `--harmonium-color-focus-ring` to a
light blue, so without the second rule links, the active nav item and focus
rings stay blue; and `#0B6E4F` itself is too dark to read, or to see as a
focus ring, on dark surfaces. So dark mode uses a lighter shade of the brand
for both. The fills stay `#0B6E4F`, with white labels:

| Pair (WCAG AA) | Contrast |
|----------------|----------|
| White label on `#0B6E4F` (buttons, badges, current page) | 6.25:1 (7.27:1 hovered), passes 4.5:1 |
| `#0B6E4F` text on white (`bg`, `surface`) | 6.25:1, passes 4.5:1 |
| `#0B6E4F` text on its 10% and 12% tints (active nav, info alert, primary tag) | 5.42:1 and 5.26:1, pass 4.5:1 |
| `#0B6E4F` focus ring on white | 6.25:1, passes 3:1 |
| Dark mode, `#0B6E4F` as text on `#141414` (why `text-accent` is set) | 2.95:1, **fails** 4.5:1 |
| Dark mode, `#0B6E4F` focus ring on `#1c1c1c` (why `focus-ring` is set) | 2.72:1, **fails** 3:1 |
| Dark mode, `#4FD1A5` text on `#141414`, `#1c1c1c`, `#262626` | 9.65:1, 8.92:1, 7.92:1, pass 4.5:1 |
| Dark mode, `#4FD1A5` text on the 12% brand tint over `#262626` | 7.27:1, passes 4.5:1 |
| Dark mode, `#4FD1A5` focus ring on every dark surface (`#141414` to `#3b3b3b`) | 9.65:1 to 5.87:1, passes 3:1 |

For your own brand color, check the same pairs: the label color
(`--harmonium-color-on-primary`, white by default) on the brand color, and
the brand color as text on the backgrounds and on its tint, at 4.5:1; the
focus ring against the backgrounds, at 3:1. Then the same in dark mode, with
the values you set there. If white on your brand color is under 4.5:1, set
`--harmonium-color-on-primary` to a dark color.

Checked checkboxes and switches keep the `#0B6E4F` fill in dark mode; their
white checkmark and thumb (6.25:1) show the state. For brighter fills there,
also set a lighter `--harmonium-color-brand-primary` in `[data-theme="dark"]`
with a dark `--harmonium-color-on-primary` (`#141414` on `#4FD1A5` is
9.65:1).

### Font

Harmonium doesn't load fonts. Its default font list starts with Inter, so
serving Inter is enough to use it; to use another font, also set
`--harmonium-font-family-sans`. To serve Inter from your app, download
`InterVariable.woff2` (and `InterVariable-Italic.woff2`) from
[rsms.me/inter](https://rsms.me/inter/) into `priv/static/fonts/` (Phoenix
serves `fonts/`, and esbuild leaves `/fonts/` URLs alone), then in
`assets/css/app.css`:

```css
@font-face {
  font-family: "Inter";
  font-style: normal;
  font-weight: 100 900;
  font-display: swap;
  src: url("/fonts/InterVariable.woff2") format("woff2");
}

@font-face {
  font-family: "Inter";
  font-style: italic;
  font-weight: 100 900;
  font-display: swap;
  src: url("/fonts/InterVariable-Italic.woff2") format("woff2");
}

:root {
  --harmonium-font-family-sans: "Inter", system-ui, sans-serif;
  --harmonium-font-family-mono: "JetBrains Mono", ui-monospace, monospace;
}
```

`@font-face` rules go after the `@import` lines. Every component uses
`--harmonium-font-family-sans`, directly or through the page font (the
installer's app.css sets `body` to it). No component uses
`--harmonium-font-family-mono`; it's there for your own code samples. A
hosted font service (a `<link>` in `root.html.heex`) works too, but it
sends every visitor's IP address to that service and adds a connection
before text can render.

### Dark mode

Harmonium doesn't turn on dark mode by itself: `harmonium.css` has the light
theme only. The dark theme is `dark.css`, imported after it in your `app.css`
(the installer does this; without the installer, add
`@import "../../deps/harmonium/priv/static/dark.css";`), and it applies when
`<html>` has `data-theme="dark"`.

In an app the installer set up, the System / Light / Dark toggle in the
header (`theme_toggle` in `layouts.ex`) sets that attribute through the
script Phoenix puts in `root.html.heex`. That script runs in `<head>`,
before the page is drawn, so there's no flash of the wrong theme. With
System selected, the default, it sets `data-theme` from the operating
system's setting (`prefers-color-scheme`) and follows it when it changes;
choosing Light or Dark is saved in `localStorage`.

Phoenix 1.8.0 to 1.8.7 generate an older script that removes `data-theme`
for System, so System would always show the light theme; the installer
replaces its `setTheme` with the one below. If you set Harmonium up by hand
in such an app, or the installer lists the script for you to change by hand,
replace `setTheme` in `root.html.heex` with:

```js
const setTheme = (theme) => {
  if (theme === "system") {
    localStorage.removeItem("phx:theme");
    const dark = matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    document.documentElement.setAttribute("data-theme-source", "system");
  } else {
    localStorage.setItem("phx:theme", theme);
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.setAttribute("data-theme-source", "user");
  }
};
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
  if (document.documentElement.getAttribute("data-theme-source") === "system") {
    setTheme("system");
  }
});
```

### Upgrades

Overrides of `--harmonium-*` properties keep working across releases: the
names are stable within a major version, and a major release that removes
or renames one says so in the changelog and in
[MIGRATION.md](https://github.com/revelrylabs/harmonium/blob/main/MIGRATION.md).
Default values can change in any release, and the
[changelog](https://github.com/revelrylabs/harmonium/blob/main/packages/harmonium/CHANGELOG.md)
says when they do. Light and dark values both update with the package,
because `app.css` imports them.

## Component coverage

Which of the React package's components have an Elixir version, generated
from both packages. A component without one is listed with the reason.

<!-- generated:parity -->
37 of the 51 React components have an Elixir version, and 3 have one for some of their parts. 6 more work in HEEx with their `hm-*` classes from `harmonium.css`, and 5 need behavior that only the React version has so far.

- **Elixir**: `hm_*` function components render it.
- **Partial**: function components render some of it; write the other parts as markup with their `hm-*` classes, as in its example.
- **CSS only**: no function component yet; write the markup with its `hm-*` classes and `data-*` attributes.
- **Neither**: its classes need behavior (keyboard, dragging, open and close) that only the React component has.

| Component | Status | Function components, or why not |
|-----------|--------|---------------------------------|
| Stack | Elixir | `hm_stack` |
| Group | Elixir | `hm_group` |
| Grid | CSS only | Not ported yet. Classes: `hm-grid`, `hm-grid-col` |
| Separator | Elixir | `hm_separator` |
| Container | CSS only | Not ported yet. Classes: `hm-container` |
| AppShell | Elixir | `hm_app_shell`, `hm_app_shell_footer`, `hm_app_shell_header`, `hm_app_shell_main`, `hm_app_shell_menu_button`, `hm_app_shell_sidebar` |
| Sidebar | Elixir | `hm_sidebar`, `hm_sidebar_item`, `hm_sidebar_section` |
| Show | CSS only | Not ported yet. Classes: `hm-show` |
| Typography | Elixir | `hm_heading`, `hm_text` |
| Field | Elixir | `hm_field`, `hm_field_description`, `hm_field_error`, `hm_field_label` |
| Input | Elixir | `hm_input` |
| Textarea | Elixir | `hm_textarea` |
| Select | Elixir | `hm_select` |
| Checkbox | Elixir | `hm_checkbox` |
| Radio | Elixir | `hm_radio`, `hm_radio_group` |
| Switch | Elixir | `hm_switch` |
| Slider | Neither | Not ported yet: it needs a native range input, or dragging and keyboard behavior in harmonium.js |
| NumberInput | Neither | Not ported yet: the stepper buttons need behavior in harmonium.js |
| Combobox | Elixir | `hm_combobox` |
| DatePicker | Elixir | `hm_date_picker` |
| TimePicker | Elixir | `hm_time_picker` |
| FileUpload | Partial | `hm_file_upload`, `hm_file_upload_placeholder`. As markup: `hm-file-upload-icon` |
| MultiSelect | Elixir | `hm_multi_select` |
| Button | Elixir | `hm_button` |
| ToggleGroup | Neither | Not ported yet: the pressed state and arrow keys need behavior in harmonium.js |
| Card | Elixir | `hm_card`, `hm_card_body`, `hm_card_footer`, `hm_card_header` |
| Badge | Elixir | `hm_badge` |
| Alert | Elixir | `hm_alert` |
| Progress | Elixir | `hm_progress` |
| Spinner | Elixir | `hm_spinner` |
| Avatar | CSS only | Not ported yet. Classes: `hm-avatar`, `hm-avatar-fallback`, `hm-avatar-image` |
| Skeleton | Elixir | `hm_skeleton` |
| Tag | CSS only | Not ported yet. Classes: `hm-tag`, `hm-tag-icon`, `hm-tag-label`, `hm-tag-remove` |
| EmptyState | Elixir | `hm_empty_state`, `hm_empty_state_action`, `hm_empty_state_description`, `hm_empty_state_icon`, `hm_empty_state_title` |
| Stat | Partial | `hm_stat`, `hm_stat_label`, `hm_stat_value`. As markup: `hm-stat-change`, `hm-stat-header` |
| Tabs | Elixir | `hm_tabs`, `hm_tabs_content`, `hm_tabs_list`, `hm_tabs_trigger` |
| Accordion | Neither | Not ported yet: opening and closing need behavior in harmonium.js (or native details elements) |
| Breadcrumbs | Elixir | `hm_breadcrumbs` |
| Pagination | Elixir | `hm_pagination` |
| TopBar | Elixir | `hm_top_bar`, `hm_top_bar_section` |
| Table | Elixir | `hm_table` |
| DataGrid | Partial | `hm_data_grid`, `hm_data_grid_wrapper`. As markup: `hm-data-grid-body`, `hm-data-grid-cell`, `hm-data-grid-head`, `hm-data-grid-header-cell`, `hm-data-grid-row` |
| Dialog | Elixir | `hm_dialog`, `hm_dialog_body`, `hm_dialog_footer`, `hm_dialog_header` |
| Drawer | Elixir | `hm_drawer` |
| Tooltip | Elixir | `hm_tooltip` |
| Popover | Elixir | `hm_popover` |
| Menu | Elixir | `hm_menu`, `hm_menu_item`, `hm_menu_label`, `hm_menu_separator` |
| CommandPalette | Neither | Not ported yet: filtering and keyboard navigation need behavior in harmonium.js |
| Toast | Elixir | `hm_toast`, `hm_toast_container` |
| Stepper | Elixir | `hm_stepper`, `hm_stepper_connector`, `hm_stepper_step` |
| PricingTable | CSS only | Not ported yet. Classes: `hm-pricing-table`, `hm-pricing-table-amount`, `hm-pricing-table-card`, `hm-pricing-table-card-footer`, `hm-pricing-table-card-header`, `hm-pricing-table-card-price`, `hm-pricing-table-feature`, `hm-pricing-table-feature-check`, `hm-pricing-table-features`, `hm-pricing-table-period` |
<!-- /generated:parity -->

## Class Reference

Every class in `harmonium.css`, for writing markup by hand.

<!-- generated:classes -->
| Component | CSS classes | Data attributes and custom properties |
|-----------|-------------|---------------------------------------|
| Stack | `hm-stack` | `data-align`, `data-direction`, `data-gap`, `data-justify`, `data-wrap` on `hm-stack`. Per breakpoint: `data-align-{sm,md,lg,xl}`, `data-direction-{sm,md,lg,xl}`, `data-gap-{sm,md,lg,xl}`, `data-justify-{sm,md,lg,xl}`, `data-wrap-{sm,md,lg,xl}` |
| Group | `hm-group` | `data-align`, `data-gap`, `data-grow`, `data-justify`, `data-wrap` on `hm-group`. Per breakpoint: `data-align-{sm,md,lg,xl}`, `data-gap-{sm,md,lg,xl}`, `data-grow-{sm,md,lg,xl}`, `data-justify-{sm,md,lg,xl}`, `data-wrap-{sm,md,lg,xl}` |
| Grid | `hm-grid`, `hm-grid-col` | `data-align`, `data-gap`, `data-responsive-columns` on `hm-grid`; `data-responsive-span` on `hm-grid-col`. Per breakpoint: `data-align-{sm,md,lg,xl}`, `data-gap-{sm,md,lg,xl}`. Set inline: `--col-span`, `--col-span-lg`, `--col-span-md`, `--col-span-sm`, `--col-span-xl`, `--grid-columns`, `--grid-columns-lg`, `--grid-columns-md`, `--grid-columns-sm`, `--grid-columns-xl` |
| Separator | `hm-separator` | `data-orientation`, `data-spacing` on `hm-separator` |
| Container | `hm-container` | `data-padding`, `data-size` on `hm-container`. Per breakpoint: `data-padding-{sm,md,lg,xl}`, `data-size-{sm,md,lg,xl}` |
| AppShell | `hm-app-shell`, `hm-app-shell-backdrop`, `hm-app-shell-close-button`, `hm-app-shell-footer`, `hm-app-shell-header`, `hm-app-shell-main`, `hm-app-shell-menu-button`, `hm-app-shell-sidebar` | `data-sidebar-collapsed`, `data-sidebar-open` on `hm-app-shell`; `data-ending-style`, `data-open`, `data-starting-style` on `hm-app-shell-backdrop`, `hm-app-shell-sidebar` |
| Sidebar | `hm-sidebar`, `hm-sidebar-item`, `hm-sidebar-item-icon`, `hm-sidebar-item-label`, `hm-sidebar-section`, `hm-sidebar-section-label` | `data-collapsed`, `data-width` on `hm-sidebar`; `data-active` on `hm-sidebar-item` |
| Show | `hm-show` | `data-above`, `data-below` on `hm-show` |
| Typography | `hm-typography-heading`, `hm-typography-text` | `data-size` on `hm-typography-heading`, `hm-typography-text`; `data-color`, `data-truncate`, `data-weight` on `hm-typography-text` |
| Field | `hm-field`, `hm-field-description`, `hm-field-error`, `hm-field-label` | `data-error` on `hm-field` |
| Input | `hm-input` | `data-size` on `hm-input` |
| Textarea | `hm-textarea` | — |
| Select | `hm-select` | `data-size` on `hm-select` |
| Checkbox | `hm-checkbox`, `hm-checkbox-indicator`, `hm-checkbox-input`, `hm-checkbox-label` | `data-checked`, `data-disabled` on `hm-checkbox-indicator` |
| Radio | `hm-radio`, `hm-radio-group`, `hm-radio-indicator`, `hm-radio-input`, `hm-radio-label`, `hm-radio-legend`, `hm-radio-options` | `data-checked`, `data-disabled` on `hm-radio-indicator` |
| Switch | `hm-switch`, `hm-switch-input`, `hm-switch-label`, `hm-switch-thumb`, `hm-switch-track` | `data-size` on `hm-switch`; `data-checked`, `data-disabled` on `hm-switch-track` |
| Slider | `hm-slider`, `hm-slider-control`, `hm-slider-input`, `hm-slider-thumb`, `hm-slider-track`, `hm-slider-value` | `data-disabled`, `data-size` on `hm-slider` |
| NumberInput | `hm-number-input`, `hm-number-input-button`, `hm-number-input-input` | `data-size` on `hm-number-input` |
| Combobox | `hm-combobox`, `hm-combobox-empty`, `hm-combobox-input`, `hm-combobox-list`, `hm-combobox-option`, `hm-combobox-popup`, `hm-combobox-positioner` | `data-highlighted`, `data-selected` on `hm-combobox-option`; `data-empty` on `hm-combobox-positioner` |
| DatePicker | `hm-date-picker` | `data-size` on `hm-date-picker` |
| TimePicker | `hm-time-picker` | `data-size` on `hm-time-picker` |
| FileUpload | `hm-file-upload`, `hm-file-upload-icon`, `hm-file-upload-input`, `hm-file-upload-placeholder` | `data-disabled`, `data-drag-active` on `hm-file-upload` |
| MultiSelect | `hm-multi-select`, `hm-multi-select-control`, `hm-multi-select-empty`, `hm-multi-select-input`, `hm-multi-select-list`, `hm-multi-select-option`, `hm-multi-select-popup`, `hm-multi-select-positioner`, `hm-multi-select-tag`, `hm-multi-select-tag-remove` | `data-disabled` on `hm-multi-select`; `data-highlighted` on `hm-multi-select-option`; `data-empty` on `hm-multi-select-positioner` |
| Button | `hm-button` | `data-expanded`, `data-size`, `data-variant` on `hm-button` |
| ToggleGroup | `hm-toggle-group`, `hm-toggle-group-item` | `data-size` on `hm-toggle-group`; `data-pressed`, `data-state` on `hm-toggle-group-item` |
| Card | `hm-card`, `hm-card-body`, `hm-card-footer`, `hm-card-header` | `data-padding`, `data-variant` on `hm-card` |
| Badge | `hm-badge` | `data-size`, `data-variant` on `hm-badge` |
| Alert | `hm-alert`, `hm-alert-content`, `hm-alert-dismiss` | `data-variant` on `hm-alert` |
| Progress | `hm-progress`, `hm-progress-bar`, `hm-progress-label` | `data-size`, `data-variant` on `hm-progress` |
| Spinner | `hm-spinner`, `hm-spinner-circle` | `data-size` on `hm-spinner` |
| Avatar | `hm-avatar`, `hm-avatar-fallback`, `hm-avatar-image` | `data-size` on `hm-avatar` |
| Skeleton | `hm-skeleton` | `data-variant` on `hm-skeleton` |
| Tag | `hm-tag`, `hm-tag-icon`, `hm-tag-label`, `hm-tag-remove` | `data-size`, `data-variant` on `hm-tag` |
| EmptyState | `hm-empty-state`, `hm-empty-state-action`, `hm-empty-state-description`, `hm-empty-state-icon`, `hm-empty-state-title` | `data-size` on `hm-empty-state` |
| Stat | `hm-stat`, `hm-stat-change`, `hm-stat-header`, `hm-stat-icon`, `hm-stat-label`, `hm-stat-value` | `data-trend` on `hm-stat-change` |
| Tabs | `hm-tabs`, `hm-tabs-content`, `hm-tabs-list`, `hm-tabs-trigger` | `data-active`, `data-state` on `hm-tabs-trigger` |
| Accordion | `hm-accordion`, `hm-accordion-chevron`, `hm-accordion-content`, `hm-accordion-header`, `hm-accordion-item`, `hm-accordion-trigger` | `data-state` on `hm-accordion-chevron`; `data-panel-open` on `hm-accordion-trigger` |
| Breadcrumbs | `hm-breadcrumbs`, `hm-breadcrumbs-active`, `hm-breadcrumbs-item`, `hm-breadcrumbs-link`, `hm-breadcrumbs-list`, `hm-breadcrumbs-separator` | — |
| Pagination | `hm-pagination`, `hm-pagination-button`, `hm-pagination-ellipsis` | `data-active` on `hm-pagination-button` |
| TopBar | `hm-top-bar`, `hm-top-bar-inner`, `hm-top-bar-section` | `data-fixed` on `hm-top-bar`; `data-align` on `hm-top-bar-section` |
| Table | `hm-table`, `hm-table-body`, `hm-table-cell`, `hm-table-empty`, `hm-table-head`, `hm-table-header-cell`, `hm-table-responsive`, `hm-table-row`, `hm-table-row-link`, `hm-table-visually-hidden` | `data-hoverable`, `data-striped` on `hm-table`; `data-clickable` on `hm-table-row` |
| DataGrid | `hm-data-grid`, `hm-data-grid-body`, `hm-data-grid-cell`, `hm-data-grid-head`, `hm-data-grid-header-cell`, `hm-data-grid-row`, `hm-data-grid-sort-button`, `hm-data-grid-sort-icon`, `hm-data-grid-wrapper` | `data-hoverable`, `data-striped` on `hm-data-grid` |
| Dialog | `hm-dialog`, `hm-dialog-body`, `hm-dialog-footer`, `hm-dialog-header`, `hm-dialog-overlay` | `data-size` on `hm-dialog` |
| Drawer | `hm-drawer`, `hm-drawer-overlay` | `data-side`, `data-size` on `hm-drawer` |
| Tooltip | `hm-tooltip`, `hm-tooltip-content`, `hm-tooltip-positioner` | `data-side` on `hm-tooltip-content` |
| Popover | `hm-popover`, `hm-popover-content`, `hm-popover-positioner`, `hm-popover-trigger` | `data-side` on `hm-popover-content` |
| Menu | `hm-menu`, `hm-menu-item`, `hm-menu-label`, `hm-menu-positioner`, `hm-menu-separator` | `data-side` on `hm-menu`; `data-disabled`, `data-highlighted`, `data-variant` on `hm-menu-item` |
| CommandPalette | `hm-command-palette`, `hm-command-palette-empty`, `hm-command-palette-group-label`, `hm-command-palette-input`, `hm-command-palette-item`, `hm-command-palette-list`, `hm-command-palette-overlay` | `data-highlighted` on `hm-command-palette-item` |
| Toast | `hm-toast-container`, `hm-toast-dismiss`, `hm-toast-message`, `hm-toast-toast` | `data-position` on `hm-toast-container`; `data-ending-style`, `data-starting-style`, `data-swipe-direction`, `data-swiping`, `data-variant` on `hm-toast-toast` |
| Stepper | `hm-stepper`, `hm-stepper-connector`, `hm-stepper-content`, `hm-stepper-description`, `hm-stepper-indicator`, `hm-stepper-label`, `hm-stepper-step` | `data-orientation` on `hm-stepper`; `data-state` on `hm-stepper-connector`, `hm-stepper-indicator` |
| PricingTable | `hm-pricing-table`, `hm-pricing-table-amount`, `hm-pricing-table-card`, `hm-pricing-table-card-footer`, `hm-pricing-table-card-header`, `hm-pricing-table-card-price`, `hm-pricing-table-feature`, `hm-pricing-table-feature-check`, `hm-pricing-table-features`, `hm-pricing-table-period` | `data-featured` on `hm-pricing-table-card`; `data-included` on `hm-pricing-table-feature`. Set inline: `--pricing-columns` |
<!-- /generated:classes -->

## License

MIT — [Revelry Labs](https://revelry.co)
