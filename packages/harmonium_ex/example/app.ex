# The example app: one LiveView showing every Harmonium function component.
# example.exs installs the dependencies, loads this file and starts it.

defmodule Example.ErrorHTML do
  def render(template, _assigns), do: Phoenix.Controller.status_message_from_template(template)
end

defmodule Example.Signup do
  @moduledoc "The form's data: an embedded schema validated with a changeset, as in a real app."
  use Ecto.Schema
  import Ecto.Changeset

  @primary_key false
  embedded_schema do
    field(:name, :string)
    field(:email, :string)
    field(:role, :string)
    field(:base, :string)
    field(:crew, {:array, :string}, default: [])
    field(:contact, :string)
    field(:starts_on, :date)
    field(:starts_at, :time)
    field(:notes, :string)
    field(:sms, :boolean, default: false)
    field(:terms, :boolean, default: false)
  end

  @roles [{"Pilot", "pilot"}, {"Dispatcher", "dispatcher"}, {"Volunteer", "volunteer"}]
  @contacts [{"Email", "email"}, {"Phone", "phone"}, {"Text message", "text"}]
  def roles, do: @roles
  def contacts, do: @contacts

  def changeset(signup \\ %__MODULE__{}, params) do
    signup
    |> cast(params, __schema__(:fields))
    |> validate_required([:name, :email, :role, :base, :contact, :starts_on])
    |> validate_format(:email, ~r/^[^\s@]+@[^\s@]+$/, message: "must be an email address")
    |> validate_length(:name, min: 2)
    |> validate_crew()
    |> validate_length(:notes, max: 200)
    |> validate_inclusion(:role, Enum.map(@roles, &elem(&1, 1)))
    |> validate_change(:starts_on, fn :starts_on, date ->
      if Date.compare(date, Date.utc_today()) == :lt,
        do: [starts_on: "can't be in the past"],
        else: []
    end)
    |> validate_acceptance(:terms)
  end

  # validate_length/3 only checks a changed field, and crew starts empty.
  defp validate_crew(changeset) do
    if get_field(changeset, :crew) == [],
      do: add_error(changeset, :crew, "add at least one person"),
      else: changeset
  end
end

defmodule Example.Directory do
  @moduledoc "Search results for the combobox and the multi select."
  @airports [
    {"KLFT – Lafayette Regional", "KLFT"},
    {"KMSY – Louis Armstrong New Orleans", "KMSY"},
    {"KBTR – Baton Rouge Metropolitan", "KBTR"},
    {"KLCH – Lake Charles Regional", "KLCH"},
    {"KIAH – Houston Intercontinental", "KIAH"},
    {"KSHV – Shreveport Regional", "KSHV"}
  ]
  @people [
    {"Marcus Guidry", "marcus"},
    {"Dana Broussard", "dana"},
    {"Remy Thibodeaux", "remy"},
    {"Claire Hebert", "claire"},
    {"Andre Landry", "andre"}
  ]

  def search_airports(query), do: search(@airports, query)
  def search_people(query), do: search(@people, query)
  def airport(code), do: Enum.find(@airports, &(elem(&1, 1) == code))
  def people(values), do: Enum.filter(@people, &(elem(&1, 1) in values))

  defp search(_options, ""), do: []

  defp search(options, query) do
    query = String.downcase(query)
    Enum.filter(options, fn {label, _} -> String.contains?(String.downcase(label), query) end)
  end
end

