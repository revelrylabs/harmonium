defmodule Harmonium.ComponentsTest do
  use ExUnit.Case, async: true

  import Phoenix.Component
  import Phoenix.LiveViewTest
  use Harmonium.Components

  # One render of every component, each with a consumer class, so the
  # catalog tests below can check every component at once.
  defp samples do
    assigns = %{}

    [
      hm_button: ~H|<.hm_button class="x-consumer">Save</.hm_button>|,
      hm_card: ~H|<.hm_card class="x-consumer">Card</.hm_card>|,
      hm_card_header: ~H|<.hm_card_header class="x-consumer">Header</.hm_card_header>|,
      hm_card_body: ~H|<.hm_card_body class="x-consumer">Body</.hm_card_body>|,
      hm_card_footer: ~H|<.hm_card_footer class="x-consumer">Footer</.hm_card_footer>|,
      hm_stack: ~H|<.hm_stack class="x-consumer">Stack</.hm_stack>|,
      hm_group: ~H|<.hm_group class="x-consumer">Group</.hm_group>|,
      hm_separator: ~H|<.hm_separator class="x-consumer" />|,
      hm_field: ~H|<.hm_field class="x-consumer">Field</.hm_field>|,
      hm_field_label: ~H|<.hm_field_label class="x-consumer">Label</.hm_field_label>|,
      hm_field_description:
        ~H|<.hm_field_description class="x-consumer">Help</.hm_field_description>|,
      hm_field_error: ~H|<.hm_field_error class="x-consumer">Required</.hm_field_error>|,
      hm_input: ~H|<.hm_input class="x-consumer" />|,
      hm_date_picker: ~H|<.hm_date_picker class="x-consumer" />|,
      hm_time_picker: ~H|<.hm_time_picker class="x-consumer" />|,
      hm_textarea: ~H|<.hm_textarea class="x-consumer" />|,
      hm_select: ~H|<.hm_select class="x-consumer" options={["A", "B"]} />|,
      hm_checkbox: ~H|<.hm_checkbox class="x-consumer" name="terms" label="I agree" />|,
      hm_switch: ~H|<.hm_switch class="x-consumer" name="sms" label="Texts" />|,
      hm_radio_group:
        ~H|<.hm_radio_group class="x-consumer" id="role" name="role" legend="Role" options={["A"]} />|,
      hm_radio: ~H|<.hm_radio class="x-consumer" name="role" value="a" label="A" />|,
      hm_combobox:
        ~H|<.hm_combobox class="x-consumer" id="c" options={["A"]} on_search="search" />|,
      hm_multi_select:
        ~H|<.hm_multi_select class="x-consumer" id="ms" name="crew[]" value={["A"]} on_search="search" />|,
      hm_badge: ~H|<.hm_badge class="x-consumer">New</.hm_badge>|,
      hm_alert: ~H|<.hm_alert class="x-consumer" dismissible>Saved</.hm_alert>|,
      hm_spinner: ~H|<.hm_spinner class="x-consumer" />|,
      hm_progress: ~H|<.hm_progress class="x-consumer" value={40} show_label />|,
      hm_skeleton: ~H|<.hm_skeleton class="x-consumer" />|,
      hm_toast_container:
        ~H|<.hm_toast_container class="x-consumer">Toasts</.hm_toast_container>|,
      hm_toast: ~H|<.hm_toast class="x-consumer" on_dismiss="dismiss">Saved</.hm_toast>|,
      hm_dialog: ~H|<.hm_dialog class="x-consumer" open>Dialog</.hm_dialog>|,
      hm_dialog_header: ~H|<.hm_dialog_header class="x-consumer">Header</.hm_dialog_header>|,
      hm_dialog_body: ~H|<.hm_dialog_body class="x-consumer">Body</.hm_dialog_body>|,
      hm_dialog_footer: ~H|<.hm_dialog_footer class="x-consumer">Footer</.hm_dialog_footer>|,
      hm_drawer: ~H|<.hm_drawer class="x-consumer" open>Drawer</.hm_drawer>|,
      hm_popover: ~H"""
      <.hm_popover id="p" class="x-consumer">
        <:trigger>Open</:trigger>
        Popover
      </.hm_popover>
      """,
      hm_tooltip: ~H"""
      <.hm_tooltip id="t" class="x-consumer" content="Tip"><button>Copy</button></.hm_tooltip>
      """,
      hm_tabs: ~H|<.hm_tabs class="x-consumer">Tabs</.hm_tabs>|,
      hm_tabs_list: ~H|<.hm_tabs_list class="x-consumer">List</.hm_tabs_list>|,
      hm_tabs_trigger: ~H|<.hm_tabs_trigger class="x-consumer" active>One</.hm_tabs_trigger>|,
      hm_tabs_content: ~H|<.hm_tabs_content class="x-consumer" active>Panel</.hm_tabs_content>|,
      hm_stepper: ~H|<.hm_stepper class="x-consumer">Steps</.hm_stepper>|,
      hm_stepper_step:
        ~H|<.hm_stepper_step class="x-consumer" label="Account" description="Sign up" number={1} />|,
      hm_stepper_connector: ~H|<.hm_stepper_connector class="x-consumer" />|,
      hm_empty_state: ~H|<.hm_empty_state class="x-consumer">Empty</.hm_empty_state>|,
      hm_empty_state_icon:
        ~H|<.hm_empty_state_icon class="x-consumer">Icon</.hm_empty_state_icon>|,
      hm_empty_state_title:
        ~H|<.hm_empty_state_title class="x-consumer">Title</.hm_empty_state_title>|,
      hm_empty_state_description:
        ~H|<.hm_empty_state_description class="x-consumer">Text</.hm_empty_state_description>|,
      hm_empty_state_action:
        ~H|<.hm_empty_state_action class="x-consumer">Action</.hm_empty_state_action>|,
      hm_text: ~H|<.hm_text class="x-consumer">Text</.hm_text>|,
      hm_heading: ~H|<.hm_heading class="x-consumer">Heading</.hm_heading>|,
      hm_table: ~H"""
      <.hm_table id="t" class="x-consumer" rows={[1]}>
        <:col :let={n} label="N">{n}</:col>
      </.hm_table>
      """,
      hm_pagination:
        ~H|<.hm_pagination class="x-consumer" page={1} total_pages={3} href={&"/?page=#{&1}"} />|,
      hm_breadcrumbs: ~H"""
      <.hm_breadcrumbs class="x-consumer">
        <:item href="/">Home</:item>
        <:item>Here</:item>
      </.hm_breadcrumbs>
      """,
      hm_data_grid_wrapper:
        ~H|<.hm_data_grid_wrapper class="x-consumer">Grid</.hm_data_grid_wrapper>|,
      hm_data_grid: ~H|<.hm_data_grid class="x-consumer">
  <tbody></tbody>
</.hm_data_grid>|,
      hm_file_upload: ~H|<.hm_file_upload class="x-consumer">Upload</.hm_file_upload>|,
      hm_file_upload_placeholder:
        ~H|<.hm_file_upload_placeholder class="x-consumer">Drop</.hm_file_upload_placeholder>|,
      hm_stat: ~H|<.hm_stat class="x-consumer">Stat</.hm_stat>|,
      hm_stat_label: ~H|<.hm_stat_label class="x-consumer">Revenue</.hm_stat_label>|,
      hm_stat_value: ~H|<.hm_stat_value class="x-consumer">$1M</.hm_stat_value>|,
      hm_app_shell: ~H|<.hm_app_shell class="x-consumer">Shell</.hm_app_shell>|,
      hm_app_shell_header:
        ~H|<.hm_app_shell_header class="x-consumer">Header</.hm_app_shell_header>|,
      hm_app_shell_sidebar:
        ~H|<.hm_app_shell_sidebar class="x-consumer">Sidebar</.hm_app_shell_sidebar>|,
      hm_app_shell_main: ~H|<.hm_app_shell_main class="x-consumer">Main</.hm_app_shell_main>|,
      hm_app_shell_footer:
        ~H|<.hm_app_shell_footer class="x-consumer">Footer</.hm_app_shell_footer>|,
      hm_app_shell_menu_button: ~H|<.hm_app_shell_menu_button class="x-consumer" />|,
      hm_top_bar: ~H|<.hm_top_bar class="x-consumer">Top</.hm_top_bar>|,
      hm_top_bar_section:
        ~H|<.hm_top_bar_section class="x-consumer">Section</.hm_top_bar_section>|,
      hm_sidebar: ~H|<.hm_sidebar class="x-consumer">Nav</.hm_sidebar>|,
      hm_sidebar_section:
        ~H|<.hm_sidebar_section class="x-consumer" label="Admin">Items</.hm_sidebar_section>|,
      hm_sidebar_item:
        ~H|<.hm_sidebar_item class="x-consumer" href="/users">Users</.hm_sidebar_item>|,
      hm_menu: ~H"""
      <.hm_menu id="m" class="x-consumer">
        <:trigger>Actions</:trigger>
        Items
      </.hm_menu>
      """,
      hm_menu_item: ~H|<.hm_menu_item class="x-consumer">Rename</.hm_menu_item>|,
      hm_menu_label: ~H|<.hm_menu_label class="x-consumer">Project</.hm_menu_label>|,
      hm_menu_separator: ~H|<.hm_menu_separator class="x-consumer" />|
    ]
    |> Enum.map(fn {name, rendered} -> {name, rendered_to_string(rendered)} end)
  end

  defp parse(rendered), do: rendered |> rendered_to_string() |> LazyHTML.from_fragment()

  defp html_attr(html, selector, name) do
    case html |> LazyHTML.query(selector) |> LazyHTML.attribute(name) do
      [value] -> value
      [] -> nil
      values -> flunk("expected one #{selector}, got #{length(values)}: #{inspect(values)}")
    end
  end

  defp count(html, selector), do: html |> LazyHTML.query(selector) |> Enum.count()

  describe "every component" do
    test "has a sample render" do
      components =
        Harmonium.Components.__info__(:functions)
        |> Enum.filter(fn {name, arity} ->
          arity == 1 and String.starts_with?("#{name}", "hm_")
        end)
        |> Enum.map(&elem(&1, 0))
        |> Enum.sort()

      assert components == samples() |> Keyword.keys() |> Enum.sort()
    end

    test "merges the consumer class into its own class attribute" do
      for {name, html} <- samples() do
        refute html =~ ~r/class="[^"]*"[^>]*\sclass=/, "#{name} renders two class attributes"

        [class] =
          html
          |> LazyHTML.from_fragment()
          |> LazyHTML.query(".x-consumer")
          |> LazyHTML.attribute("class")

        assert class =~ ~r/(^|\s)hm-[a-z-]+\s+x-consumer$/,
               "#{name} rendered class=#{inspect(class)}"
      end
    end

    test "only emits classes that exist in priv/static/harmonium.css" do
      css = File.read!(Harmonium.css_path())
      source = File.read!("lib/harmonium/components.ex")

      rendered =
        for {_name, html} <- samples(),
            class <-
              html
              |> LazyHTML.from_fragment()
              |> LazyHTML.query("[class]")
              |> LazyHTML.attribute("class"),
            do: class

      classes =
        (Regex.scan(~r/\bhm-[a-z0-9-]+/, Enum.join(rendered, " ")) ++
           Regex.scan(~r/"(hm-[a-z0-9-]+)"/, source, capture: :all_but_first))
        |> List.flatten()
        |> Enum.uniq()

      assert length(classes) > 40

      missing =
        Enum.reject(classes, fn class ->
          css =~ ~r/\.#{Regex.escape(class)}(?![a-zA-Z0-9_-])/
        end)

      assert missing == [], "classes missing from harmonium.css: #{inspect(missing)}"
    end

    test "renders each attribute once, so the consumer's win" do
      for {name, html} <- samples(), [tag] <- Regex.scan(~r/<[a-z][^>]*>/, html) do
        names = Regex.scan(~r/\s([a-z][a-z0-9-]*)(?==|\s|>)/, tag, capture: :all_but_first)
        assert names == Enum.uniq(names), "#{name} repeats an attribute: #{tag}"
      end

      assigns = %{}

      html =
        parse(~H"""
        <.hm_alert role="alert">Alert</.hm_alert>
        <.hm_spinner aria-label="Saving" />
        <.hm_toast_container aria-label="Alerts" />
        <.hm_dialog open role="alertdialog">Dialog</.hm_dialog>
        <.hm_popover id="p"><:trigger phx-mounted="ready">Open</:trigger>Content</.hm_popover>
        """)

      assert html_attr(html, ".hm-alert", "role") == "alert"
      assert html_attr(html, ".hm-spinner", "aria-label") == "Saving"
      assert html_attr(html, ".hm-toast-container", "aria-label") == "Alerts"
      assert html_attr(html, ".hm-dialog", "role") == "alertdialog"

      mounted = html_attr(html, "#p-trigger", "phx-mounted")
      assert mounted =~ "ignore_attrs"
      assert mounted =~ ~s("event":"ready")
    end

    test "can be used in a module with its own translate_error/1" do
      assert [{module, _}] =
               Code.compile_string("""
               defmodule Harmonium.OwnTranslateError do
                 use Phoenix.Component
                 use Harmonium.Components
                 def translate_error({message, _opts}), do: message
                 def message, do: translate_error({"own", []})
               end
               """)

      assert module.message() == "own"
    end

    test "passes global attributes through" do
      assigns = %{}

      html =
        parse(~H|<.hm_card id="settings" data-test="card" aria-label="Settings">Hi</.hm_card>|)

      assert html_attr(html, "#settings", "data-test") == "card"
      assert html_attr(html, "#settings", "aria-label") == "Settings"
    end
  end

  describe "hm_button" do
    test "renders variant, size and expanded" do
      assigns = %{}

      html =
        parse(~H|<.hm_button variant="outline" size="lg" expanded type="submit">Go</.hm_button>|)

      assert String.trim(html_attr(html, "button", "class")) == "hm-button"
      assert html_attr(html, "button", "data-variant") == "outline"
      assert html_attr(html, "button", "data-size") == "lg"
      assert html_attr(html, "button", "data-expanded") == ""
      assert html_attr(html, "button", "type") == "submit"
    end

    test "omits data-expanded by default" do
      assigns = %{}
      html = parse(~H"<.hm_button>Go</.hm_button>")
      assert html_attr(html, "button", "data-variant") == "primary"
      assert html_attr(html, "button", "data-expanded") == nil
    end
  end

  describe "hm_button as a link" do
    test "navigates, and loses its target while disabled" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_button navigate="/users/new" variant="outline">New user</.hm_button>
        <.hm_button href="/export" disabled id="off">Export</.hm_button>
        """)

      link = "a[href='/users/new']"
      assert html_attr(html, link, "class") == "hm-button"
      assert html_attr(html, link, "data-variant") == "outline"
      assert html_attr(html, link, "data-phx-link") == "redirect"
      assert html_attr(html, "a#off", "href") == nil
      assert html_attr(html, "a#off", "aria-disabled") == "true"
      assert count(html, "button") == 0
    end
  end

  describe "layout" do
    test "hm_card defaults" do
      assigns = %{}
      html = parse(~H"<.hm_card>
  <.hm_card_body>Body</.hm_card_body>
</.hm_card>")
      assert html_attr(html, ".hm-card", "data-variant") == "elevated"
      assert html_attr(html, ".hm-card", "data-padding") == "md"
      assert count(html, ".hm-card > .hm-card-body") == 1
    end

    test "hm_stack and hm_group render layout data attributes" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_stack direction="horizontal" gap="lg" align="center" justify="between" wrap>
          <.hm_group gap="sm" grow>Items</.hm_group>
        </.hm_stack>
        """)

      assert html_attr(html, ".hm-stack", "data-direction") == "horizontal"
      assert html_attr(html, ".hm-stack", "data-gap") == "lg"
      assert html_attr(html, ".hm-stack", "data-align") == "center"
      assert html_attr(html, ".hm-stack", "data-justify") == "between"
      assert html_attr(html, ".hm-stack", "data-wrap") == ""
      assert html_attr(html, ".hm-group", "data-gap") == "sm"
      assert html_attr(html, ".hm-group", "data-grow") == ""
      assert html_attr(html, ".hm-group", "data-wrap") == nil
    end

    test "hm_separator has separator semantics" do
      assigns = %{}
      html = parse(~H|<.hm_separator orientation="vertical" spacing="sm" />|)
      assert html_attr(html, "hr", "role") == "separator"
      assert html_attr(html, "hr", "aria-orientation") == "vertical"
      assert html_attr(html, "hr", "data-orientation") == "vertical"
      assert html_attr(html, "hr", "data-spacing") == "sm"
    end
  end

  describe "hm_field_description" do
    test "describes a control with the same field" do
      assigns = %{form: to_form(%{"email" => ""}, as: "user")}

      html =
        parse(~H"""
        <.hm_field_description field={@form[:email]}>Never shared.</.hm_field_description>
        <.hm_input field={@form[:email]} described />
        <.hm_textarea field={@form[:bio]} />
        """)

      assert html_attr(html, "p", "id") == "user_email-description"
      assert html_attr(html, "input", "aria-describedby") == "user_email-description"
      assert html_attr(html, "textarea", "aria-describedby") == nil
    end
  end

  describe "feedback" do
    test "hm_badge defaults to neutral like React" do
      assigns = %{}
      html = parse(~H"<.hm_badge>New</.hm_badge>")
      assert html_attr(html, "span", "data-variant") == "neutral"
      assert html_attr(html, "span", "data-size") == "md"
    end

    test "hm_alert has role=alert and an optional dismiss button" do
      assigns = %{}
      html = parse(~H|<.hm_alert variant="error">Failed</.hm_alert>|)
      assert html_attr(html, ".hm-alert", "role") == "alert"
      assert html_attr(html, ".hm-alert", "data-variant") == "error"

      assert html |> LazyHTML.query(".hm-alert > .hm-alert-content") |> LazyHTML.text() ==
               "Failed"

      assert count(html, ".hm-alert-dismiss") == 0

      html = parse(~H|<.hm_alert dismissible on_dismiss="clear">Failed</.hm_alert>|)
      assert html_attr(html, ".hm-alert-dismiss", "aria-label") == "Dismiss"
      assert html_attr(html, ".hm-alert-dismiss", "phx-click") == "clear"
      assert html_attr(html, ".hm-alert-dismiss", "type") == "button"
    end

    test "hm_spinner renders its circle and a status label" do
      assigns = %{}
      html = parse(~H|<.hm_spinner size="lg" />|)
      assert count(html, ".hm-spinner > .hm-spinner-circle") == 1
      assert html_attr(html, ".hm-spinner", "role") == "status"
      assert html_attr(html, ".hm-spinner", "aria-label") == "Loading"
      assert html_attr(html, ".hm-spinner", "data-size") == "lg"

      html = parse(~H|<.hm_spinner label="Saving" />|)
      assert html_attr(html, ".hm-spinner", "aria-label") == "Saving"
    end

    test "hm_progress has progressbar semantics and a width" do
      assigns = %{}
      html = parse(~H|<.hm_progress value={30} max={60} variant="success" />|)
      assert html_attr(html, ".hm-progress", "role") == "progressbar"
      assert html_attr(html, ".hm-progress", "aria-valuenow") == "30"
      assert html_attr(html, ".hm-progress", "aria-valuemin") == "0"
      assert html_attr(html, ".hm-progress", "aria-valuemax") == "60"
      assert html_attr(html, ".hm-progress-bar", "style") == "width: 50%"
      assert count(html, ".hm-progress-label") == 0
    end

    test "hm_progress clamps and survives max={0}" do
      assigns = %{}

      assert html_attr(parse(~H"<.hm_progress value={5} max={0} />"), ".hm-progress-bar", "style") ==
               "width: 0%"

      assert html_attr(parse(~H"<.hm_progress value={150} />"), ".hm-progress-bar", "style") ==
               "width: 100%"

      assert html_attr(parse(~H"<.hm_progress value={-5} />"), ".hm-progress-bar", "style") ==
               "width: 0%"

      assert html_attr(parse(~H"<.hm_progress value={1} max={3} />"), ".hm-progress-bar", "style") ==
               "width: 33.33%"
    end

    test "hm_progress label follows the bar, hidden from assistive technology" do
      assigns = %{}
      html = parse(~H"<.hm_progress value={2} max={3} show_label />")

      assert html |> LazyHTML.query(".hm-progress-bar > .hm-progress-label") |> Enum.empty?()

      assert html
             |> LazyHTML.query(".hm-progress + .hm-progress-label")
             |> LazyHTML.text()
             |> String.trim() == "67%"

      assert html_attr(html, ".hm-progress-label", "aria-hidden") == "true"

      html = parse(~H"<.hm_progress value={2} max={3}>2 of 3</.hm_progress>")

      assert html |> LazyHTML.query(".hm-progress-label") |> LazyHTML.text() |> String.trim() ==
               "2 of 3"
    end

    test "hm_progress clamps its ARIA values" do
      assigns = %{}
      html = parse(~H"<.hm_progress value={150} />")
      assert html_attr(html, ".hm-progress", "aria-valuenow") == "100"

      html = parse(~H"<.hm_progress value={5} max={0} />")
      assert html_attr(html, ".hm-progress", "aria-valuenow") == "0"
      assert html_attr(html, ".hm-progress", "aria-valuemax") == "0"
    end

    test "hm_alert uses status for info and success, alert for warning and error" do
      assigns = %{}
      assert html_attr(parse(~H"<.hm_alert>Saved</.hm_alert>"), ".hm-alert", "role") == "status"

      assert html_attr(
               parse(~H|<.hm_alert variant="success">Saved</.hm_alert>|),
               ".hm-alert",
               "role"
             ) ==
               "status"

      assert html_attr(
               parse(~H|<.hm_alert variant="error">Failed</.hm_alert>|),
               ".hm-alert",
               "role"
             ) ==
               "alert"
    end

    test "hm_file_upload marks a disabled drop zone" do
      assigns = %{}
      html = parse(~H"<.hm_file_upload disabled>Drop</.hm_file_upload>")
      assert html_attr(html, ".hm-file-upload", "aria-disabled") == "true"

      assert html_attr(
               parse(~H"<.hm_file_upload>Drop</.hm_file_upload>"),
               ".hm-file-upload",
               "aria-disabled"
             ) == nil
    end

    test "hm_skeleton is hidden from assistive technology and sized by style" do
      assigns = %{}
      html = parse(~H|<.hm_skeleton variant="circular" width="40px" height="40px" />|)
      assert html_attr(html, ".hm-skeleton", "aria-hidden") == "true"
      assert html_attr(html, ".hm-skeleton", "style") == "width: 40px; height: 40px;"
      assert html_attr(parse(~H"<.hm_skeleton />"), ".hm-skeleton", "style") == nil

      html = parse(~H|<.hm_skeleton width="5rem" style="margin: 0;" />|)
      assert html_attr(html, ".hm-skeleton", "style") == "width: 5rem; margin: 0;"
    end

    test "hm_toast_container is the live region; toasts are not live regions themselves" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_toast_container position="bottom-left">
          <.hm_toast variant="success">Saved</.hm_toast>
        </.hm_toast_container>
        """)

      assert html_attr(html, ".hm-toast-container", "data-position") == "bottom-left"
      assert html_attr(html, ".hm-toast-container", "role") == "region"
      assert html_attr(html, ".hm-toast-container", "aria-live") == "polite"
      assert html_attr(html, ".hm-toast-container", "aria-atomic") == "false"
      assert html_attr(html, ".hm-toast-container", "aria-label") == "Notifications"
      assert html_attr(html, ".hm-toast-toast", "role") == nil
      assert html_attr(html, ".hm-toast-toast", "aria-live") == nil
      assert html_attr(html, ".hm-toast-toast", "data-variant") == "success"
      assert html |> LazyHTML.query(".hm-toast-message") |> LazyHTML.text() == "Saved"
      assert count(html, ".hm-toast-dismiss") == 0

      for variant <- ~w(warning error) do
        assigns = %{variant: variant}
        html = parse(~H|<.hm_toast variant={@variant}>Failed</.hm_toast>|)
        assert html_attr(html, ".hm-toast-toast", "role") == "alert"
      end

      html = parse(~H|<.hm_toast on_dismiss="dismiss">Saved</.hm_toast>|)
      assert html_attr(html, ".hm-toast-dismiss", "phx-click") == "dismiss"

      empty = parse(~H|<.hm_toast_container label="Alerts" />|)
      assert html_attr(empty, ".hm-toast-container", "aria-label") == "Alerts"
    end

    test "hm_toast is wrapped in <hm-toast> with its duration" do
      assigns = %{}

      html = parse(~H|<.hm_toast>Saved</.hm_toast>|)
      assert count(html, "hm-toast[style='display: contents'] > .hm-toast-toast") == 1
      assert html_attr(html, "hm-toast", "duration") == "5000"

      html = parse(~H|<.hm_toast duration={2000}>Saved</.hm_toast>|)
      assert html_attr(html, "hm-toast", "duration") == "2000"

      html = parse(~H|<.hm_toast duration={:infinity}>Saved</.hm_toast>|)
      assert html_attr(html, "hm-toast", "duration") == "0"

      html = parse(~H|<.hm_toast duration={0}>Saved</.hm_toast>|)
      assert html_attr(html, "hm-toast", "duration") == "0"
    end
  end

  describe "overlays" do
    test "hm_dialog renders inside its overlay only while open" do
      assigns = %{}
      assert rendered_to_string(~H"<.hm_dialog>Hidden</.hm_dialog>") == ""

      html =
        parse(~H"""
        <.hm_dialog open size="lg" on_close="close" aria-labelledby="title">
          <.hm_dialog_header>
            <h2 id="title">Title</h2>
          </.hm_dialog_header>
          <.hm_dialog_body>Body</.hm_dialog_body>
          <.hm_dialog_footer>Footer</.hm_dialog_footer>
        </.hm_dialog>
        """)

      assert count(html, ".hm-dialog-overlay > .hm-dialog") == 1
      assert html_attr(html, ".hm-dialog", "role") == "dialog"
      assert html_attr(html, ".hm-dialog", "aria-modal") == "true"
      assert html_attr(html, ".hm-dialog", "data-size") == "lg"
      assert html_attr(html, ".hm-dialog", "aria-labelledby") == "title"
      assert html_attr(html, "hm-overlay > button[data-hm-close]", "phx-click") == "close"
      assert html_attr(html, "button[data-hm-close]", "hidden") == ""

      assert count(html, ".hm-dialog > .hm-dialog-header + .hm-dialog-body + .hm-dialog-footer") ==
               1
    end

    test "hm_dialog without on_close has no close button" do
      assigns = %{}
      html = parse(~H"<.hm_dialog open>Body</.hm_dialog>")
      assert count(html, "[data-hm-close]") == 0
    end

    test "on_close is sent to the dialog's phx-target, with its phx-value-*" do
      assigns = %{}

      html =
        parse(
          ~H|<.hm_drawer open on_close="close" phx-target="#panel" phx-value-id="7">Body</.hm_drawer>|
        )

      assert html_attr(html, "[data-hm-close]", "phx-target") == "#panel"
      assert html_attr(html, "[data-hm-close]", "phx-value-id") == "7"
    end

    test "hm_drawer renders inside its overlay only while open" do
      assigns = %{}
      assert rendered_to_string(~H"<.hm_drawer>Hidden</.hm_drawer>") == ""

      html = parse(~H|<.hm_drawer open side="left" size="sm">Nav</.hm_drawer>|)
      assert count(html, ".hm-drawer-overlay > .hm-drawer") == 1
      assert html_attr(html, ".hm-drawer", "role") == "dialog"
      assert html_attr(html, ".hm-drawer", "data-side") == "left"
      assert html_attr(html, ".hm-drawer", "data-size") == "sm"
    end

    test "hm_dialog and hm_drawer are wrapped in <hm-overlay> and focusable" do
      assigns = %{}

      html = parse(~H|<.hm_dialog open>Body</.hm_dialog>|)

      assert count(
               html,
               "hm-overlay[style='display: contents'] > .hm-dialog-overlay > .hm-dialog"
             ) == 1

      assert html_attr(html, ".hm-dialog", "tabindex") == "-1"

      html = parse(~H|<.hm_drawer open>Body</.hm_drawer>|)

      assert count(
               html,
               "hm-overlay[style='display: contents'] > .hm-drawer-overlay > .hm-drawer"
             ) == 1

      assert html_attr(html, ".hm-drawer", "tabindex") == "-1"
    end

    test "hm_popover renders a trigger linked to hidden, positioned content" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_popover id="filters" side="top" data-test="root">
          <:trigger variant="ghost" size="sm" class="x-trigger" aria-label="Filters">F</:trigger>
          <p>Content</p>
        </.hm_popover>
        """)

      assert html_attr(html, "hm-popover", "side") == "top"
      assert html_attr(html, "hm-popover", "style") == "display: contents"
      assert html_attr(html, "hm-popover > .hm-popover", "id") == "filters"
      assert html_attr(html, ".hm-popover", "data-test") == "root"

      trigger = ".hm-popover > button.hm-popover-trigger"
      assert html_attr(html, trigger, "id") == "filters-trigger"
      assert html_attr(html, trigger, "type") == "button"
      assert html_attr(html, trigger, "class") == "hm-button hm-popover-trigger x-trigger"
      assert html_attr(html, trigger, "data-variant") == "ghost"
      assert html_attr(html, trigger, "data-size") == "sm"
      assert html_attr(html, trigger, "aria-label") == "Filters"
      assert html_attr(html, trigger, "aria-haspopup") == "dialog"
      assert html_attr(html, trigger, "aria-expanded") == "false"
      assert html_attr(html, trigger, "aria-controls") == "filters-popup"
      assert html_attr(html, trigger, "phx-mounted") =~ "aria-expanded"
      refute html_attr(html, trigger, "phx-mounted") =~ "aria-controls"

      positioner = ".hm-popover > .hm-popover-positioner"
      assert html_attr(html, positioner, "hidden") == ""
      assert html_attr(html, positioner, "data-side") == "top"

      for name <- ~w(hidden style data-side data-open) do
        assert html_attr(html, positioner, "phx-mounted") =~ ~s("#{name}")
      end

      content = ".hm-popover-positioner > .hm-popover-content"
      assert html_attr(html, content, "id") == "filters-popup"
      assert html_attr(html, content, "role") == "dialog"
      assert html_attr(html, content, "tabindex") == "-1"
      assert html_attr(html, content, "data-side") == "top"
      assert html_attr(html, content, "aria-labelledby") == "filters-trigger"
      assert html_attr(html, content, "phx-mounted") =~ "data-side"
      assert html |> LazyHTML.query(content <> " p") |> LazyHTML.text() == "Content"

      html = parse(~H|<.hm_popover id="p"><:trigger>Open</:trigger>Body</.hm_popover>|)
      assert html_attr(html, "hm-popover", "side") == "bottom"
      assert html_attr(html, ".hm-popover-trigger", "data-variant") == "outline"
      assert html_attr(html, ".hm-popover-trigger", "data-size") == "md"
    end

    test "hm_tooltip renders its trigger and hidden, positioned tooltip" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_tooltip id="copy" content="Copy link" side="right" delay={300}>
          <button type="button" aria-label="Copy">C</button>
        </.hm_tooltip>
        """)

      assert html_attr(html, "hm-tooltip", "side") == "right"
      assert html_attr(html, "hm-tooltip", "delay") == "300"
      assert html_attr(html, "hm-tooltip", "style") == "display: contents"
      assert html_attr(html, "hm-tooltip > .hm-tooltip", "id") == "copy"
      assert count(html, ".hm-tooltip > button + .hm-tooltip-positioner") == 1

      positioner = ".hm-tooltip-positioner"
      assert html_attr(html, positioner, "hidden") == ""
      assert html_attr(html, positioner, "data-side") == "right"

      for name <- ~w(hidden style data-side data-open) do
        assert html_attr(html, positioner, "phx-mounted") =~ ~s("#{name}")
      end

      content = ".hm-tooltip-positioner > .hm-tooltip-content"
      assert html_attr(html, content, "id") == "copy-content"
      assert html_attr(html, content, "role") == "tooltip"
      assert html_attr(html, content, "data-side") == "right"
      assert html |> LazyHTML.query(content) |> LazyHTML.text() =~ "Copy link"

      html = parse(~H|<.hm_tooltip id="t" content="Tip"><button>B</button></.hm_tooltip>|)
      assert html_attr(html, "hm-tooltip", "side") == "top"
      assert html_attr(html, "hm-tooltip", "delay") == "0"
    end
  end

  describe "navigation" do
    test "hm_tabs have tab roles and state" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_tabs>
          <.hm_tabs_list>
            <.hm_tabs_trigger active>One</.hm_tabs_trigger>
            <.hm_tabs_trigger>Two</.hm_tabs_trigger>
          </.hm_tabs_list>
          <.hm_tabs_content active>Panel one</.hm_tabs_content>
          <.hm_tabs_content>Panel two</.hm_tabs_content>
        </.hm_tabs>
        """)

      assert html_attr(html, ".hm-tabs-list", "role") == "tablist"

      assert html |> LazyHTML.query("[role=tab]") |> LazyHTML.attribute("aria-selected") == [
               "true",
               "false"
             ]

      assert html |> LazyHTML.query(".hm-tabs-trigger") |> LazyHTML.attribute("data-state") == [
               "active",
               "inactive"
             ]

      # Base UI's selected-tab hook, as React renders it.
      assert count(html, ".hm-tabs-trigger[data-active]") == 1
      assert count(html, ".hm-tabs-trigger:first-child[data-active]") == 1

      assert html |> LazyHTML.query(".hm-tabs-trigger") |> LazyHTML.attribute("type") == [
               "button",
               "button"
             ]

      assert String.trim(html_attr(html, "[role=tabpanel]", "class")) == "hm-tabs-content"

      assert html |> LazyHTML.query("[role=tabpanel]") |> LazyHTML.text() |> String.trim() ==
               "Panel one"
    end

    test "hm_stepper renders indicators, labels and connectors" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_stepper orientation="vertical">
          <.hm_stepper_step state="completed" number={1} label="Account" />
          <.hm_stepper_connector state="completed" />
          <.hm_stepper_step state="active" number={2} label="Profile" description="Tell us more" />
        </.hm_stepper>
        """)

      assert html_attr(html, ".hm-stepper", "role") == "list"
      assert html_attr(html, ".hm-stepper", "data-orientation") == "vertical"
      assert count(html, ".hm-stepper-step[role=listitem]") == 2

      assert html |> LazyHTML.query(".hm-stepper-indicator") |> LazyHTML.attribute("data-state") ==
               ["completed", "active"]

      assert html
             |> LazyHTML.query(".hm-stepper-indicator [aria-hidden=true]")
             |> LazyHTML.text() == "✓"

      assert html
             |> LazyHTML.query(".hm-stepper-indicator span[style]")
             |> LazyHTML.text()
             |> String.trim() == "Completed"

      assert html
             |> LazyHTML.query(".hm-stepper-indicator[data-state=active]")
             |> LazyHTML.text()
             |> String.trim() == "2"

      assert html |> LazyHTML.query(".hm-stepper-label") |> Enum.map(&LazyHTML.text/1) == [
               "Account",
               "Profile"
             ]

      assert html |> LazyHTML.query(".hm-stepper-description") |> LazyHTML.text() ==
               "Tell us more"

      assert html_attr(html, ".hm-stepper-connector", "data-state") == "completed"
      assert html_attr(html, ".hm-stepper-connector", "aria-hidden") == "true"

      assert html_attr(html, ".hm-stepper-step[data-state=active]", "aria-current") == "step"
    end

    test "hm_stepper_step takes a custom completed label" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_stepper_step state="completed" number={1} label="Account" completed_label="Done" />
        """)

      assert html
             |> LazyHTML.query(".hm-stepper-indicator span[style]")
             |> LazyHTML.text()
             |> String.trim() ==
               "Done"
    end
  end

  describe "app shell, top bar and sidebar" do
    defp ignored_attrs(html, selector) do
      [mounted] = html |> LazyHTML.query(selector) |> LazyHTML.attribute("phx-mounted")
      [["ignore_attrs", %{"attrs" => attrs}]] = Jason.decode!(mounted)
      attrs
    end

    test "renders the Dispatch layout with React's markup" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_app_shell>
          <.hm_app_shell_header>
            <.hm_top_bar as="div">
              <.hm_top_bar_section>
                <.hm_app_shell_menu_button />
                <strong>Dispatch</strong>
              </.hm_top_bar_section>
              <.hm_top_bar_section align="right">
                <.link navigate="/supply-requests">Supply requests</.link>
                <.link navigate="/flights">Flights</.link>
                <.link href="/users/log_out" method="delete">Sign out</.link>
              </.hm_top_bar_section>
            </.hm_top_bar>
          </.hm_app_shell_header>
          <.hm_app_shell_sidebar>
            <.hm_sidebar aria-label="Main">
              <.hm_sidebar_section label="Admin">
                <.hm_sidebar_item navigate="/admin/users" active>Users</.hm_sidebar_item>
                <.hm_sidebar_item navigate="/admin/flights">Flight list</.hm_sidebar_item>
              </.hm_sidebar_section>
            </.hm_sidebar>
          </.hm_app_shell_sidebar>
          <.hm_app_shell_main>Users</.hm_app_shell_main>
          <.hm_app_shell_footer>© 2026</.hm_app_shell_footer>
        </.hm_app_shell>
        """)

      assert html_attr(html, "hm-app-shell", "style") == "display: contents"
      assert count(html, "hm-app-shell > div.hm-app-shell") == 1
      assert html_attr(html, ".hm-app-shell", "data-sidebar-collapsed") == nil
      assert ignored_attrs(html, ".hm-app-shell") == ["data-sidebar-open"]

      # One banner: the shell's <header>, with the top bar as a <div> inside.
      assert count(html, "header") == 1
      assert count(html, "header.hm-app-shell-header > div.hm-top-bar > .hm-top-bar-inner") == 1

      assert html |> LazyHTML.query(".hm-top-bar-section") |> LazyHTML.attribute("data-align") ==
               ["left", "right"]

      assert html
             |> LazyHTML.query(".hm-top-bar-section[data-align=right] a")
             |> Enum.map(&String.trim(LazyHTML.text(&1))) ==
               ["Supply requests", "Flights", "Sign out"]

      # The backdrop sits before the aside, both grid children of the shell.
      assert count(html, ".hm-app-shell > .hm-app-shell-backdrop + aside.hm-app-shell-sidebar") ==
               1

      assert count(html, "main.hm-app-shell-main") == 1
      assert count(html, "footer.hm-app-shell-footer") == 1

      assert html_attr(html, "nav.hm-sidebar", "aria-label") == "Main"
      assert html_attr(html, "nav.hm-sidebar", "data-width") == "md"
    end

    test "hm_app_shell marks a collapsed sidebar" do
      assigns = %{}
      html = parse(~H|<.hm_app_shell sidebar_collapsed>Shell</.hm_app_shell>|)
      assert html_attr(html, ".hm-app-shell", "data-sidebar-collapsed") == ""
    end

    test "hm_app_shell_sidebar keeps the drawer state across LiveView patches" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_app_shell_sidebar id="nav-drawer" aria-label="Site">Nav</.hm_app_shell_sidebar>
        """)

      assert html_attr(html, "aside", "id") == "nav-drawer"
      assert html_attr(html, "aside", "aria-label") == "Site"
      # Not a dialog until the script opens it as a drawer.
      assert html_attr(html, "aside", "role") == nil

      assert ignored_attrs(html, "aside") ==
               ~w(data-open data-starting-style data-ending-style role aria-modal aria-label tabindex)

      assert ignored_attrs(html, ".hm-app-shell-backdrop") ==
               ~w(data-open data-starting-style data-ending-style)
    end

    test "hm_app_shell_menu_button controls the sidebar and is named Menu" do
      assigns = %{}
      html = parse(~H|<.hm_app_shell_menu_button />|)
      button = "button.hm-app-shell-menu-button"

      assert html_attr(html, button, "type") == "button"
      assert html_attr(html, button, "aria-label") == "Menu"
      assert html_attr(html, button, "aria-haspopup") == "dialog"
      assert html_attr(html, button, "aria-expanded") == "false"
      assert html_attr(html, button, "aria-controls") == "app-shell-sidebar"
      assert html_attr(html, "#{button} svg", "aria-hidden") == "true"
      assert ignored_attrs(html, button) == ["aria-expanded", "data-popup-open"]
    end

    test "hm_app_shell_menu_button takes content, a label and another sidebar id" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_app_shell_menu_button controls="nav-drawer">Browse</.hm_app_shell_menu_button>
        <.hm_app_shell_menu_button id="b2" aria-label="Open navigation" />
        """)

      assert html_attr(html, "button:not(#b2)", "aria-label") == nil
      assert html_attr(html, "button:not(#b2)", "aria-controls") == "nav-drawer"

      assert html |> LazyHTML.query("button:not(#b2)") |> LazyHTML.text() |> String.trim() ==
               "Browse"

      assert html_attr(html, "#b2", "aria-label") == "Open navigation"
    end

    test "hm_top_bar is a header by default and can be fixed" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_top_bar fixed>
          <.hm_top_bar_section align="center">Dispatch</.hm_top_bar_section>
        </.hm_top_bar>
        """)

      assert html_attr(html, "header.hm-top-bar", "data-fixed") == ""
      assert html_attr(html, ".hm-top-bar-inner > .hm-top-bar-section", "data-align") == "center"
    end

    test "hm_sidebar can be collapsed and sized" do
      assigns = %{}
      html = parse(~H|<.hm_sidebar collapsed width="lg">Nav</.hm_sidebar>|)
      assert html_attr(html, "nav.hm-sidebar", "data-collapsed") == ""
      assert html_attr(html, "nav.hm-sidebar", "data-width") == "lg"
      assert html_attr(html, "hm-sidebar", "style") == "display: contents"
    end

    test "hm_sidebar_section is a group named by its label" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_sidebar_section label="Admin tools">A</.hm_sidebar_section>
        <.hm_sidebar_section id="ops" label="Admin tools">B</.hm_sidebar_section>
        <.hm_sidebar_section>C</.hm_sidebar_section>
        <.hm_sidebar_section label="設定">D</.hm_sidebar_section>
        """)

      [first, second, third, fourth] =
        LazyHTML.query(html, ".hm-sidebar-section") |> Enum.to_list()

      assert LazyHTML.attribute(first, "role") == ["group"]
      assert LazyHTML.attribute(first, "aria-labelledby") == ["sidebar-section-admin-tools-label"]

      assert html_attr(html, "#sidebar-section-admin-tools-label", "class") ==
               "hm-sidebar-section-label"

      assert LazyHTML.attribute(second, "aria-labelledby") == ["ops-label"]
      assert html |> LazyHTML.query("#ops-label") |> LazyHTML.text() == "Admin tools"

      assert LazyHTML.attribute(fourth, "aria-labelledby") == ["sidebar-section-設定-label"]

      assert LazyHTML.attribute(third, "role") == []
      assert count(third, ".hm-sidebar-section-label") == 0
    end

    test "hm_sidebar_item marks the current page and links with LiveView navigation" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_sidebar_item navigate="/admin/users" active>
          <:icon><svg id="users-icon"></svg></:icon>
          Users
        </.hm_sidebar_item>
        <.hm_sidebar_item patch="/admin/flights" replace>Flight list</.hm_sidebar_item>
        <.hm_sidebar_item href="https://example.com" target="_blank">Docs</.hm_sidebar_item>
        <.hm_sidebar_item phx-click="refresh">Refresh</.hm_sidebar_item>
        """)

      users = "a[href='/admin/users']"
      assert html_attr(html, users, "class") == "hm-sidebar-item"
      assert html_attr(html, users, "aria-current") == "page"
      assert html_attr(html, users, "data-active") == ""
      assert html_attr(html, users, "data-phx-link") == "redirect"
      assert html_attr(html, "#{users} > .hm-sidebar-item-icon", "aria-hidden") == "true"
      assert count(html, "#{users} > .hm-sidebar-item-icon > #users-icon") == 1

      assert html
             |> LazyHTML.query("#{users} > .hm-sidebar-item-label")
             |> LazyHTML.text()
             |> String.trim() == "Users"

      flights = "a[href='/admin/flights']"
      assert html_attr(html, flights, "data-phx-link") == "patch"
      assert html_attr(html, flights, "data-phx-link-state") == "replace"
      assert html_attr(html, flights, "aria-current") == nil
      assert html_attr(html, flights, "data-active") == nil
      assert count(html, "#{flights} .hm-sidebar-item-icon") == 0

      assert html_attr(html, "a[href='https://example.com']", "target") == "_blank"
      assert html_attr(html, "a[href='https://example.com']", "data-phx-link") == nil

      assert html_attr(html, "button.hm-sidebar-item", "type") == "button"
      assert html_attr(html, "button.hm-sidebar-item", "phx-click") == "refresh"
    end

    test "a disabled hm_sidebar_item can't be followed or clicked" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_sidebar_item navigate="/settings" disabled>Settings</.hm_sidebar_item>
        <.hm_sidebar_item disabled>Refresh</.hm_sidebar_item>
        """)

      assert html_attr(html, "a.hm-sidebar-item", "href") == nil
      assert html_attr(html, "a.hm-sidebar-item", "data-phx-link") == nil
      assert html_attr(html, "a.hm-sidebar-item", "aria-disabled") == "true"
      assert html_attr(html, "button.hm-sidebar-item", "disabled") == ""
    end
  end

  describe "menu" do
    test "hm_menu renders a menu button linked to a hidden, positioned menu" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_menu id="user-menu" side="top" data-test="root">
          <:trigger variant="ghost" size="sm" class="x-trigger" aria-label="Account">DB</:trigger>
          <.hm_menu_label>Account</.hm_menu_label>
          <.hm_menu_item navigate="/profile">Profile</.hm_menu_item>
          <.hm_menu_separator />
          <.hm_menu_item phx-click="sign_out" variant="danger">Sign out</.hm_menu_item>
        </.hm_menu>
        """)

      assert html_attr(html, "hm-menu", "side") == "top"
      assert html_attr(html, "hm-menu", "style") == "display: contents"

      trigger = "hm-menu > button"
      assert html_attr(html, trigger, "id") == "user-menu-trigger"
      assert html_attr(html, trigger, "type") == "button"
      assert html_attr(html, trigger, "class") == "hm-button x-trigger"
      assert html_attr(html, trigger, "data-variant") == "ghost"
      assert html_attr(html, trigger, "data-size") == "sm"
      assert html_attr(html, trigger, "aria-label") == "Account"
      assert html_attr(html, trigger, "aria-haspopup") == "menu"
      assert html_attr(html, trigger, "aria-expanded") == "false"
      assert html_attr(html, trigger, "aria-controls") == "user-menu"
      assert ignored_attrs(html, trigger) == ["aria-expanded", "data-popup-open"]

      positioner = "hm-menu > .hm-menu-positioner"
      assert html_attr(html, positioner, "hidden") == ""
      assert html_attr(html, positioner, "data-side") == "top"
      assert html_attr(html, positioner, "role") == "presentation"
      assert ignored_attrs(html, positioner) == ["hidden", "style", "data-side", "data-open"]

      menu = "#{positioner} > .hm-menu"
      assert html_attr(html, menu, "id") == "user-menu"
      assert html_attr(html, menu, "role") == "menu"
      assert html_attr(html, menu, "tabindex") == "-1"
      assert html_attr(html, menu, "data-side") == "top"
      assert html_attr(html, menu, "aria-labelledby") == "user-menu-trigger"
      assert html_attr(html, menu, "data-test") == "root"
      assert ignored_attrs(html, menu) == ["data-side", "data-open"]

      assert html_attr(html, "#{menu} > .hm-menu-label", "role") == nil
      assert html_attr(html, "#{menu} > .hm-menu-separator", "role") == "separator"
      assert count(html, "#{menu} > [role=menuitem]") == 2
    end

    test "hm_menu defaults to an outline trigger on the bottom" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_menu id="m"><:trigger>Actions</:trigger>Items</.hm_menu>
        """)

      assert html_attr(html, "hm-menu", "side") == "bottom"
      assert html_attr(html, "#m-trigger", "data-variant") == "outline"
      assert html_attr(html, "#m-trigger", "data-size") == "md"
    end

    test "hm_menu without a trigger renders inline" do
      assigns = %{}
      html = parse(~H|<.hm_menu class="x">
  <.hm_menu_item>Rename</.hm_menu_item>
</.hm_menu>|)

      assert count(html, "hm-menu > div.hm-menu.x[role=menu] > [role=menuitem]") == 1
      assert count(html, "[aria-haspopup], .hm-menu-positioner") == 0
    end

    test "hm_menu needs an id with a trigger" do
      assigns = %{}

      assert_raise ArgumentError, ~r/needs an id/, fn ->
        rendered_to_string(~H|<.hm_menu><:trigger>Actions</:trigger>Items</.hm_menu>|)
      end
    end

    test "hm_menu_item renders buttons and links with menuitem roles" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_menu_item phx-click="rename">Rename</.hm_menu_item>
        <.hm_menu_item variant="danger" disabled>Delete</.hm_menu_item>
        <.hm_menu_item navigate="/profile">Profile</.hm_menu_item>
        <.hm_menu_item patch="/?tab=2">Tab</.hm_menu_item>
        <.hm_menu_item href="/users/log_out" method="delete">Sign out</.hm_menu_item>
        <.hm_menu_item navigate="/billing" disabled>Billing</.hm_menu_item>
        """)

      assert html |> LazyHTML.query("[role=menuitem]") |> LazyHTML.attribute("class") ==
               List.duplicate("hm-menu-item", 6)

      assert html |> LazyHTML.query("[role=menuitem]") |> LazyHTML.attribute("data-variant") ==
               ~w(default danger default default default default)

      assert html_attr(html, "button[phx-click=rename]", "type") == "button"
      assert html_attr(html, "button[phx-click=rename]", "disabled") == nil

      assert html_attr(html, "button[data-variant=danger]", "disabled") == ""
      assert html_attr(html, "button[data-variant=danger]", "data-disabled") == ""

      assert html_attr(html, "a[href='/profile']", "data-phx-link") == "redirect"
      assert html_attr(html, "a[href='/?tab=2']", "data-phx-link") == "patch"
      assert html_attr(html, "a[href='/users/log_out']", "data-method") == "delete"

      billing = "a:not([href])"
      assert html_attr(html, billing, "aria-disabled") == "true"
      assert html_attr(html, billing, "data-disabled") == ""

      for item <- LazyHTML.query(html, "[role=menuitem]") do
        assert ignored_attrs(item, "*") == ["tabindex", "data-highlighted"]
      end
    end
  end

  describe "typography" do
    test "hm_heading defaults to h2 with the level's size" do
      assigns = %{}
      html = parse(~H"<.hm_heading>Title</.hm_heading>")
      assert String.trim(html_attr(html, "h2", "class")) == "hm-typography-heading"
      assert html_attr(html, "h2", "data-size") == "3xl"

      html = parse(~H"<.hm_heading level={1}>Title</.hm_heading>")
      assert html_attr(html, "h1", "data-size") == "4xl"

      html = parse(~H|<.hm_heading level={4} size="sm">Title</.hm_heading>|)
      assert html_attr(html, "h4", "data-size") == "sm"
    end

    test "hm_text renders a p with size md by default" do
      assigns = %{}
      html = parse(~H"<.hm_text>Body</.hm_text>")
      assert String.trim(html_attr(html, "p", "class")) == "hm-typography-text"
      assert html_attr(html, "p", "data-size") == "md"
      assert html_attr(html, "p", "data-truncate") == nil

      html = parse(~H|<.hm_text as="span" weight="bold" color="muted" truncate>Body</.hm_text>|)
      assert html_attr(html, "span", "data-weight") == "bold"
      assert html_attr(html, "span", "data-color") == "muted"
      assert html_attr(html, "span", "data-truncate") == ""
    end
  end

  describe "content" do
    test "hm_empty_state composes its parts" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_empty_state size="lg">
          <.hm_empty_state_icon>*</.hm_empty_state_icon>
          <.hm_empty_state_title>No items</.hm_empty_state_title>
          <.hm_empty_state_description>Add one.</.hm_empty_state_description>
          <.hm_empty_state_action><button>Add</button></.hm_empty_state_action>
        </.hm_empty_state>
        """)

      assert html_attr(html, ".hm-empty-state", "data-size") == "lg"
      assert count(html, "h3.hm-empty-state-title") == 1
      assert count(html, "p.hm-empty-state-description") == 1
      assert count(html, ".hm-empty-state-action > button") == 1
    end

    test "hm_data_grid flags" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_data_grid_wrapper>
          <.hm_data_grid striped>
            <tbody>
              <tr>
                <td>1</td>
              </tr>
            </tbody>
          </.hm_data_grid>
        </.hm_data_grid_wrapper>
        """)

      assert count(html, ".hm-data-grid-wrapper > table.hm-data-grid") == 1
      assert html_attr(html, "table", "data-striped") == ""
      assert html_attr(html, "table", "data-hoverable") == nil
    end

    defp upload(opts \\ []) do
      socket =
        Phoenix.LiveView.allow_upload(
          %Phoenix.LiveView.Socket{},
          :avatar,
          Keyword.merge([accept: ~w(.png .jpg), max_entries: 3], opts)
        )

      socket.assigns.uploads.avatar
    end

    test "hm_file_upload renders the LiveView upload's input inside the drop zone" do
      assigns = %{upload: upload()}

      html =
        parse(~H"""
        <.hm_file_upload upload={@upload} aria-describedby="help" />
        """)

      ref = assigns.upload.ref
      # The zone takes drops for the upload; the script makes it the button.
      assert html_attr(html, "hm-file-upload > .hm-file-upload", "phx-drop-target") == ref
      assert html_attr(html, ".hm-file-upload", "aria-describedby") == "help"
      assert html_attr(html, ".hm-file-upload", "role") == nil
      assert html_attr(html, ".hm-file-upload", "phx-mounted") =~ "data-drag-active"
      # The real input, visible and reachable until the script hides it.
      input = ".hm-file-upload > input[type=file]"
      assert html_attr(html, input, "id") == ref
      assert html_attr(html, input, "accept") == ".png,.jpg"
      assert html_attr(html, input, "multiple") == ""
      assert html_attr(html, input, "hidden") == nil
      assert html_attr(html, input, "phx-mounted") =~ "aria-hidden"
      # React's default text, and the status region the chosen files are announced in.
      assert LazyHTML.text(LazyHTML.query(html, ".hm-file-upload-placeholder")) =~
               "Drop files here or click to browse"

      assert html_attr(html, "hm-file-upload > [role=status]", "id") == "#{ref}-status"
      assert html_attr(html, "hm-file-upload", "data-selected-text") == "%{files} selected"
    end

    test "a disabled hm_file_upload disables its input and takes no drops" do
      assigns = %{upload: upload(max_entries: 1)}

      html =
        parse(~H"""
        <.hm_file_upload upload={@upload} disabled>Upload</.hm_file_upload>
        """)

      assert html_attr(html, ".hm-file-upload", "aria-disabled") == "true"
      assert html_attr(html, ".hm-file-upload", "phx-drop-target") == nil
      assert html_attr(html, "input[type=file]", "disabled") == ""
      assert html_attr(html, "input[type=file]", "multiple") == nil
      assert LazyHTML.text(LazyHTML.query(html, ".hm-file-upload")) =~ "Upload"
      assert count(html, ".hm-file-upload-placeholder") == 0
    end

    test "hm_file_upload and hm_stat" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_file_upload disabled>
          <.hm_file_upload_placeholder>Drop files</.hm_file_upload_placeholder>
        </.hm_file_upload>
        <.hm_stat>
          <.hm_stat_label>Revenue</.hm_stat_label>
          <.hm_stat_value>$1M</.hm_stat_value>
        </.hm_stat>
        """)

      assert html_attr(html, ".hm-file-upload", "data-disabled") == ""
      assert count(html, ".hm-file-upload > .hm-file-upload-placeholder") == 1
      assert count(html, ".hm-stat > .hm-stat-label + .hm-stat-value") == 1
    end
  end

  describe "table, pagination and breadcrumbs" do
    defp users(n) do
      for i <- 1..n//1, do: %{id: i, name: "User #{i}", email: "u#{i}@example.com", role: "Pilot"}
    end

    defp texts_of(html, selector),
      do: html |> LazyHTML.query(selector) |> Enum.map(&(&1 |> LazyHTML.text() |> String.trim()))

    test "hm_table renders header and body rows with React's classes" do
      assigns = %{users: users(3)}

      html =
        parse(~H"""
        <.hm_table id="users" rows={@users} row_id={&"user-#{&1.id}"} aria-label="Users" striped>
          <:col :let={user} label="Name">{user.name}</:col>
          <:col :let={user} label="Email" class="email">{user.email}</:col>
          <:col :let={user} label="Role">{user.role}</:col>
        </.hm_table>
        """)

      assert count(html, ".hm-table-responsive > table.hm-table") == 1
      assert html_attr(html, "table", "data-striped") == ""
      assert html_attr(html, "table", "data-hoverable") == nil
      assert html_attr(html, "table", "aria-label") == "Users"

      assert texts_of(html, "thead.hm-table-head > tr.hm-table-row > th") == [
               "Name",
               "Email",
               "Role"
             ]

      assert html |> LazyHTML.query("th.hm-table-header-cell") |> LazyHTML.attribute("scope") ==
               ~w(col col col)

      assert html_attr(html, "tbody.hm-table-body", "id") == "users"
      assert html_attr(html, "tbody.hm-table-body", "phx-update") == nil

      assert html |> LazyHTML.query("tbody > tr.hm-table-row") |> LazyHTML.attribute("id") ==
               ~w(user-1 user-2 user-3)

      assert count(html, "tbody td.hm-table-cell") == 9
      assert texts_of(html, "td.email") == ~w(u1@example.com u2@example.com u3@example.com)
      assert count(html, ".hm-table-empty") == 0
    end

    test "hm_table's responsive wrapper is a focusable region named like the table" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_table id="a" rows={[]} aria-label="Users"><:col label="N" /></.hm_table>
        <.hm_table id="b" rows={[]} aria-labelledby="title"><:col label="N" /></.hm_table>
        <.hm_table id="c" rows={[]}><:col label="N" /></.hm_table>
        <.hm_table id="d" rows={[]} responsive={false}><:col label="N" /></.hm_table>
        """)

      wrappers = LazyHTML.query(html, ".hm-table-responsive")
      assert LazyHTML.attribute(wrappers, "tabindex") == ~w(0 0 0)
      assert LazyHTML.attribute(wrappers, "role") == ~w(region region)
      assert LazyHTML.attribute(wrappers, "aria-label") == ["Users"]
      assert LazyHTML.attribute(wrappers, "aria-labelledby") == ["title"]
      assert count(html, ".hm-table") == 4
      assert count(html, ".hm-table-responsive > .hm-table") == 3

      # harmonium.js keeps the Tab stop only while the table overflows, and
      # LiveView leaves those attributes to it.
      assert count(html, "hm-scroll-region[style='display: contents'] > .hm-table-responsive") ==
               3

      [mounted | _] =
        html |> LazyHTML.query(".hm-table-responsive") |> LazyHTML.attribute("phx-mounted")

      assert [["ignore_attrs", %{"attrs" => ~w(tabindex role aria-label aria-labelledby)}]] =
               Jason.decode!(mounted)
    end

    test "hm_table shows the empty slot in a full-width row when there are no rows" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_table id="users" rows={[]}>
          <:col label="Name" />
          <:col label="Email" />
          <:action>Edit</:action>
          <:empty>No users yet.</:empty>
        </.hm_table>
        """)

      assert count(html, "tbody.hm-table-body > tr") == 0
      assert count(html, "tbody.hm-table-body + tbody.hm-table-empty") == 1
      assert html_attr(html, ".hm-table-empty td.hm-table-cell", "colspan") == "3"
      assert texts_of(html, ".hm-table-empty td") == ["No users yet."]

      html =
        parse(~H"""
        <.hm_table id="users" rows={[1]}>
          <:col :let={n} label="N">{n}</:col>
          <:empty>No users yet.</:empty>
        </.hm_table>
        """)

      assert count(html, ".hm-table-empty") == 0
    end

    test "hm_table with a stream sets phx-update and takes row ids from the stream" do
      assigns = %{
        streams: %{users: Phoenix.LiveView.LiveStream.new(:users, "0", users(2), [])}
      }

      html =
        parse(~H"""
        <.hm_table id="users" rows={@streams.users} row_click={fn {id, _} -> "show-#{id}" end}>
          <:col :let={{_id, user}} label="Name">{user.name}</:col>
          <:action :let={{id, _user}}><button phx-value-id={id}>Delete</button></:action>
          <:empty>No users yet.</:empty>
        </.hm_table>
        """)

      assert html_attr(html, "tbody#users", "phx-update") == "stream"

      assert html |> LazyHTML.query("tbody#users > tr") |> LazyHTML.attribute("id") ==
               ~w(users-1 users-2)

      assert html |> LazyHTML.query("tbody#users > tr") |> LazyHTML.attribute("data-clickable") ==
               ["", ""]

      assert html_attr(html, "#users-1 td:first-child", "phx-click") == "show-users-1"

      # The first column is a button that runs the same click, for the keyboard.
      assert html_attr(html, "#users-1 td:first-child > button.hm-table-row-link", "phx-click") ==
               "show-users-1"

      assert html_attr(html, "#users-1 td:first-child > button", "type") == "button"
      assert texts_of(html, "#users-1 td:first-child > button") == ["User 1"]
      assert count(html, "#users-1 td:last-child .hm-table-row-link") == 0
      assert html_attr(html, "#users-1 td:last-child button", "phx-value-id") == "users-1"
      assert html_attr(html, "#users-1 td:last-child", "phx-click") == nil
      assert count(html, "#users-1 td:last-child > .hm-group[data-gap=sm]") == 1
      assert texts_of(html, "thead th .hm-table-visually-hidden") == ["Actions"]

      # A stream's rows aren't known on later renders, so its empty row is
      # always rendered; CSS shows it only while the body has no rows.
      assert count(html, "tbody#users + tbody.hm-table-empty") == 1
    end

    test "hm_table's row_navigate and row_patch link the first column and click the rest" do
      assigns = %{users: users(2)}

      html =
        parse(~H"""
        <.hm_table id="u" rows={@users} row_id={&"u-#{&1.id}"} row_navigate={&"/users/#{&1.id}"}>
          <:col :let={user} label="Name">{user.name}</:col>
          <:col :let={user} label="Email">{user.email}</:col>
          <:action><button>Delete</button></:action>
        </.hm_table>
        """)

      assert html_attr(html, "#u-1 td:first-child > a.hm-table-row-link", "href") == "/users/1"
      assert html_attr(html, "#u-1 td:first-child > a", "data-phx-link") == "redirect"
      assert texts_of(html, "#u-2 td:first-child > a") == ["User 2"]
      assert html_attr(html, "#u-1", "data-clickable") == ""
      # The link cell has no phx-click, so a click on the link isn't followed twice.
      assert html_attr(html, "#u-1 td:first-child", "phx-click") == nil

      assert [["navigate", %{"href" => "/users/1"}]] =
               Jason.decode!(html_attr(html, "#u-1 td:nth-child(2)", "phx-click"))

      assert html_attr(html, "#u-1 td:last-child", "phx-click") == nil
      assert count(html, "button.hm-table-row-link") == 0

      html =
        parse(~H"""
        <.hm_table id="u" rows={@users} row_id={&"u-#{&1.id}"} row_patch={&"/users?open=#{&1.id}"}>
          <:col :let={user} label="Name">{user.name}</:col>
          <:col :let={user} label="Email">{user.email}</:col>
        </.hm_table>
        """)

      assert html_attr(html, "#u-2 td:first-child > a", "href") == "/users?open=2"
      assert html_attr(html, "#u-2 td:first-child > a", "data-phx-link") == "patch"

      assert [["patch", %{"href" => "/users?open=2"}]] =
               Jason.decode!(html_attr(html, "#u-2 td:nth-child(2)", "phx-click"))
    end

    test "hm_table rows without a row action aren't clickable" do
      assigns = %{users: users(1)}

      html =
        parse(~H"""
        <.hm_table id="u" rows={@users}>
          <:col :let={user} label="Name">{user.name}</:col>
        </.hm_table>
        """)

      assert count(html, ".hm-table-row-link") == 0
      assert count(html, "[data-clickable]") == 0
      assert count(html, "[phx-click]") == 0
    end

    test "hm_table takes one row action, as a function" do
      assigns = %{}

      assert_raise ArgumentError, ~r/only one of row_click, row_navigate or row_patch/, fn ->
        rendered_to_string(~H"""
        <.hm_table id="u" rows={[1]} row_click={& &1} row_navigate={&"/#{&1}"}>
          <:col label="N" />
        </.hm_table>
        """)
      end

      assert_raise ArgumentError, ~r/row_navigate must be a function/, fn ->
        rendered_to_string(~H"""
        <.hm_table id="u" rows={[1]} row_navigate="/users"><:col label="N" /></.hm_table>
        """)
      end
    end

    test "hm_table passes rows through row_item" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_table id="t" rows={[{1, "a"}]} row_item={&elem(&1, 1)}>
          <:col :let={letter} label="Letter">{letter}</:col>
        </.hm_table>
        """)

      assert texts_of(html, "tbody td") == ["a"]
    end

    defp pagination(page, total, opts \\ []) do
      assigns = %{page: page, total: total, max: Keyword.get(opts, :max_visible, 5)}

      parse(~H"""
      <.hm_pagination
        page={@page}
        total_pages={@total}
        max_visible={@max}
        patch={&"/users?page=#{&1}"}
      />
      """)
    end

    defp page_items(html) do
      html
      |> LazyHTML.query(".hm-pagination > *")
      |> Enum.map(&(&1 |> LazyHTML.text() |> String.trim()))
    end

    test "hm_pagination renders patch links with the current page announced" do
      html = pagination(2, 4)

      assert html_attr(html, "nav.hm-pagination", "aria-label") == "Pagination"
      assert page_items(html) == ["‹", "1", "2", "3", "4", "›"]

      assert html |> LazyHTML.query("a.hm-pagination-button") |> LazyHTML.attribute("href") ==
               Enum.map([1, 1, 2, 3, 4, 3], &"/users?page=#{&1}")

      assert html
             |> LazyHTML.query("a.hm-pagination-button")
             |> LazyHTML.attribute("data-phx-link")
             |> Enum.uniq() == ["patch"]

      assert html_attr(html, "[aria-current]", "aria-current") == "page"
      assert texts_of(html, "a[aria-current=page][data-active]") == ["2"]
      assert html_attr(html, "a[aria-label='Previous page']", "href") == "/users?page=1"
      assert html_attr(html, "a[aria-label='Next page']", "href") == "/users?page=3"
      assert count(html, "button") == 0
    end

    test "hm_pagination disables Previous on the first page and Next on the last" do
      html = pagination(1, 4)
      assert html_attr(html, "button[aria-label='Previous page']", "disabled") == ""

      assert html_attr(html, "button[aria-label='Previous page']", "class") ==
               "hm-pagination-button"

      assert count(html, "a[aria-label='Previous page']") == 0
      assert count(html, "a[aria-label='Next page']") == 1

      html = pagination(4, 4)
      assert html_attr(html, "button[aria-label='Next page']", "disabled") == ""
      assert count(html, "a[aria-label='Next page']") == 0
      assert count(html, "a[aria-label='Previous page']") == 1

      html = pagination(1, 1)
      assert count(html, "button[disabled]") == 2
      assert page_items(html) == ["‹", "1", "›"]
    end

    test "hm_pagination windows the pages with ellipses, as React does" do
      assert page_items(pagination(1, 20)) == ["‹", "1", "2", "3", "4", "…", "20", "›"]
      assert page_items(pagination(10, 20)) == ["‹", "1", "…", "9", "10", "11", "…", "20", "›"]
      assert page_items(pagination(20, 20)) == ["‹", "1", "…", "17", "18", "19", "20", "›"]
      assert page_items(pagination(4, 20)) == ["‹", "1", "…", "3", "4", "5", "…", "20", "›"]
      assert page_items(pagination(3, 20)) == ["‹", "1", "2", "3", "4", "…", "20", "›"]
      assert page_items(pagination(5, 10, max_visible: 2)) == ["‹", "5", "6", "›"]
      assert page_items(pagination(10, 10, max_visible: 1)) == ["‹", "10", "›"]
      assert count(pagination(10, 20), "[aria-hidden=true].hm-pagination-ellipsis") == 2
    end

    test "hm_pagination clamps out-of-range pages" do
      html = pagination(9, 4)
      assert texts_of(html, "[aria-current=page]") == ["4"]
      assert count(html, "button[aria-label='Next page'][disabled]") == 1

      html = pagination(0, 0)
      assert texts_of(html, "[aria-current=page]") == ["1"]
    end

    test "hm_pagination takes navigate, href, labels and replace" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_pagination
          page={2}
          total_pages={3}
          navigate={&"/p/#{&1}"}
          replace
          label="Pages"
          previous_label="Précédent"
          next_label="Suivant"
          id="pages"
        />
        """)

      assert html_attr(html, "nav#pages", "aria-label") == "Pages"
      assert html_attr(html, "a[aria-label='Précédent']", "href") == "/p/1"
      assert html_attr(html, "a[aria-label='Suivant']", "data-phx-link") == "redirect"
      assert html_attr(html, "a[aria-label='Suivant']", "data-phx-link-state") == "replace"

      html = parse(~H|<.hm_pagination page={2} total_pages={3} href={&"/p/#{&1}"} />|)
      assert html_attr(html, "a[aria-current]", "href") == "/p/2"
      assert html_attr(html, "a[aria-current]", "data-phx-link") == nil
    end

    test "hm_pagination with on_page_change renders buttons that send the page" do
      assigns = %{}

      html = parse(~H|<.hm_pagination page={1} total_pages={3} on_page_change="paginate" />|)

      assert count(html, "a") == 0

      assert html
             |> LazyHTML.query("button:not([disabled])")
             |> LazyHTML.attribute("phx-value-page") ==
               ~w(1 2 3 2)

      assert html_attr(html, "button[aria-current=page]", "phx-click") == "paginate"
      assert html_attr(html, "button[aria-label='Previous page']", "phx-click") == nil

      assert html |> LazyHTML.query("button") |> LazyHTML.attribute("type") |> Enum.uniq() == [
               "button"
             ]
    end

    test "hm_pagination needs exactly one target" do
      assigns = %{}

      assert_raise ArgumentError,
                   ~r/exactly one of patch, navigate, href or on_page_change/,
                   fn ->
                     rendered_to_string(~H|<.hm_pagination page={1} total_pages={3} />|)
                   end

      assert_raise ArgumentError, ~r/exactly one/, fn ->
        rendered_to_string(
          ~H|<.hm_pagination page={1} total_pages={3} href={&"/#{&1}"} on_page_change="p" />|
        )
      end

      assert_raise ArgumentError, ~r/patch must be a function/, fn ->
        rendered_to_string(~H|<.hm_pagination page={1} total_pages={3} patch="/users" />|)
      end
    end

    test "hm_breadcrumbs links each step except the current page" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_breadcrumbs>
          <:item navigate="/requests">Supply requests</:item>
          <:item patch="/requests/7" class="x-step" data-test="req">200 cases of water to KBTR</:item>
          <:item>Flight 3</:item>
        </.hm_breadcrumbs>
        """)

      assert html_attr(html, "nav.hm-breadcrumbs", "aria-label") == "Breadcrumb"

      assert texts_of(html, "ol.hm-breadcrumbs-list > li.hm-breadcrumbs-item > :first-child") ==
               ["Supply requests", "200 cases of water to KBTR", "Flight 3"]

      assert html |> LazyHTML.query("a.hm-breadcrumbs-link") |> LazyHTML.attribute("href") ==
               ["/requests", "/requests/7"]

      assert html_attr(html, "a[href='/requests']", "data-phx-link") == "redirect"
      assert html_attr(html, "a.x-step", "data-phx-link") == "patch"
      assert html_attr(html, "a.x-step", "data-test") == "req"

      assert String.trim(html_attr(html, "span[aria-current=page]", "class")) ==
               "hm-breadcrumbs-link hm-breadcrumbs-active"

      assert texts_of(html, "[aria-current]") == ["Flight 3"]
      assert texts_of(html, ".hm-breadcrumbs-separator[aria-hidden=true]") == ["/", "/"]
    end

    test "hm_breadcrumbs takes current, a separator and a label" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_breadcrumbs separator="›" label="Fil d'Ariane">
          <:item href="/">Home</:item>
          <:item href="/flights/3" current target="_blank">Flight 3</:item>
          <:item href="/flights/3/edit" current={false}>Edit</:item>
        </.hm_breadcrumbs>
        """)

      assert html_attr(html, "nav", "aria-label") == "Fil d'Ariane"
      assert texts_of(html, ".hm-breadcrumbs-separator") == ["›", "›"]
      assert texts_of(html, "span[aria-current=page]") == ["Flight 3"]
      assert html_attr(html, "span[aria-current=page]", "href") == nil
      assert html_attr(html, "span[aria-current=page]", "target") == nil
      assert html |> LazyHTML.query("a") |> LazyHTML.attribute("href") == ["/", "/flights/3/edit"]
    end
  end

  describe "forms" do
    defp build_form(params, errors \\ []) do
      to_form(params, as: :user, errors: errors)
    end

    test "hm_input fills id, name and value from a form field" do
      assigns = %{form: build_form(%{"email" => "ada@example.com"})}
      html = parse(~H|<.hm_input field={@form[:email]} type="email" placeholder="Email" />|)

      assert html_attr(html, "input", "id") == "user_email"
      assert html_attr(html, "input", "name") == "user[email]"
      assert html_attr(html, "input", "value") == "ada@example.com"
      assert html_attr(html, "input", "type") == "email"
      assert html_attr(html, "input", "placeholder") == "Email"
      assert html_attr(html, "input", "data-size") == "md"
      assert html_attr(html, "input", "aria-invalid") == nil
    end

    test "explicit attributes win over the form field" do
      assigns = %{form: build_form(%{"email" => "ada@example.com"})}
      html = parse(~H|<.hm_input field={@form[:email]} id="custom" value="other" />|)

      assert html_attr(html, "input", "id") == "custom"
      assert html_attr(html, "input", "value") == "other"
      assert html_attr(html, "input", "name") == "user[email]"
    end

    test "errors on a used field mark the control invalid" do
      assigns = %{
        form:
          build_form(%{"email" => ""},
            email: {"must be at least %{count} characters", [count: 3]}
          )
      }

      html =
        parse(~H"""
        <.hm_field field={@form[:email]}>
          <.hm_field_label field={@form[:email]}>Email</.hm_field_label>
          <.hm_input field={@form[:email]} />
          <.hm_field_error field={@form[:email]} />
        </.hm_field>
        """)

      assert html_attr(html, ".hm-field", "data-error") == ""
      assert html_attr(html, "label", "for") == "user_email"
      assert html_attr(html, "input", "aria-invalid") == "true"
      assert html_attr(html, "input", "aria-errormessage") == "user_email-error"
      assert html_attr(html, ".hm-field-error", "id") == "user_email-error"
      assert html_attr(html, ".hm-field-error", "role") == "alert"

      assert html |> LazyHTML.query(".hm-field-error") |> LazyHTML.text() |> String.trim() ==
               "must be at least 3 characters"
    end

    test "errors on an unused field are not shown" do
      assigns = %{form: build_form(%{}, email: {"can't be blank", []})}

      html =
        parse(~H"""
        <.hm_field field={@form[:email]}>
          <.hm_input field={@form[:email]} />
          <.hm_field_error field={@form[:email]} />
        </.hm_field>
        """)

      assert html_attr(html, ".hm-field", "data-error") == nil
      assert html_attr(html, "input", "aria-invalid") == nil
      assert count(html, ".hm-field-error") == 0
    end

    test "hm_field_error renders explicit errors and inner blocks" do
      assigns = %{}
      html = parse(~H|<.hm_field_error errors={["Too short", "Taken"]} />|)
      assert count(html, ".hm-field-error br") == 1
      assert html |> LazyHTML.query(".hm-field-error") |> LazyHTML.text() =~ "Too short"
      assert html |> LazyHTML.query(".hm-field-error") |> LazyHTML.text() =~ "Taken"

      html = parse(~H"<.hm_field_error>Required</.hm_field_error>")

      assert html |> LazyHTML.query(".hm-field-error") |> LazyHTML.text() |> String.trim() ==
               "Required"
    end

    test "hm_input accepts plain errors without a form" do
      assigns = %{}
      html = parse(~H|<.hm_input name="q" errors={["Invalid"]} size="sm" />|)
      assert html_attr(html, "input", "aria-invalid") == "true"
      assert html_attr(html, "input", "aria-errormessage") == nil
      assert html_attr(html, "input", "data-size") == "sm"
    end

    test "hm_textarea renders the field value as content" do
      assigns = %{form: build_form(%{"bio" => "Hello <world>"})}
      html = parse(~H|<.hm_textarea field={@form[:bio]} rows="4" />|)

      assert html_attr(html, "textarea", "name") == "user[bio]"
      assert html_attr(html, "textarea", "id") == "user_bio"
      assert html_attr(html, "textarea", "rows") == "4"
      assert html |> LazyHTML.query("textarea") |> LazyHTML.text() == "Hello <world>"
    end

    test "hm_select submits an empty value while nothing is chosen" do
      assigns = %{form: to_form(%{}, as: "user")}

      html =
        parse(~H"""
        <.hm_select field={@form[:role]} placeholder="Pick one" options={["admin"]} disabled form="f" />
        <.hm_select field={@form[:tags]} multiple options={["a"]} />
        <.hm_select field={@form[:plain]} options={["a"]} />
        """)

      role = "input[type=hidden][name='user[role]']"
      assert html_attr(html, role, "value") == ""
      assert html_attr(html, role, "disabled") == ""
      assert html_attr(html, role, "form") == "f"
      assert html_attr(html, "input[name='user[tags][]']", "value") == ""
      assert count(html, "input") == 2
    end

    test "hm_select renders options with the field value selected" do
      assigns = %{form: build_form(%{"role" => "admin"})}

      html =
        parse(~H"""
        <.hm_select
          field={@form[:role]}
          placeholder="Choose a role"
          options={[{"Admin", "admin"}, {"Member", "member"}]}
        />
        """)

      assert html_attr(html, "select", "name") == "user[role]"
      assert html_attr(html, "select", "data-size") == "md"
      assert html_attr(html, "option[selected]", "value") == "admin"
      assert html_attr(html, "option[disabled]", "value") == ""
    end

    test "hm_select selects the placeholder without a value and suffixes multiple names" do
      assigns = %{form: build_form(%{})}

      html =
        parse(~H|<.hm_select field={@form[:role]} placeholder="Choose" options={["a", "b"]} />|)

      assert html_attr(html, "option[selected]", "value") == ""

      html = parse(~H|<.hm_select field={@form[:tags]} multiple options={["a", "b"]} />|)
      assert html_attr(html, "select", "name") == "user[tags][]"
      assert html_attr(html, "select", "multiple") == ""
    end

    test "hm_select renders inner options" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_select name="size">
          <option value="s">Small</option>
        </.hm_select>
        """)

      assert html_attr(html, "option", "value") == "s"
    end
  end

  describe "date and time pickers" do
    test "render native date and time inputs with React's classes and the field's ISO values" do
      assigns = %{
        form: flight_form(%{"departs_on" => ~D[2026-12-26], "departs_at" => ~T[09:00:00]})
      }

      html =
        parse(~H"""
        <.hm_date_picker field={@form[:departs_on]} size="lg" required />
        <.hm_time_picker field={@form[:departs_at]} />
        """)

      assert html_attr(html, "input.hm-date-picker", "type") == "date"
      assert html_attr(html, "input.hm-date-picker", "name") == "flight[departs_on]"
      assert html_attr(html, "input.hm-date-picker", "id") == "flight_departs_on"
      assert html_attr(html, "input.hm-date-picker", "value") == "2026-12-26"
      assert html_attr(html, "input.hm-date-picker", "data-size") == "lg"
      assert html_attr(html, "input.hm-date-picker", "required") == ""
      assert html_attr(html, "input.hm-time-picker", "type") == "time"
      assert html_attr(html, "input.hm-time-picker", "value") == "09:00"
      assert html_attr(html, "input.hm-time-picker", "data-size") == "md"
    end

    test "keep submitted strings and show seconds only when the time has them" do
      assigns = %{form: flight_form(%{"departs_on" => "2026-12-26", "departs_at" => "09:00"})}

      html =
        parse(~H"""
        <.hm_date_picker field={@form[:departs_on]} />
        <.hm_time_picker field={@form[:departs_at]} />
        <.hm_time_picker name="t" value={~T[09:00:30.250]} step="1" />
        """)

      assert html_attr(html, "input.hm-date-picker", "value") == "2026-12-26"
      assert html_attr(html, "input[name='flight[departs_at]']", "value") == "09:00"
      assert html_attr(html, "input[name=t]", "value") == "09:00:30"
      assert html_attr(html, "input[name=t]", "step") == "1"
    end

    test "take min and max as structs or strings" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_date_picker name="d" min={~D[2026-12-21]} max="2027-12-31" />
        <.hm_time_picker name="t" min={~T[06:00:00]} max="22:00" />
        """)

      assert html_attr(html, "input[name=d]", "min") == "2026-12-21"
      assert html_attr(html, "input[name=d]", "max") == "2027-12-31"
      assert html_attr(html, "input[name=t]", "min") == "06:00"
      assert html_attr(html, "input[name=t]", "max") == "22:00"
    end

    test "show errors once used, linked to hm_field_error" do
      errors = [departs_on: {"can't be blank", [validation: :required]}]
      assigns = %{form: flight_form(%{}, errors)}

      html =
        parse(~H"""
        <.hm_date_picker field={@form[:departs_on]} />
        <.hm_field_error field={@form[:departs_on]} />
        """)

      assert html_attr(html, "input", "aria-invalid") == nil
      assert count(html, ".hm-field-error") == 0

      assigns = %{form: flight_form(%{"departs_on" => ""}, errors)}

      html =
        parse(~H"""
        <.hm_date_picker field={@form[:departs_on]} />
        <.hm_field_error field={@form[:departs_on]} />
        """)

      assert html_attr(html, "input", "aria-invalid") == "true"
      assert html_attr(html, "input", "aria-errormessage") == "flight_departs_on-error"
      assert html_attr(html, ".hm-field-error", "id") == "flight_departs_on-error"
      assert LazyHTML.text(LazyHTML.query(html, ".hm-field-error")) =~ "can't be blank"
    end
  end

  describe "checkbox, radio group and switch" do
    defp signup_form(params, errors \\ []), do: to_form(params, as: :signup, errors: errors)

    test "hm_checkbox submits \"false\" unchecked and \"true\" checked" do
      assigns = %{form: signup_form(%{"terms" => "false"})}

      html =
        parse(
          ~H|<.hm_checkbox field={@form[:terms]} label="I agree to the pilot liability terms" />|
        )

      [hidden, box] = html |> LazyHTML.query("input") |> Enum.to_list()
      assert LazyHTML.attribute(hidden, "type") == ["hidden"]
      assert LazyHTML.attribute(hidden, "name") == ["signup[terms]"]
      assert LazyHTML.attribute(hidden, "value") == ["false"]
      assert LazyHTML.attribute(box, "type") == ["checkbox"]
      assert LazyHTML.attribute(box, "name") == ["signup[terms]"]
      assert LazyHTML.attribute(box, "value") == ["true"]
      assert LazyHTML.attribute(box, "id") == ["signup_terms"]
      assert LazyHTML.attribute(box, "class") == ["hm-checkbox-input"]
      assert LazyHTML.attribute(box, "checked") == []

      assert html_attr(
               html,
               "label.hm-checkbox > .hm-checkbox-input + .hm-checkbox-indicator",
               "aria-hidden"
             ) == "true"

      assert html |> LazyHTML.query(".hm-checkbox-label") |> LazyHTML.text() |> String.trim() ==
               "I agree to the pilot liability terms"
    end

    test "hm_checkbox is checked from the field value as Phoenix normalizes it" do
      for {value, checked} <- [
            {"true", true},
            {true, true},
            {"on", false},
            {false, false},
            {nil, false}
          ] do
        assigns = %{form: signup_form(%{"terms" => value})}
        html = parse(~H|<.hm_checkbox field={@form[:terms]} />|)

        assert html_attr(html, "input[type=checkbox]", "checked") != nil == checked,
               "value #{inspect(value)}"
      end

      assigns = %{}
      html = parse(~H|<.hm_checkbox name="t" value="false" checked />|)
      assert html_attr(html, "input[type=checkbox]", "checked") == ""

      html = parse(~H|<.hm_checkbox name="t" value="on" checked_value="on" />|)
      assert html_attr(html, "input[type=checkbox]", "checked") == ""
      assert html_attr(html, "input[type=checkbox]", "value") == "on"
    end

    test "hm_checkbox with unchecked_value nil submits nothing while unchecked" do
      assigns = %{}

      html =
        parse(
          ~H|<.hm_checkbox name="tags[]" checked_value="ops" unchecked_value={nil} checked>Ops</.hm_checkbox>|
        )

      assert count(html, "input[type=hidden]") == 0
      assert html_attr(html, "input", "name") == "tags[]"
      assert html_attr(html, "input", "value") == "ops"
      assert html_attr(html, "input", "checked") == ""

      assert html |> LazyHTML.query(".hm-checkbox-label") |> LazyHTML.text() |> String.trim() ==
               "Ops"
    end

    test "hm_checkbox errors show once used, linked to hm_field_error" do
      errors = [terms: {"must be accepted", [validation: :acceptance]}]
      assigns = %{form: signup_form(%{}, errors)}

      html =
        parse(~H"""
        <.hm_field field={@form[:terms]}>
          <.hm_checkbox field={@form[:terms]} label="I agree" />
          <.hm_field_error field={@form[:terms]} />
        </.hm_field>
        """)

      assert html_attr(html, "input[type=checkbox]", "aria-invalid") == nil
      assert html_attr(html, "input[type=checkbox]", "aria-errormessage") == nil
      assert count(html, ".hm-field-error") == 0

      assigns = %{form: signup_form(%{"terms" => "false"}, errors)}

      html =
        parse(~H"""
        <.hm_field field={@form[:terms]}>
          <.hm_checkbox field={@form[:terms]} label="I agree" />
          <.hm_field_error field={@form[:terms]} />
        </.hm_field>
        """)

      assert html_attr(html, ".hm-field", "data-error") == ""
      assert html_attr(html, "input[type=checkbox]", "aria-invalid") == "true"
      assert html_attr(html, "input[type=checkbox]", "aria-errormessage") == "signup_terms-error"
      assert html_attr(html, ".hm-field-error", "id") == "signup_terms-error"

      assert html |> LazyHTML.query(".hm-field-error") |> LazyHTML.text() |> String.trim() ==
               "must be accepted"
    end

    test "hm_checkbox and hm_switch disable both inputs and route class, style and rest" do
      assigns = %{}

      for html <- [
            parse(~H|<.hm_checkbox
  name="t"
  disabled
  class="x"
  style="margin: 0"
  aria-describedby="help"
  phx-click="go"
  required
  form="f"
/>|),
            parse(~H|<.hm_switch
  name="t"
  disabled
  class="x"
  style="margin: 0"
  aria-describedby="help"
  phx-click="go"
  required
  form="f"
/>|)
          ] do
        assert html_attr(html, "label", "class") =~ ~r/^hm-(checkbox|switch) x$/
        assert html_attr(html, "label", "style") == "margin: 0"
        assert html_attr(html, "input[type=hidden]", "disabled") == ""
        assert html_attr(html, "input[type=hidden]", "form") == "f"
        assert html_attr(html, "input[type=checkbox]", "disabled") == ""
        assert html_attr(html, "input[type=checkbox]", "aria-describedby") == "help"
        assert html_attr(html, "input[type=checkbox]", "phx-click") == "go"
        assert html_attr(html, "input[type=checkbox]", "required") == ""
        assert html_attr(html, "input[type=checkbox]", "form") == "f"
        assert html_attr(html, "[aria-hidden][data-disabled]", "aria-hidden") == "true"
      end
    end

    test "hm_switch is a checkbox with role switch, submitting true or false" do
      assigns = %{form: signup_form(%{"sms" => true})}

      html =
        parse(~H|<.hm_switch field={@form[:sms]} label="Send me text notifications" size="sm" />|)

      assert html_attr(html, "label.hm-switch", "data-size") == "sm"
      assert html_attr(html, "input[type=hidden]", "value") == "false"
      assert html_attr(html, "input[type=hidden]", "name") == "signup[sms]"
      assert html_attr(html, "input[role=switch]", "type") == "checkbox"
      assert html_attr(html, "input[role=switch]", "value") == "true"
      assert html_attr(html, "input[role=switch]", "checked") == ""
      assert html_attr(html, "input[role=switch]", "id") == "signup_sms"
      assert html_attr(html, "input[role=switch]", "class") == "hm-switch-input"
      assert count(html, ".hm-switch-input + .hm-switch-track > .hm-switch-thumb") == 1

      assert html |> LazyHTML.query(".hm-switch-label") |> LazyHTML.text() |> String.trim() ==
               "Send me text notifications"

      assigns = %{form: signup_form(%{"sms" => "false"})}
      html = parse(~H|<.hm_switch field={@form[:sms]} />|)
      assert html_attr(html, "label.hm-switch", "data-size") == "md"
      assert html_attr(html, "input[role=switch]", "checked") == nil
      assert count(html, ".hm-switch-label") == 0
    end

    test "hm_radio_group is a fieldset labelled by its legend, checked from the field" do
      assigns = %{form: signup_form(%{"role" => "volunteer"})}

      html =
        parse(~H"""
        <.hm_radio_group
          field={@form[:role]}
          legend="Role"
          options={[{"Pilot", "pilot"}, %{label: "Volunteer", value: :volunteer}]}
          required
        />
        """)

      assert html_attr(html, "fieldset", "class") =~ ~r/^hm-radio-group\s*$/
      assert html_attr(html, "fieldset", "role") == "radiogroup"
      assert html_attr(html, "fieldset", "id") == "signup_role"
      assert html_attr(html, "fieldset", "aria-labelledby") == "signup_role-legend"
      assert html_attr(html, "fieldset > legend.hm-radio-legend", "id") == "signup_role-legend"
      assert html |> LazyHTML.query("legend") |> LazyHTML.text() == "Role"

      # The empty value comes first, so the field submits while nothing is chosen.
      assert html_attr(html, "fieldset > input[type=hidden]", "name") == "signup[role]"
      assert html_attr(html, "fieldset > input[type=hidden]", "value") == ""

      radios = html |> LazyHTML.query(".hm-radio-options > label.hm-radio > input.hm-radio-input")
      assert radios |> LazyHTML.attribute("type") == ["radio", "radio"]
      assert radios |> LazyHTML.attribute("name") == ["signup[role]", "signup[role]"]
      assert radios |> LazyHTML.attribute("value") == ["pilot", "volunteer"]
      assert radios |> LazyHTML.attribute("id") == ["signup_role_pilot", "signup_role_volunteer"]
      assert radios |> LazyHTML.attribute("required") == ["", ""]
      assert html_attr(html, "input[checked]", "value") == "volunteer"

      assert html
             |> LazyHTML.query(".hm-radio-label")
             |> Enum.map(&String.trim(LazyHTML.text(&1))) ==
               ["Pilot", "Volunteer"]
    end

    test "hm_radio_group errors show on the group once used" do
      errors = [role: {"can't be blank", [validation: :required]}]
      assigns = %{form: signup_form(%{}, errors)}
      html = parse(~H|<.hm_radio_group field={@form[:role]} legend="Role" options={["Pilot"]} />|)
      assert html_attr(html, "fieldset", "aria-invalid") == nil

      assigns = %{form: signup_form(%{"role" => ""}, errors)}

      html =
        parse(~H"""
        <.hm_field field={@form[:role]}>
          <.hm_radio_group field={@form[:role]} legend="Role" options={["Pilot"]} />
          <.hm_field_error field={@form[:role]} />
        </.hm_field>
        """)

      assert html_attr(html, "fieldset", "aria-invalid") == "true"
      assert html_attr(html, "fieldset", "aria-errormessage") == "signup_role-error"
      assert html_attr(html, ".hm-field-error", "id") == "signup_role-error"
      assert html_attr(html, "input[type=radio]", "checked") == nil
    end

    test "hm_radio_group renders hm_radio children, disabled and rest" do
      assigns = %{form: signup_form(%{"role" => "pilot"})}

      html =
        parse(~H"""
        <.hm_radio_group field={@form[:role]} legend="Role" disabled data-test="roles">
          <.hm_radio field={@form[:role]} value="pilot" label="Pilot" />
          <.hm_radio field={@form[:role]} value="dispatcher" disabled class="x" style="order: 1">
            Dispatcher <em>(soon)</em>
          </.hm_radio>
        </.hm_radio_group>
        """)

      assert html_attr(html, "fieldset", "disabled") == ""
      assert html_attr(html, "fieldset", "data-test") == "roles"
      assert html_attr(html, "#signup_role_pilot", "checked") == ""
      assert html_attr(html, "#signup_role_dispatcher", "checked") == nil
      assert html_attr(html, "#signup_role_dispatcher", "disabled") == ""
      assert html_attr(html, "label.hm-radio.x", "style") == "order: 1"
      assert html_attr(html, "label.x .hm-radio-indicator", "data-disabled") == ""
      assert count(html, "label.x .hm-radio-label em") == 1
    end

    test "hm_radio_group is always named: the legend id comes from the name" do
      assigns = %{}

      html = parse(~H|<.hm_radio_group name="flight[plan]" legend="Plan" options={["free"]} />|)
      assert html_attr(html, "fieldset", "aria-labelledby") == "flight_plan-legend"
      assert html_attr(html, "legend", "id") == "flight_plan-legend"

      assert_raise ArgumentError, ~r/needs an id, a name or a field/, fn ->
        parse(
          ~H|<.hm_radio_group legend="Plan"><.hm_radio name="p" value="a" /></.hm_radio_group>|
        )
      end

      assert_raise ArgumentError, ~r/needs a legend/, fn ->
        parse(~H|<.hm_radio_group name="plan" options={["free"]} />|)
      end
    end

    test "hm_radio and hm_radio_group work without a field" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_radio_group
          name="plan"
          value="pro"
          aria-label="Plan"
          options={[[label: "Free", value: "free"], "pro"]}
        />
        """)

      assert html_attr(html, "fieldset", "aria-label") == "Plan"
      assert html_attr(html, "fieldset", "aria-labelledby") == nil
      assert count(html, "legend") == 0
      assert html_attr(html, "input[checked]", "value") == "pro"
      assert html_attr(html, "input[checked]", "id") == "plan_pro"

      html = parse(~H|<.hm_radio name="plan" value="a b&c" id="x" checked={false} />|)
      assert html_attr(html, "input", "checked") == nil
      assert html_attr(html, "input", "value") == "a b&c"

      assigns = %{form: signup_form(%{"plan" => "a b&c"})}
      html = parse(~H|<.hm_radio field={@form[:plan]} value="a b&c" />|)
      assert html_attr(html, "input", "id") == Phoenix.HTML.Form.input_id(:signup, :plan, "a b&c")
      assert html_attr(html, "input", "checked") == ""

      html = parse(~H|<.hm_radio field={@form[:plan]} value="a b&c" checked={false} />|)
      assert html_attr(html, "input", "checked") == nil
    end
  end

  describe "combobox and multi select" do
    @airports [
      {"KLFT – Lafayette Regional", "KLFT"},
      %{label: "KMSY – Louis Armstrong New Orleans", value: "KMSY"},
      %{"label" => "KBTR – Baton Rouge Metropolitan", "value" => "KBTR"}
    ]

    defp flight_form(params, errors \\ []), do: to_form(params, as: :flight, errors: errors)

    defp mounted_attrs(html, selector) do
      [mounted] = html |> LazyHTML.query(selector) |> LazyHTML.attribute("phx-mounted")
      [["ignore_attrs", %{"attrs" => attrs}]] = Jason.decode!(mounted)
      attrs
    end

    defp texts(html, selector) do
      html |> LazyHTML.query(selector) |> Enum.map(&(&1 |> LazyHTML.text() |> String.trim()))
    end

    test "hm_combobox renders React's markup with the combobox ARIA" do
      assigns = %{form: flight_form(%{"departure" => "KLFT"}), airports: @airports}

      html =
        parse(~H"""
        <.hm_combobox
          field={@form[:departure]}
          options={@airports}
          on_search="search_airports"
          placeholder="Search airports"
          data-test="dep"
          aria-describedby="dep-help"
        />
        """)

      assert html_attr(html, "hm-combobox", "debounce") == "300"
      assert html_attr(html, "hm-combobox", "style") == "display: contents"
      assert html_attr(html, ".hm-combobox", "data-test") == "dep"

      input = ".hm-combobox-input"
      assert html_attr(html, input, "id") == "flight_departure"
      assert html_attr(html, input, "name") == nil
      assert html_attr(html, input, "role") == "combobox"
      assert html_attr(html, input, "aria-expanded") == "false"
      assert html_attr(html, input, "aria-haspopup") == "listbox"
      assert html_attr(html, input, "aria-controls") == "flight_departure-listbox"
      assert html_attr(html, input, "aria-autocomplete") == "list"
      assert html_attr(html, input, "aria-describedby") == "dep-help"
      assert html_attr(html, input, "autocomplete") == "off"
      assert html_attr(html, input, "placeholder") == "Search airports"
      assert html_attr(html, input, "value") == "KLFT – Lafayette Regional"

      assert mounted_attrs(html, input) ==
               ["aria-expanded", "aria-activedescendant", "data-popup-open"]

      assert html_attr(html, "[data-hm-value]", "name") == "flight[departure]"
      assert html_attr(html, "[data-hm-value]", "value") == "KLFT"
      assert html_attr(html, "[data-hm-value]", "type") == "text"
      assert html_attr(html, "[data-hm-value]", "hidden") == ""

      assert html_attr(html, "[data-hm-search]", "phx-click") == "search_airports"
      assert html_attr(html, "[data-hm-search]", "type") == "button"
      assert html_attr(html, "[data-hm-search]", "hidden") == ""

      positioner = ".hm-combobox-positioner"
      assert html_attr(html, positioner, "hidden") == ""
      assert html_attr(html, positioner, "data-empty") == nil
      assert mounted_attrs(html, positioner) == ["hidden", "style", "data-side", "data-open"]
      assert count(html, "#{positioner} > .hm-combobox-popup > .hm-combobox-list") == 1

      assert html_attr(html, ".hm-combobox-list", "id") == "flight_departure-listbox"
      assert html_attr(html, ".hm-combobox-list", "role") == "listbox"
      assert html_attr(html, ".hm-combobox-list", "aria-multiselectable") == nil

      assert texts(html, ".hm-combobox-option") == [
               "KLFT – Lafayette Regional",
               "KMSY – Louis Armstrong New Orleans",
               "KBTR – Baton Rouge Metropolitan"
             ]

      assert html |> LazyHTML.query("[role=option]") |> LazyHTML.attribute("id") ==
               [
                 "flight_departure-option-0",
                 "flight_departure-option-1",
                 "flight_departure-option-2"
               ]

      assert html |> LazyHTML.query("[role=option]") |> LazyHTML.attribute("data-value") ==
               ["KLFT", "KMSY", "KBTR"]

      assert html |> LazyHTML.query("[role=option]") |> LazyHTML.attribute("aria-selected") ==
               ["true", "false", "false"]

      assert count(html, ".hm-combobox-option[data-selected]") == 1
      assert mounted_attrs(html, "#flight_departure-option-0") == ["data-highlighted"]

      assert html_attr(html, ".hm-combobox-empty", "role") == "status"
      assert html_attr(html, ".hm-combobox-empty", "aria-live") == "polite"
      assert html_attr(html, ".hm-combobox-empty", "aria-atomic") == "true"
      # Empty, not blank, so the CSS collapses it.
      assert rendered_to_string(~H"""
             <.hm_combobox field={@form[:departure]} options={@airports} on_search="s" />
             """) =~ ~s(aria-atomic="true"></div>)

      assert html_attr(html, "#flight_departure-announce", "role") == "status"
      assert html_attr(html, "#flight_departure-announce", "phx-update") == "ignore"
    end

    test "hm_combobox takes one keyword list as selected" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_combobox
          id="dep"
          value="KLFT"
          selected={[label: "Lafayette", value: "KLFT"]}
          on_search="search"
          described
          aria-label="Departure"
        />
        """)

      assert html_attr(html, "#dep", "value") == "Lafayette"
      assert html_attr(html, "#dep", "aria-describedby") == "dep-description"
      assert html_attr(html, "#dep", "aria-label") == "Departure"
    end

    test "hm_combobox labels the value from selected when it isn't among the options" do
      assigns = %{form: flight_form(%{"departure" => "KLFT"})}

      html =
        parse(~H"""
        <.hm_combobox
          field={@form[:departure]}
          selected={{"KLFT – Lafayette Regional", "KLFT"}}
          on_search="search"
        />
        """)

      assert html_attr(html, ".hm-combobox-input", "value") == "KLFT – Lafayette Regional"

      html = parse(~H|<.hm_combobox field={@form[:departure]} on_search="search" />|)
      assert html_attr(html, ".hm-combobox-input", "value") == "KLFT"

      assigns = %{form: flight_form(%{})}
      html = parse(~H|<.hm_combobox field={@form[:departure]} on_search="search" />|)
      assert html_attr(html, ".hm-combobox-input", "value") == ""
      assert html_attr(html, "[data-hm-value]", "value") == ""
    end

    test "hm_combobox keeps the chosen value and label after a failed submit and shows its errors" do
      assigns = %{
        form:
          flight_form(%{"departure" => "KLFT", "tail_number" => ""},
            departure: {"must differ from arrival", []}
          ),
        airports: @airports
      }

      html =
        parse(~H"""
        <.hm_field field={@form[:departure]}>
          <.hm_field_label field={@form[:departure]}>Departure</.hm_field_label>
          <.hm_combobox field={@form[:departure]} options={@airports} on_search="search" />
          <.hm_field_error field={@form[:departure]} />
        </.hm_field>
        """)

      assert html_attr(html, ".hm-field", "data-error") == ""
      assert html_attr(html, "label", "for") == "flight_departure"
      assert html_attr(html, ".hm-combobox-input", "value") == "KLFT – Lafayette Regional"
      assert html_attr(html, "[data-hm-value]", "value") == "KLFT"
      assert html_attr(html, ".hm-combobox-input", "aria-invalid") == "true"

      assert html_attr(html, ".hm-combobox-input", "aria-errormessage") ==
               "flight_departure-error"

      assert html_attr(html, ".hm-field-error", "id") == "flight_departure-error"
      assert texts(html, ".hm-field-error") == ["must differ from arrival"]
    end

    test "hm_combobox hides errors until the field is used" do
      assigns = %{
        form:
          flight_form(%{"_unused_departure" => "", "departure" => ""},
            departure: {"can't be blank", []}
          )
      }

      html =
        parse(~H"""
        <.hm_combobox field={@form[:departure]} on_search="search" />
        <.hm_field_error field={@form[:departure]} />
        """)

      assert html_attr(html, ".hm-combobox-input", "aria-invalid") == nil
      assert count(html, ".hm-field-error") == 0
    end

    test "hm_combobox shows the loading and empty messages" do
      assigns = %{airports: @airports}

      html = parse(~H|<.hm_combobox id="dep" options={@airports} loading on_search="s" />|)
      assert texts(html, ".hm-combobox-empty") == ["Loading..."]
      assert html_attr(html, ".hm-combobox-list", "aria-busy") == "true"
      assert html_attr(html, ".hm-combobox-list", "hidden") == ""

      html =
        parse(~H"""
        <.hm_combobox id="dep" loading loading_text="Searching airports…" on_search="s" />
        """)

      assert texts(html, ".hm-combobox-empty") == ["Searching airports…"]

      html = parse(~H|<.hm_combobox id="dep" options={[]} on_search="s" />|)
      assert texts(html, ".hm-combobox-empty") == ["No results"]
      assert html_attr(html, ".hm-combobox-positioner", "data-empty") == ""
      assert html_attr(html, ".hm-combobox-list", "hidden") == ""
      assert html_attr(html, ".hm-combobox-list", "aria-busy") == nil

      html = parse(~H|<.hm_combobox id="dep" empty_text="No airports match" on_search="s" />|)
      assert texts(html, ".hm-combobox-empty") == ["No airports match"]

      html = parse(~H|<.hm_combobox id="dep" options={@airports} on_search="s" />|)
      assert texts(html, ".hm-combobox-empty") == [""]
      assert html_attr(html, ".hm-combobox-list", "hidden") == nil
    end

    test "hm_combobox takes a JS command, debounce, disabled and announcement text" do
      assigns = %{}

      html =
        parse(~H"""
        <.hm_combobox
          id="dep"
          name="departure"
          value="KLFT"
          on_search={Phoenix.LiveView.JS.push("search", target: "#flight")}
          debounce={150}
          selected_text="Chose %{label}"
          disabled
        />
        """)

      assert html_attr(html, "hm-combobox", "debounce") == "150"
      assert html_attr(html, "[data-hm-search]", "phx-click") =~ ~s("event":"search")
      assert html_attr(html, "[data-hm-value]", "name") == "departure"
      assert html_attr(html, ".hm-combobox", "data-selected-text") == "Chose %{label}"
      assert html_attr(html, ".hm-combobox-input", "disabled") == ""
      assert html_attr(html, "[data-hm-value]", "disabled") == ""
    end

    test "hm_combobox needs an id or a field" do
      assigns = %{}

      assert_raise ArgumentError, ~r/needs an id or a field/, fn ->
        rendered_to_string(~H|<.hm_combobox on_search="s" />|)
      end
    end

    test "hm_multi_select renders tags with remove buttons and submits every value" do
      crew = [
        {"Marcus Guidry", "marcus"},
        {"Dana Broussard", "dana"},
        {"Remy Thibodeaux", "remy"}
      ]

      assigns = %{
        form: flight_form(%{"crew" => ["", "marcus", "dana"]}),
        crew: crew
      }

      html =
        parse(~H"""
        <.hm_multi_select field={@form[:crew]} options={@crew} on_search="search_crew" />
        """)

      assert html_attr(html, "hm-multi-select", "style") == "display: contents"
      assert html_attr(html, ".hm-multi-select", "data-remove-label") == "Remove"

      # One Tab stop: tags and their remove buttons are reached with the arrow keys.
      assert html_attr(html, ".hm-multi-select-control", "role") == "toolbar"

      assert html |> LazyHTML.query(".hm-multi-select-tag") |> LazyHTML.attribute("tabindex") ==
               ["-1", "-1"]

      assert html
             |> LazyHTML.query(".hm-multi-select-tag-remove")
             |> LazyHTML.attribute("tabindex") == ["-1", "-1"]

      assert texts(html, ".hm-multi-select-tag") |> Enum.map(&String.trim_trailing(&1, "×")) ==
               ["Marcus Guidry", "Dana Broussard"]

      assert html
             |> LazyHTML.query(".hm-multi-select-tag-remove")
             |> LazyHTML.attribute("aria-label") ==
               ["Remove Marcus Guidry", "Remove Dana Broussard"]

      assert html |> LazyHTML.query("[data-hm-value]") |> LazyHTML.attribute("name") ==
               ["flight[crew][]", "flight[crew][]", "flight[crew][]"]

      # The empty value comes first, so clearing every tag still submits the field.
      assert html |> LazyHTML.query("[data-hm-value]") |> LazyHTML.attribute("value") ==
               ["", "marcus", "dana"]

      input = ".hm-multi-select-control > .hm-multi-select-input"
      assert html_attr(html, input, "id") == "flight_crew"
      assert html_attr(html, input, "role") == "combobox"
      assert html_attr(html, input, "aria-controls") == "flight_crew-listbox"
      assert html_attr(html, input, "placeholder") == ""
      assert html_attr(html, input, "data-placeholder") == "Select..."

      assert html_attr(html, ".hm-multi-select-list", "aria-multiselectable") == "true"
      assert count(html, ".hm-multi-select-positioner > .hm-multi-select-popup") == 1
      # Chosen options are left out of the list.
      assert texts(html, ".hm-multi-select-option") == ["Remy Thibodeaux"]
    end

    test "hm_multi_select labels values from selected and shows its placeholder when empty" do
      assigns = %{form: flight_form(%{})}

      html =
        parse(~H"""
        <.hm_multi_select field={@form[:crew]} on_search="s" placeholder="Add crew" />
        """)

      assert html_attr(html, ".hm-multi-select-input", "placeholder") == "Add crew"
      assert html_attr(html, ".hm-multi-select-control", "role") == nil
      assert count(html, ".hm-multi-select-tag") == 0
      assert html |> LazyHTML.query("[data-hm-value]") |> LazyHTML.attribute("value") == [""]
      assert texts(html, ".hm-multi-select-empty") == ["No results"]

      assigns = %{form: flight_form(%{"crew" => ["marcus"]})}

      html =
        parse(~H"""
        <.hm_multi_select
          field={@form[:crew]}
          selected={[%{label: "Marcus Guidry", value: "marcus"}]}
          remove_label="Take off"
          on_search="s"
          loading
        />
        """)

      assert html_attr(html, ".hm-multi-select-tag-remove", "aria-label") ==
               "Take off Marcus Guidry"

      assert texts(html, ".hm-multi-select-empty") == ["Loading..."]
    end

    test "hm_multi_select marks the input invalid with the field's errors" do
      assigns = %{form: flight_form(%{"crew" => [""]}, crew: {"needs a captain", []})}

      html =
        parse(~H"""
        <.hm_multi_select field={@form[:crew]} on_search="s" />
        <.hm_field_error field={@form[:crew]} />
        """)

      assert html_attr(html, ".hm-multi-select-input", "aria-invalid") == "true"
      assert html_attr(html, ".hm-multi-select-input", "aria-errormessage") == "flight_crew-error"
      assert texts(html, ".hm-field-error") == ["needs a captain"]
    end
  end

  describe "translate_error/1" do
    test "interpolates options" do
      assert Harmonium.Components.translate_error({"min %{count} of %{max}", [count: 2, max: 5]}) ==
               "min 2 of 5"

      assert Harmonium.Components.translate_error("plain") == "plain"
    end
  end
end