defmodule Example.Layouts do
  use Phoenix.Component

  # The dark theme's token overrides, shared with the React docs.
  @dark_mode File.read!(Path.expand("../../harmonium/scripts/llm-docs/dark-mode.css", __DIR__))

  def root(assigns) do
    assigns = assign(assigns, :dark_mode, @dark_mode)

    ~H"""
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="csrf-token" content={Phoenix.Controller.get_csrf_token()} />
        <title>Harmonium for Phoenix</title>
        <script>
          if (localStorage.getItem("theme") === "dark") document.documentElement.dataset.theme = "dark"
        </script>
        <link rel="stylesheet" href="/harmonium/harmonium.css" />
        <style>
          <%= Phoenix.HTML.raw(@dark_mode) %>
        </style>
        <style>
          body {
            margin: 0;
            font-family: var(--harmonium-font-family-sans);
            background: var(--harmonium-color-bg);
            color: var(--harmonium-color-text);
          }
          .example-section { scroll-margin-top: 80px; }
          .example-demo { padding-block: var(--harmonium-spacing-md); }
        </style>
        <script src="/phoenix/phoenix.min.js">
        </script>
        <script src="/phoenix_live_view/phoenix_live_view.min.js">
        </script>
        <script type="module" src="/harmonium/harmonium.js">
        </script>
        <script>
          window.addEventListener("example:toggle-theme", (event) => {
            const dark = document.documentElement.dataset.theme !== "dark"
            if (dark) document.documentElement.dataset.theme = "dark"
            else delete document.documentElement.dataset.theme
            localStorage.setItem("theme", dark ? "dark" : "light")
            event.target.setAttribute("aria-pressed", String(dark))
          })
          window.addEventListener("phx:page-loading-stop", () => {
            const dark = document.documentElement.dataset.theme === "dark"
            document.getElementById("theme-toggle")?.setAttribute("aria-pressed", String(dark))
          })
          window.addEventListener("DOMContentLoaded", () => {
            const csrfToken = document.querySelector("meta[name='csrf-token']").content
            const liveSocket = new LiveView.LiveSocket("/live", Phoenix.Socket, {params: {_csrf_token: csrfToken}})
            liveSocket.connect()
          })
        </script>
      </head>
      <body>
        {@inner_content}
      </body>
    </html>
    """
  end
end

defmodule Example.ComponentsLive do
  use Phoenix.LiveView
  use Harmonium.Components
  alias Example.{Directory, Signup}
  alias Phoenix.LiveView.JS

  @sections [
    {"actions", "Actions and layout"},
    {"forms", "Form with live validation"},
    {"feedback", "Feedback"},
    {"overlays", "Overlays and menus"},
    {"navigation", "Navigation"},
    {"data", "Data and content"}
  ]

  @users for {name, role} <- [
               {"Alice Johnson", "Admin"},
               {"Bob Smith", "Editor"},
               {"Carol Williams", "Viewer"},
               {"Dan Brown", "Editor"}
             ],
             do: %{
               id: String.downcase(hd(String.split(name))),
               name: name,
               email: String.downcase(hd(String.split(name))) <> "@example.com",
               role: role
             }

  def mount(_params, _session, socket) do
    {:ok,
     socket
     |> assign(
       sections: @sections,
       users: @users,
       airports: [],
       people: [],
       saved: nil,
       dialog: false,
       drawer: false,
       tab: "account",
       page: 1,
       step: 1,
       last_action: nil
     )
     |> assign_signup(%{}, nil)
     |> allow_upload(:attachments, accept: ~w(.png .jpg .jpeg .pdf), max_entries: 3)}
  end

  # The combobox and multi select send what's typed, as "value".
  def handle_event("search_airports", %{"value" => query}, socket),
    do: {:noreply, assign(socket, airports: Directory.search_airports(query))}

  def handle_event("search_people", %{"value" => query}, socket),
    do: {:noreply, assign(socket, people: Directory.search_people(query))}

  def handle_event("validate", %{"signup" => params}, socket),
    do: {:noreply, assign_signup(socket, params, :validate)}

  def handle_event("save", %{"signup" => params}, socket) do
    case Ecto.Changeset.apply_action(Signup.changeset(params), :insert) do
      {:ok, signup} ->
        files =
          consume_uploaded_entries(socket, :attachments, fn _meta, entry ->
            {:ok, entry.client_name}
          end)

        {:noreply,
         socket
         |> assign_signup(%{}, nil)
         |> assign(saved: {signup, files})
         |> put_flash(:info, "Saved #{signup.name}'s signup.")}

      {:error, _changeset} ->
        {:noreply, assign_signup(socket, params, :insert)}
    end
  end

  def handle_event("cancel_upload", %{"ref" => ref}, socket),
    do: {:noreply, cancel_upload(socket, :attachments, ref)}

  def handle_event("open", %{"overlay" => overlay}, socket),
    do: {:noreply, assign(socket, String.to_existing_atom(overlay), true)}

  def handle_event("close", %{"overlay" => overlay}, socket),
    do: {:noreply, assign(socket, String.to_existing_atom(overlay), false)}

  def handle_event("select_tab", %{"tab" => tab}, socket),
    do: {:noreply, assign(socket, tab: tab)}

  def handle_event("paginate", %{"page" => page}, socket),
    do: {:noreply, assign(socket, page: String.to_integer(page))}

  def handle_event("step", %{"to" => step}, socket),
    do: {:noreply, assign(socket, step: String.to_integer(step))}

  def handle_event("action", %{"name" => name}, socket),
    do: {:noreply, assign(socket, last_action: name)}

  # Keeps the chosen airport and people, so their labels show whatever the
  # latest search returned.
  defp assign_signup(socket, params, action) do
    assign(socket,
      form: to_form(Signup.changeset(params), action: action),
      base: params["base"] && Directory.airport(params["base"]),
      crew: Directory.people(List.wrap(params["crew"]))
    )
  end

  def render(assigns) do
    ~H"""
    <.hm_app_shell>
      <.hm_app_shell_header>
        <.hm_top_bar as="div">
          <.hm_top_bar_section>
            <.hm_app_shell_menu_button />
            <strong>Harmonium for Phoenix</strong>
          </.hm_top_bar_section>
          <.hm_top_bar_section align="right">
            <.hm_button
              id="theme-toggle"
              variant="ghost"
              size="sm"
              aria-pressed="false"
              phx-click={JS.dispatch("example:toggle-theme")}
              phx-mounted={JS.ignore_attributes(["aria-pressed"])}
            >
              Dark theme
            </.hm_button>
            <.hm_menu id="account-menu">
              <:trigger variant="ghost" size="sm">Account</:trigger>
              <.hm_menu_label>Signed in as Dana</.hm_menu_label>
              <.hm_menu_item phx-click="action" phx-value-name="profile">Profile</.hm_menu_item>
              <.hm_menu_separator />
              <.hm_menu_item variant="danger" phx-click="action" phx-value-name="sign out">
                Sign out
              </.hm_menu_item>
            </.hm_menu>
          </.hm_top_bar_section>
        </.hm_top_bar>
      </.hm_app_shell_header>
      <.hm_app_shell_sidebar>
        <.hm_sidebar aria-label="Sections">
          <.hm_sidebar_section label="Components">
            <.hm_sidebar_item :for={{id, title} <- @sections} href={"##{id}"}>
              {title}
            </.hm_sidebar_item>
          </.hm_sidebar_section>
        </.hm_sidebar>
      </.hm_app_shell_sidebar>
      <.hm_app_shell_main>
        <.hm_stack gap="xl" style="max-width: 880px">
          <.hm_stack gap="sm">
            <.hm_heading level={1}>Harmonium for Phoenix</.hm_heading>
            <.hm_text color="muted">
              Every function component in <code>Harmonium.Components</code>, rendered by one LiveView.
            </.hm_text>
            <.hm_text :if={@last_action} size="sm" id="last-action">
              You chose “{@last_action}”.
            </.hm_text>
          </.hm_stack>
          {actions(assigns)}
          {forms(assigns)}
          {feedback(assigns)}
          {overlays(assigns)}
          {navigation(assigns)}
          {data(assigns)}
        </.hm_stack>
      </.hm_app_shell_main>
      <.hm_app_shell_footer>
        <.hm_text as="span" size="sm" color="muted">
          Harmonium {Application.spec(:harmonium, :vsn)}
        </.hm_text>
      </.hm_app_shell_footer>
    </.hm_app_shell>

    <.hm_toast_container position="top-right">
      <.hm_toast
        :if={message = Phoenix.Flash.get(@flash, :info)}
        variant="success"
        on_dismiss={JS.push("lv:clear-flash", value: %{key: "info"})}
      >
        {message}
      </.hm_toast>
    </.hm_toast_container>

    <.hm_dialog
      id="confirm-dialog"
      open={@dialog}
      on_close={JS.push("close", value: %{overlay: "dialog"})}
    >
      <.hm_dialog_header>Delete this project?</.hm_dialog_header>
      <.hm_dialog_body>This can't be undone.</.hm_dialog_body>
      <.hm_dialog_footer>
        <.hm_group justify="end">
          <.hm_button variant="outline" phx-click="close" phx-value-overlay="dialog">
            Cancel
          </.hm_button>
          <.hm_button phx-click="close" phx-value-overlay="dialog">Delete</.hm_button>
        </.hm_group>
      </.hm_dialog_footer>
    </.hm_dialog>

    <.hm_drawer
      id="filters-drawer"
      open={@drawer}
      on_close={JS.push("close", value: %{overlay: "drawer"})}
    >
      <div style="padding: var(--harmonium-spacing-lg)">
        <.hm_stack gap="md">
          <.hm_heading level={2} size="lg">Filters</.hm_heading>
          <.hm_switch name="archived" label="Show archived projects" />
          <.hm_button variant="outline" phx-click="close" phx-value-overlay="drawer">Close</.hm_button>
        </.hm_stack>
      </div>
    </.hm_drawer>
    """
  end

  attr :id, :string, required: true
  attr :title, :string, required: true
  slot :inner_block, required: true

  defp section(assigns) do
    ~H"""
    <section id={@id} class="example-section" aria-labelledby={"#{@id}-title"}>
      <.hm_heading level={2} size="xl" id={"#{@id}-title"}>{@title}</.hm_heading>
      <.hm_separator spacing="sm" />
      <div class="example-demo">
        <.hm_stack gap="lg">{render_slot(@inner_block)}</.hm_stack>
      </div>
    </section>
    """
  end

  defp actions(assigns) do
    ~H"""
    <.section id="actions" title="Actions and layout">
      <.hm_group gap="sm" wrap>
        <.hm_button>Primary</.hm_button>
        <.hm_button variant="secondary">Secondary</.hm_button>
        <.hm_button variant="outline">Outline</.hm_button>
        <.hm_button variant="ghost">Ghost</.hm_button>
        <.hm_button size="sm">Small</.hm_button>
        <.hm_button size="lg">Large</.hm_button>
        <.hm_button disabled>Disabled</.hm_button>
      </.hm_group>
      <.hm_stack direction="horizontal" gap="md" wrap>
        <.hm_card variant="elevated" style="flex: 1 1 240px">
          <.hm_card_header>Elevated card</.hm_card_header>
          <.hm_card_body>Cards group related content.</.hm_card_body>
          <.hm_card_footer>
            <.hm_button size="sm" variant="outline">Details</.hm_button>
          </.hm_card_footer>
        </.hm_card>
        <.hm_card variant="outlined" style="flex: 1 1 240px">
          <.hm_card_body>An outlined card with only a body.</.hm_card_body>
        </.hm_card>
        <.hm_card variant="filled" style="flex: 1 1 240px">
          <.hm_card_body>A filled card.</.hm_card_body>
        </.hm_card>
      </.hm_stack>
    </.section>
    """
  end

  defp forms(assigns) do
    ~H"""
    <.section id="forms" title="Form with live validation">
      <.hm_text color="muted">
        Each field shows its errors once you've used it; the form validates on every change.
      </.hm_text>
      <.form for={@form} id="signup-form" phx-change="validate" phx-submit="save">
        <.hm_stack gap="md">
          <.hm_field field={@form[:name]}>
            <.hm_field_label field={@form[:name]}>Name</.hm_field_label>
            <.hm_input field={@form[:name]} autocomplete="name" />
            <.hm_field_error field={@form[:name]} />
          </.hm_field>
          <.hm_field field={@form[:email]}>
            <.hm_field_label field={@form[:email]}>Email</.hm_field_label>
            <.hm_field_description field={@form[:email]}>
              We'll only use it for this signup.
            </.hm_field_description>
            <.hm_input field={@form[:email]} described type="email" autocomplete="email" />
            <.hm_field_error field={@form[:email]} />
          </.hm_field>
          <.hm_field field={@form[:role]}>
            <.hm_field_label field={@form[:role]}>Role</.hm_field_label>
            <.hm_select field={@form[:role]} placeholder="Choose a role" options={Signup.roles()} />
            <.hm_field_error field={@form[:role]} />
          </.hm_field>
          <.hm_field field={@form[:base]}>
            <.hm_field_label field={@form[:base]}>Home airport</.hm_field_label>
            <.hm_combobox
              field={@form[:base]}
              options={@airports}
              selected={@base}
              on_search="search_airports"
              placeholder="Search airports, e.g. KLFT"
            />
            <.hm_field_error field={@form[:base]} />
          </.hm_field>
          <.hm_field field={@form[:crew]}>
            <.hm_field_label field={@form[:crew]}>Crew</.hm_field_label>
            <.hm_multi_select
              field={@form[:crew]}
              options={@people}
              selected={@crew}
              on_search="search_people"
              placeholder="Add people, e.g. Dana"
            />
            <.hm_field_error field={@form[:crew]} />
          </.hm_field>
          <.hm_field field={@form[:contact]}>
            <.hm_radio_group field={@form[:contact]} legend="Preferred contact">
              <.hm_radio
                :for={{label, value} <- Signup.contacts()}
                field={@form[:contact]}
                value={value}
                label={label}
              />
            </.hm_radio_group>
            <.hm_field_error field={@form[:contact]} />
          </.hm_field>
          <.hm_group gap="md" align="start" wrap>
            <.hm_field field={@form[:starts_on]} style="flex: 1 1 200px">
              <.hm_field_label field={@form[:starts_on]}>Start date</.hm_field_label>
              <.hm_date_picker field={@form[:starts_on]} min={Date.utc_today()} />
              <.hm_field_error field={@form[:starts_on]} />
            </.hm_field>
            <.hm_field field={@form[:starts_at]} style="flex: 1 1 200px">
              <.hm_field_label field={@form[:starts_at]}>Start time</.hm_field_label>
              <.hm_time_picker field={@form[:starts_at]} />
              <.hm_field_error field={@form[:starts_at]} />
            </.hm_field>
          </.hm_group>
          <.hm_field field={@form[:notes]}>
            <.hm_field_label field={@form[:notes]}>Notes</.hm_field_label>
            <.hm_textarea field={@form[:notes]} rows="3" />
            <.hm_field_error field={@form[:notes]} />
          </.hm_field>
          <.hm_field>
            <.hm_field_label id="attachments-label" for={@uploads.attachments.ref}>
              Attachments
            </.hm_field_label>
            <.hm_file_upload
              upload={@uploads.attachments}
              aria-labelledby="attachments-label"
              aria-describedby="attachments-help"
            >
              <.hm_file_upload_placeholder>
                <span class="hm-file-upload-icon" aria-hidden="true">↑</span>
                <span>Drop files here or click to browse</span>
              </.hm_file_upload_placeholder>
            </.hm_file_upload>
            <.hm_field_description id="attachments-help">
              Up to 3 images or PDFs.
            </.hm_field_description>
            <.hm_group :for={entry <- @uploads.attachments.entries} gap="sm" class="upload-entry">
              <.hm_text as="span" size="sm">{entry.client_name}</.hm_text>
              <.hm_button
                type="button"
                variant="ghost"
                size="sm"
                phx-click="cancel_upload"
                phx-value-ref={entry.ref}
                aria-label={"Remove #{entry.client_name}"}
              >
                Remove
              </.hm_button>
            </.hm_group>
          </.hm_field>
          <.hm_switch field={@form[:sms]} label="Text me about schedule changes" />
          <.hm_field field={@form[:terms]}>
            <.hm_checkbox field={@form[:terms]} label="I agree to the volunteer terms" />
            <.hm_field_error field={@form[:terms]} />
          </.hm_field>
          <div>
            <.hm_button type="submit">Sign up</.hm_button>
          </div>
        </.hm_stack>
      </.form>
      <.hm_alert :if={@saved} id="saved" variant="success">
        Saved {elem(@saved, 0).name} ({elem(@saved, 0).email}), starting {elem(@saved, 0).starts_on}.
      </.hm_alert>
    </.section>
    """
  end

  defp feedback(assigns) do
    ~H"""
    <.section id="feedback" title="Feedback">
      <.hm_stack gap="sm">
        <.hm_alert variant="info">A new version is available.</.hm_alert>
        <.hm_alert variant="success">Your changes were saved.</.hm_alert>
        <.hm_alert variant="warning">Your trial ends in 3 days.</.hm_alert>
        <.hm_alert
          variant="error"
          dismissible
          on_dismiss={JS.hide(to: "#dismissible-alert")}
          id="dismissible-alert"
        >
          The upload failed. Dismiss me.
        </.hm_alert>
      </.hm_stack>
      <.hm_group gap="sm" wrap>
        <.hm_badge variant="neutral">Neutral</.hm_badge>
        <.hm_badge variant="primary">Primary</.hm_badge>
        <.hm_badge variant="secondary">Secondary</.hm_badge>
        <.hm_badge variant="success">Success</.hm_badge>
        <.hm_badge variant="warning">Warning</.hm_badge>
        <.hm_badge variant="error">Error</.hm_badge>
      </.hm_group>
      <.hm_progress value={60} show_label aria-label="Upload progress" />
      <.hm_group gap="md">
        <.hm_spinner size="sm" label="Loading" />
        <.hm_spinner label="Saving" />
        <.hm_spinner size="lg" label="Syncing" />
      </.hm_group>
      <.hm_group gap="md" align="center">
        <.hm_skeleton variant="circular" width="48px" height="48px" />
        <.hm_stack gap="xs" style="flex: 1">
          <.hm_skeleton width="40%" />
          <.hm_skeleton />
        </.hm_stack>
      </.hm_group>
    </.section>
    """
  end

  defp overlays(assigns) do
    ~H"""
    <.section id="overlays" title="Overlays and menus">
      <.hm_group gap="sm" wrap>
        <.hm_button variant="outline" phx-click="open" phx-value-overlay="dialog">Open dialog</.hm_button>
        <.hm_button variant="outline" phx-click="open" phx-value-overlay="drawer">Open drawer</.hm_button>
        <.hm_popover id="share-popover">
          <:trigger variant="outline">Share</:trigger>
          <.hm_stack gap="sm">
            <strong>Share this page</strong>
            <.hm_text size="sm" color="muted">Anyone with the link can view it.</.hm_text>
          </.hm_stack>
        </.hm_popover>
        <.hm_tooltip id="copy-tooltip" content="Copies the link">
          <.hm_button variant="ghost">Copy link</.hm_button>
        </.hm_tooltip>
        <.hm_menu id="project-menu">
          <:trigger>Actions</:trigger>
          <.hm_menu_item phx-click="action" phx-value-name="rename">Rename</.hm_menu_item>
          <.hm_menu_item phx-click="action" phx-value-name="duplicate">Duplicate</.hm_menu_item>
          <.hm_menu_item disabled>Archive</.hm_menu_item>
        </.hm_menu>
      </.hm_group>
    </.section>
    """
  end

  defp navigation(assigns) do
    ~H"""
    <.section id="navigation" title="Navigation">
      <.hm_breadcrumbs>
        <:item href="#">Home</:item>
        <:item href="#navigation">Components</:item>
        <:item>Navigation</:item>
      </.hm_breadcrumbs>
      <.hm_tabs>
        <.hm_tabs_list aria-label="Settings">
          <.hm_tabs_trigger
            :for={{value, label} <- [{"account", "Account"}, {"password", "Password"}]}
            id={"tab-#{value}"}
            aria-controls={"panel-#{value}"}
            active={@tab == value}
            phx-click="select_tab"
            phx-value-tab={value}
          >
            {label}
          </.hm_tabs_trigger>
        </.hm_tabs_list>
        <.hm_tabs_content id="panel-account" active={@tab == "account"} aria-labelledby="tab-account">
          Manage your account settings here.
        </.hm_tabs_content>
        <.hm_tabs_content
          id="panel-password"
          active={@tab == "password"}
          aria-labelledby="tab-password"
        >
          Change your password here.
        </.hm_tabs_content>
      </.hm_tabs>
      <.hm_pagination page={@page} total_pages={10} on_page_change="paginate" />
      <.hm_stepper>
        <%= for {label, index} <- Enum.with_index(["Account", "Profile", "Review"]) do %>
          <.hm_stepper_connector
            :if={index > 0}
            state={if index <= @step, do: "completed", else: "pending"}
          />
          <.hm_stepper_step
            number={index + 1}
            label={label}
            state={
              cond do
                index < @step -> "completed"
                index == @step -> "active"
                true -> "pending"
              end
            }
          />
        <% end %>
      </.hm_stepper>
      <.hm_group gap="sm">
        <.hm_button
          variant="outline"
          phx-click="step"
          phx-value-to={max(@step - 1, 0)}
          disabled={@step == 0}
        >
          Back
        </.hm_button>
        <.hm_button phx-click="step" phx-value-to={min(@step + 1, 3)} disabled={@step == 3}>
          Next
        </.hm_button>
      </.hm_group>
    </.section>
    """
  end

  defp data(assigns) do
    ~H"""
    <.section id="data" title="Data and content">
      <.hm_group gap="md" wrap>
        <.hm_stat style="flex: 1 1 200px">
          <div class="hm-stat-header">
            <.hm_stat_label>Revenue</.hm_stat_label>
          </div>
          <.hm_stat_value>$12,400</.hm_stat_value>
          <div class="hm-stat-change" data-trend="up"><span aria-hidden="true">↑</span>+12.5%</div>
        </.hm_stat>
        <.hm_stat style="flex: 1 1 200px">
          <div class="hm-stat-header">
            <.hm_stat_label>Volunteers</.hm_stat_label>
          </div>
          <.hm_stat_value>148</.hm_stat_value>
        </.hm_stat>
      </.hm_group>
      <.hm_table
        id="users"
        rows={@users}
        row_id={&"user-#{&1.id}"}
        aria-label="Users"
        striped
        hoverable
      >
        <:col :let={user} label="Name">{user.name}</:col>
        <:col :let={user} label="Email">{user.email}</:col>
        <:col :let={user} label="Role">{user.role}</:col>
        <:action :let={user}>
          <.hm_button
            variant="ghost"
            size="sm"
            phx-click="action"
            phx-value-name={"edit #{user.name}"}
          >
            Edit
          </.hm_button>
        </:action>
      </.hm_table>
      <.hm_data_grid_wrapper>
        <.hm_data_grid aria-label="Plans" striped>
          <thead class="hm-data-grid-head">
            <tr>
              <th scope="col" class="hm-data-grid-header-cell">Plan</th>
              <th scope="col" class="hm-data-grid-header-cell">Seats</th>
            </tr>
          </thead>
          <tbody class="hm-data-grid-body">
            <tr
              :for={{plan, seats} <- [{"Free", 1}, {"Team", 10}, {"Business", 50}]}
              class="hm-data-grid-row"
            >
              <td class="hm-data-grid-cell">{plan}</td>
              <td class="hm-data-grid-cell">{seats}</td>
            </tr>
          </tbody>
        </.hm_data_grid>
      </.hm_data_grid_wrapper>
      <.hm_empty_state size="sm">
        <.hm_empty_state_icon>📭</.hm_empty_state_icon>
        <.hm_empty_state_title>No messages</.hm_empty_state_title>
        <.hm_empty_state_description>New messages show up here.</.hm_empty_state_description>
        <.hm_empty_state_action>
          <.hm_button size="sm" variant="outline">Refresh</.hm_button>
        </.hm_empty_state_action>
      </.hm_empty_state>
    </.section>
    """
  end
end

defmodule Example.Router do
  use Phoenix.Router
  import Phoenix.LiveView.Router

  pipeline :browser do
    plug :accepts, ["html"]
    plug :fetch_session
    plug :protect_from_forgery
    plug :put_root_layout, html: {Example.Layouts, :root}
  end

  scope "/" do
    pipe_through :browser
    live "/", Example.ComponentsLive
  end
end

defmodule Example.Endpoint do
  use Phoenix.Endpoint, otp_app: :example

  @session [store: :cookie, key: "_example", signing_salt: "harmonium-example"]
  socket "/live", Phoenix.LiveView.Socket, websocket: [connect_info: [session: @session]]

  # In your app, import harmonium.js in assets/js/app.js and harmonium.css in
  # assets/css/app.css instead (see the README).
  plug Plug.Static, at: "/harmonium", from: {:harmonium, "priv/static"}
  plug Plug.Static, at: "/phoenix", from: {:phoenix, "priv/static"}
  plug Plug.Static, at: "/phoenix_live_view", from: {:phoenix_live_view, "priv/static"}
  plug Plug.Parsers, parsers: [:urlencoded, :multipart], pass: ["*/*"]
  plug Plug.Session, @session
  plug Example.Router
end
