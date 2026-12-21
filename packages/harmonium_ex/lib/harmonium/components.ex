if Code.ensure_loaded?(Phoenix.Component) do
  defmodule Harmonium.Components do
    @moduledoc """
    Optional Phoenix function components that render Harmonium markup.

    ## Usage

        use Harmonium.Components

    Then in your HEEx templates:

        <.hm_button variant="primary">Save</.hm_button>
        <.hm_card variant="elevated">
          <.hm_card_body>Content</.hm_card_body>
        </.hm_card>

    Every component accepts a `class` attribute, which is appended to the
    component's own `hm-*` class, and passes any other global HTML attribute
    (`id`, `aria-*`, `data-*`, `phx-*`, ...) through to its root element.
    As in React, `hm_checkbox/1`, `hm_radio/1` and `hm_switch/1` put `class`
    and `style` on their wrapping `<label>` and other attributes on the
    `<input>`.

    These are thin wrappers. You can always write the `hm-*` classes and
    `data-*` attributes by hand.

    ## Forms

    `hm_input/1`, `hm_textarea/1`, `hm_select/1`, `hm_date_picker/1`,
    `hm_time_picker/1`, `hm_checkbox/1`, `hm_radio_group/1`, `hm_switch/1`,
    `hm_combobox/1` and `hm_multi_select/1` accept a
    `Phoenix.HTML.FormField` through the `field` attribute, which fills in the
    `id`, `name` and `value` and marks the control invalid once the field has
    been used and has errors:

        <.form for={@form} phx-change="validate">
          <.hm_field field={@form[:email]}>
            <.hm_field_label field={@form[:email]}>Email</.hm_field_label>
            <.hm_input field={@form[:email]} type="email" />
            <.hm_field_error field={@form[:email]} />
          </.hm_field>
        </.form>

    Error messages are interpolated with `translate_error/1`. To translate
    them with Gettext, configure a `{module, function}` that receives the
    `{message, opts}` tuple:

        config :harmonium, :error_translator, {MyAppWeb.CoreComponents, :translate_error}

    ## Interactive components

    `hm_dialog/1`, `hm_drawer/1`, `hm_popover/1`, `hm_tooltip/1`,
    `hm_toast/1`, `hm_menu/1`, `hm_combobox/1`, `hm_multi_select/1`,
    `hm_file_upload/1` and the `hm_app_shell/1` drawer get their browser
    behavior (focus management, dismissal, keyboard navigation, positioning,
    auto-dismiss, server search, the file picker) from
    `priv/static/harmonium.js`, which also keeps
    `hm_table/1`'s scroll container a Tab stop only while it overflows. Import it once
    in `assets/js/app.js`:

        import "../../deps/harmonium/priv/static/harmonium.js"

    See the README for details. Every other component needs no JavaScript.
    """

    use Phoenix.Component
    alias Phoenix.LiveView.JS

    defmacro __using__(_opts) do
      quote do
        # Phoenix's CoreComponents define their own translate_error/1.
        import Harmonium.Components, except: [translate_error: 1]
      end
    end

    # Global attributes accepted by text-like inputs. `size` is deliberately
    # left out: the component's own `size` attribute sets `data-size`.
    @input_attrs ~w(accept autocomplete autofocus dirname disabled form inputmode list max maxlength
                    min minlength pattern placeholder readonly required step)

    # ------------------------------------------------------------------
    # Plain wrappers
    #
    # Components that only render a tag with a fixed `hm-*` class (plus,
    # for a few, a fixed ARIA attribute) are generated from this table.
    # Each one takes `class`, global attributes and an inner block.
    # ------------------------------------------------------------------

    @wrappers [
      {:hm_card_header, "div", "hm-card-header", %{}, "Renders a card header."},
      {:hm_card_body, "div", "hm-card-body", %{}, "Renders a card body."},
      {:hm_card_footer, "div", "hm-card-footer", %{}, "Renders a card footer."},
      {:hm_dialog_header, "div", "hm-dialog-header", %{}, "Renders a dialog header."},
      {:hm_dialog_body, "div", "hm-dialog-body", %{}, "Renders a dialog body."},
      {:hm_dialog_footer, "div", "hm-dialog-footer", %{}, "Renders a dialog footer."},
      {:hm_empty_state_icon, "div", "hm-empty-state-icon", %{},
       "Renders the empty state icon container."},
      {:hm_empty_state_title, "h3", "hm-empty-state-title", %{},
       "Renders the empty state title."},
      {:hm_empty_state_description, "p", "hm-empty-state-description", %{},
       "Renders the empty state description."},
      {:hm_empty_state_action, "div", "hm-empty-state-action", %{},
       "Renders the empty state action container."},
      {:hm_data_grid_wrapper, "div", "hm-data-grid-wrapper", %{},
       "Renders a data grid wrapper for horizontal scroll."},
      {:hm_file_upload_placeholder, "div", "hm-file-upload-placeholder", %{},
       "Renders the file upload placeholder content."},
      {:hm_stat, "div", "hm-stat", %{}, "Renders a stat display card."},
      {:hm_stat_label, "span", "hm-stat-label", %{}, "Renders the stat label."},
      {:hm_stat_value, "div", "hm-stat-value", %{}, "Renders the stat value."},
      {:hm_tabs_list, "div", "hm-tabs-list", %{role: "tablist"}, "Renders a tab trigger list."},
      {:hm_menu_label, "div", "hm-menu-label", %{},
       "Renders a non-interactive heading for a group of menu items."}
    ]

    for {name, tag, base_class, static_attrs, doc} <- @wrappers do
      @doc "#{doc} Renders `<#{tag} class=\"#{base_class}\">`."
      attr :class, :any, default: nil, doc: "Extra classes, appended to `#{base_class}`."
      attr :rest, :global
      slot :inner_block, required: true

      def unquote(name)(assigns) do
        assigns
        |> assign(
          tag: unquote(tag),
          base_class: unquote(base_class),
          rest: attrs(assigns.rest, unquote(Macro.escape(static_attrs)))
        )
        |> wrapper()
      end
    end

    defp wrapper(assigns) do
      ~H"""
      <.dynamic_tag tag_name={@tag} class={[@base_class, @class]} {@rest}>
        {render_slot(@inner_block)}
      </.dynamic_tag>
      """
    end

    # The attributes to spread on an element: the component's `defaults`,
    # which the consumer's own (`rest`) override, as props do in React. Written
    # out next to `{@rest}` instead, an attribute would render twice and the
    # browser would keep the component's. A consumer's `phx-mounted` runs after
    # the component's.
    defp attrs(rest, defaults) do
      Map.merge(Map.new(defaults), Map.new(rest), fn
        :"phx-mounted", ours, theirs -> JS.concat(ours, js(theirs))
        _name, _ours, theirs -> theirs
      end)
    end

    defp js(%JS{} = js), do: js
    defp js(nil), do: %JS{}
    defp js(event), do: JS.push(event)

    # What harmonium.js changes on a popup's positioner and trigger, kept when
    # LiveView re-renders them.
    defp ignore_positioner,
      do: JS.ignore_attributes(["hidden", "style", "data-side", "data-open"])

    defp ignore_trigger, do: JS.ignore_attributes(["aria-expanded", "data-popup-open"])

    # ------------------------------------------------------------------
    # Actions and layout
    # ------------------------------------------------------------------

    @link_attrs ~w(method csrf_token download hreflang referrerpolicy rel target)

    # A link when given `href`, `navigate` or `patch` (without its target while
    # disabled), otherwise a button.
    attr :href, :any, default: nil
    attr :navigate, :string, default: nil
    attr :patch, :string, default: nil
    attr :replace, :boolean, default: false
    attr :type, :string, default: nil
    attr :disabled, :boolean, default: false
    attr :rest, :global, include: @link_attrs ++ ~w(form name value autofocus)
    slot :inner_block, required: true

    defp action(assigns) do
      assigns = assign(assigns, :link, !!(assigns.href || assigns.navigate || assigns.patch))

      ~H"""
      <.link
        :if={@link and not @disabled}
        href={@href}
        navigate={@navigate}
        patch={@patch}
        replace={@replace}
        {@rest}
      >
        {render_slot(@inner_block)}
      </.link>
      <a :if={@link and @disabled} {attrs(@rest, "aria-disabled": "true")}>
        {render_slot(@inner_block)}
      </a>
      <button :if={not @link} type={@type} disabled={@disabled} {@rest}>
        {render_slot(@inner_block)}
      </button>
      """
    end

    @doc """
    Renders a `<button>` with Harmonium button styles, or a link that looks
    like one when given `href`, `navigate` or `patch`.

        <.hm_button phx-click="save">Save</.hm_button>
        <.hm_button navigate={~p"/users/new"} variant="outline">New user</.hm_button>
    """
    attr :variant, :string, default: "primary", values: ~w(primary secondary outline ghost)
    attr :size, :string, default: "md", values: ~w(sm md lg)
    attr :expanded, :boolean, default: false, doc: "Stretches the button to full width."
    attr :class, :any, default: nil
    attr :href, :any, default: nil
    attr :navigate, :string, default: nil
    attr :patch, :string, default: nil
    attr :replace, :boolean, default: false, doc: "For `patch` and `navigate`."
    attr :type, :string, default: nil, doc: "The button's type, when it isn't a link."
    attr :disabled, :boolean, default: false
    attr :rest, :global, include: @link_attrs ++ ~w(form name value autofocus)
    slot :inner_block, required: true

    def hm_button(assigns) do
      ~H"""
      <.action
        href={@href}
        navigate={@navigate}
        patch={@patch}
        replace={@replace}
        type={@type}
        disabled={@disabled}
        class={["hm-button", @class]}
        data-variant={@variant}
        data-size={@size}
        data-expanded={@expanded}
        {@rest}
      >
        {render_slot(@inner_block)}
      </.action>
      """
    end

    @doc "Renders a card container."
    attr :variant, :string, default: "elevated", values: ~w(elevated outlined filled)
    attr :padding, :string, default: "md", values: ~w(none sm md lg)
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_card(assigns) do
      ~H"""
      <div class={["hm-card", @class]} data-variant={@variant} data-padding={@padding} {@rest}>
        {render_slot(@inner_block)}
      </div>
      """
    end

    @doc "Renders a vertical or horizontal stack."
    attr :direction, :string, default: "vertical", values: ~w(vertical horizontal)
    attr :gap, :string, default: "md", values: ~w(xs sm md lg xl)
    attr :align, :string, default: nil, values: [nil | ~w(start center end stretch)]
    attr :justify, :string, default: nil, values: [nil | ~w(start center end between around)]
    attr :wrap, :boolean, default: false
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_stack(assigns) do
      ~H"""
      <div
        class={["hm-stack", @class]}
        data-direction={@direction}
        data-gap={@gap}
        data-align={@align}
        data-justify={@justify}
        data-wrap={@wrap}
        {@rest}
      >
        {render_slot(@inner_block)}
      </div>
      """
    end

    @doc "Renders a horizontal group."
    attr :gap, :string, default: "md", values: ~w(xs sm md lg xl)
    attr :align, :string, default: nil, values: [nil | ~w(start center end stretch)]
    attr :justify, :string, default: nil, values: [nil | ~w(start center end between around)]
    attr :wrap, :boolean, default: false
    attr :grow, :boolean, default: false, doc: "Makes every child grow to fill the row."
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_group(assigns) do
      ~H"""
      <div
        class={["hm-group", @class]}
        data-gap={@gap}
        data-align={@align}
        data-justify={@justify}
        data-wrap={@wrap}
        data-grow={@grow}
        {@rest}
      >
        {render_slot(@inner_block)}
      </div>
      """
    end

    @doc "Renders a separator."
    attr :orientation, :string, default: "horizontal", values: ~w(horizontal vertical)
    attr :spacing, :string, default: "md", values: ~w(xs sm md lg xl)
    attr :class, :any, default: nil
    attr :rest, :global

    def hm_separator(assigns) do
      ~H"""
      <hr
        class={["hm-separator", @class]}
        data-orientation={@orientation}
        data-spacing={@spacing}
        {attrs(@rest, role: "separator", "aria-orientation": @orientation)}
      />
      """
    end

    # ------------------------------------------------------------------
    # Forms
    # ------------------------------------------------------------------

    @doc """
    Renders a field wrapper that groups a label, control, description and error.

    Pass `field` to set `data-error` automatically once the field has errors.
    """
    attr :field, Phoenix.HTML.FormField, default: nil
    attr :error, :boolean, default: false, doc: "Marks the field as invalid."
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_field(assigns) do
      assigns = assign(assigns, :error, assigns.error or field_errors(assigns.field) != [])

      ~H"""
      <div class={["hm-field", @class]} data-error={@error} {@rest}>
        {render_slot(@inner_block)}
      </div>
      """
    end

    @doc "Renders a field label. Pass `field` (or `for`) to point it at its control."
    attr :field, Phoenix.HTML.FormField, default: nil
    attr :for, :string, default: nil
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_field_label(assigns) do
      assigns = assign(assigns, :for, assigns.for || (assigns.field && assigns.field.id))

      ~H"""
      <label class={["hm-field-label", @class]} for={@for} {@rest}>
        {render_slot(@inner_block)}
      </label>
      """
    end

    @doc """
    Renders help text for a field. Pass `field`, and `described` on the
    control, so screen readers read it with the control:

        <.hm_field_description field={@form[:email]}>We'll never share it.</.hm_field_description>
        <.hm_input field={@form[:email]} type="email" described />
    """
    attr :field, Phoenix.HTML.FormField, default: nil
    attr :id, :string, default: nil
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_field_description(assigns) do
      %{field: field} = assigns
      assigns = assign(assigns, :id, assigns.id || (field && description_id(field.id)))

      ~H"""
      <p class={["hm-field-description", @class]} id={@id} {@rest}>
        {render_slot(@inner_block)}
      </p>
      """
    end

    @doc """
    Renders a field's error message.

    With `field`, renders the field's errors once it has been used; with
    `errors`, renders the given messages; otherwise renders the inner block.
    Nothing is rendered when there is no message.
    """
    attr :field, Phoenix.HTML.FormField, default: nil
    attr :errors, :list, default: [], doc: "Error messages to show."
    attr :id, :string, default: nil
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block

    def hm_field_error(assigns) do
      %{field: field} = assigns

      assigns =
        assigns
        |> assign(:messages, field_errors(field) ++ assigns.errors)
        |> assign(:id, assigns.id || (field && error_id(field.id)))

      ~H"""
      <p
        :if={@inner_block != [] or @messages != []}
        class={["hm-field-error", @class]}
        id={@id}
        {attrs(@rest, role: "alert")}
      >
        {render_slot(@inner_block)}
        <%= for {message, index} <- Enum.with_index(@messages) do %>
          <br :if={index > 0 or @inner_block != []} />{message}
        <% end %>
      </p>
      """
    end

    @doc """
    Renders a text-like `<input>`.

    Pass `field={@form[:email]}` to fill in `id`, `name` and `value` from a
    form and set `aria-invalid` once the field has errors. For checkboxes,
    radios and switches, use `hm_checkbox/1`, `hm_radio_group/1` and
    `hm_switch/1`.
    """
    attr :field, Phoenix.HTML.FormField, default: nil
    attr :id, :any, default: nil
    attr :name, :any, default: nil
    attr :value, :any, default: nil

    attr :type, :string,
      default: "text",
      values:
        ~w(text email password number tel url search date datetime-local time month week color hidden)

    attr :errors, :list, default: [], doc: "Error messages; any message marks the input invalid."

    attr :described, :boolean,
      default: false,
      doc: "Links the control to the `hm_field_description/1` with the same `field`."

    attr :size, :string, default: "md", values: ~w(sm md lg)
    attr :class, :any, default: nil
    attr :rest, :global, include: @input_attrs

    def hm_input(assigns) do
      assigns = form_control(assigns)

      ~H"""
      <input
        type={@type}
        id={@id}
        name={@name}
        value={Phoenix.HTML.Form.normalize_value(@type, @value)}
        class={["hm-input", @class]}
        data-size={@size}
        {@control}
      />
      """
    end

    @doc """
    Renders a native `<input type="date">`, as React's `DatePicker` does.
    Accepts `field` like `hm_input/1`.

    The browser gives keyboard users typed entry and phones their own picker,
    and submits an ISO 8601 date (`"2026-12-26"`) that an Ecto `:date` field
    casts as is. `value`, `min` and `max` take a `Date` or an ISO string; the
    browser won't let users pick a date outside `min` and `max`, and flags a
    typed one as invalid (validate it on the server too).

        <.hm_field field={@form[:departs_on]}>
          <.hm_field_label field={@form[:departs_on]}>Departure date</.hm_field_label>
          <.hm_date_picker field={@form[:departs_on]} min={Date.utc_today()} required />
          <.hm_field_error field={@form[:departs_on]} />
        </.hm_field>
    """
    attr :field, Phoenix.HTML.FormField, default: nil
    attr :id, :any, default: nil
    attr :name, :any, default: nil
    attr :value, :any, default: nil
    attr :min, :any, default: nil, doc: "The earliest date: a `Date` or an ISO string."
    attr :max, :any, default: nil, doc: "The latest date: a `Date` or an ISO string."
    attr :errors, :list, default: []

    attr :described, :boolean,
      default: false,
      doc: "Links the control to the `hm_field_description/1` with the same `field`."

    attr :size, :string, default: "md", values: ~w(sm md lg)
    attr :class, :any, default: nil
    attr :rest, :global, include: @input_attrs -- ~w(min max)

    def hm_date_picker(assigns) do
      assigns
      |> assign(type: "date", class_name: "hm-date-picker")
      |> picker()
    end

    @doc """
    Renders a native `<input type="time">`, as React's `TimePicker` does.
    Accepts `field` like `hm_input/1`.

    It submits a 24-hour time (`"09:00"`, or `"09:00:30"` with a `step` under
    60 seconds) that an Ecto `:time` field casts as is. `value`, `min` and
    `max` take a `Time` or a string.

        <.hm_time_picker field={@form[:departs_at]} />
    """
    attr :field, Phoenix.HTML.FormField, default: nil
    attr :id, :any, default: nil
    attr :name, :any, default: nil
    attr :value, :any, default: nil
    attr :min, :any, default: nil, doc: "The earliest time: a `Time` or a string."
    attr :max, :any, default: nil, doc: "The latest time: a `Time` or a string."
    attr :errors, :list, default: []

    attr :described, :boolean,
      default: false,
      doc: "Links the control to the `hm_field_description/1` with the same `field`."

    attr :size, :string, default: "md", values: ~w(sm md lg)
    attr :class, :any, default: nil
    attr :rest, :global, include: @input_attrs -- ~w(min max)

    def hm_time_picker(assigns) do
      assigns
      |> assign(type: "time", class_name: "hm-time-picker")
      |> picker()
    end

    defp picker(assigns) do
      assigns = form_control(assigns)

      assigns =
        assign(assigns,
          value: picker_value(assigns.value),
          min: picker_value(assigns.min),
          max: picker_value(assigns.max)
        )

      ~H"""
      <input
        type={@type}
        id={@id}
        name={@name}
        value={@value}
        min={@min}
        max={@max}
        class={[@class_name, @class]}
        data-size={@size}
        {@control}
      />
      """
    end

    # Whole-minute times as "HH:MM", so browsers don't show a seconds field.
    defp picker_value(%Time{second: 0, microsecond: {0, _}} = time),
      do: time |> Time.to_iso8601() |> binary_part(0, 5)

    defp picker_value(%Time{} = time), do: time |> Time.truncate(:second) |> Time.to_iso8601()
    defp picker_value(%Date{} = date), do: Date.to_iso8601(date)
    defp picker_value(value), do: value

    @doc "Renders a `<textarea>`. Accepts `field` like `hm_input/1`."
    attr :field, Phoenix.HTML.FormField, default: nil
    attr :id, :any, default: nil
    attr :name, :any, default: nil
    attr :value, :any, default: nil
    attr :errors, :list, default: []

    attr :described, :boolean,
      default: false,
      doc: "Links the control to the `hm_field_description/1` with the same `field`."

    attr :class, :any, default: nil
    attr :rest, :global, include: @input_attrs ++ ~w(cols rows wrap)

    def hm_textarea(assigns) do
      assigns = form_control(assigns)

      ~H"""
      <textarea
        id={@id}
        name={@name}
        class={["hm-textarea", @class]}
        {@control}
      >{Phoenix.HTML.Form.normalize_value("textarea", @value)}</textarea>
      """
    end

    @doc """
    Renders a `<select>`. Accepts `field` like `hm_input/1`.

    Pass `options` (anything `Phoenix.HTML.Form.options_for_select/2`
    accepts) or render `<option>` tags in the inner block. `placeholder`
    adds a disabled empty first option, selected while there is no value.

    With a `placeholder` or `multiple`, a hidden input with the same name and
    an empty value comes first: the browser leaves a select with nothing chosen
    out of the form, and then its error wouldn't show or its last value
    couldn't be removed.
    """
    attr :field, Phoenix.HTML.FormField, default: nil
    attr :id, :any, default: nil
    attr :name, :any, default: nil
    attr :value, :any, default: nil
    attr :options, :list, default: nil
    attr :placeholder, :string, default: nil
    attr :multiple, :boolean, default: false
    attr :errors, :list, default: []

    attr :described, :boolean,
      default: false,
      doc: "Links the control to the `hm_field_description/1` with the same `field`."

    attr :size, :string, default: "md", values: ~w(sm md lg)
    attr :class, :any, default: nil
    attr :rest, :global, include: ~w(autocomplete autofocus disabled form required)
    slot :inner_block

    def hm_select(assigns) do
      assigns = form_control(assigns)

      ~H"""
      <input
        :if={@name && (@placeholder || @multiple)}
        type="hidden"
        name={@name}
        value=""
        disabled={@rest[:disabled]}
        form={@rest[:form]}
      />
      <select
        id={@id}
        name={@name}
        multiple={@multiple}
        class={["hm-select", @class]}
        data-size={@size}
        {@control}
      >
        <option :if={@placeholder} value="" disabled selected={@value in [nil, "", []]}>
          {@placeholder}
        </option>
        {@options && Phoenix.HTML.Form.options_for_select(@options, @value)}
        {render_slot(@inner_block)}
      </select>
      """
    end

    @doc """
    Renders a checkbox with a label, as React's `Checkbox` renders it, on a
    native `<input type="checkbox">`.

        <.hm_field field={@form[:terms]}>
          <.hm_checkbox field={@form[:terms]} label="I agree to the terms" />
          <.hm_field_error field={@form[:terms]} />
        </.hm_field>

    Pass `field` to fill in `id` and `name`, check it when the field's value
    is `true` or `"true"`, and set `aria-invalid` and `aria-errormessage` once
    the field has been used and has errors, as with `hm_input/1`.

    A checked box submits `checked_value` (`"true"`). A hidden input with the
    same name comes first and submits `unchecked_value` (`"false"`), so
    unchecking the box is saved. For several boxes sharing a `name[]`, give
    each its `checked_value`, `checked` and `unchecked_value={nil}`.

    The label is `label` or the inner block. As in React, `class` and `style`
    go on the wrapping `<label>`; other attributes (`aria-*`, `phx-*`,
    `required`, ...) go on the checkbox.
    """
    attr :field, Phoenix.HTML.FormField, default: nil
    attr :id, :any, default: nil
    attr :name, :any, default: nil
    attr :value, :any, default: nil, doc: "The current value; checked when it is `checked_value`."
    attr :checked, :boolean, default: nil, doc: "Checks the box, whatever the value."
    attr :checked_value, :any, default: "true", doc: "Submitted while checked."

    attr :unchecked_value, :any,
      default: "false",
      doc: "Submitted while unchecked; `nil` submits nothing."

    attr :label, :string, default: nil

    attr :described, :boolean,
      default: false,
      doc: "Links the control to the `hm_field_description/1` with the same `field`."

    attr :disabled, :boolean, default: false
    attr :errors, :list, default: [], doc: "Error messages; any message marks the box invalid."
    attr :class, :any, default: nil
    attr :style, :string, default: nil
    attr :rest, :global, include: ~w(autofocus form required)
    slot :inner_block, doc: "The label, instead of `label`."

    def hm_checkbox(assigns) do
      assigns = check_assigns(assigns)

      ~H"""
      <label class={["hm-checkbox", @class]} {label_style(@style)}>
        <.check_input type="checkbox" class="hm-checkbox-input" {@input} />
        <span class="hm-checkbox-indicator" data-disabled={@disabled} aria-hidden="true"></span>
        <span :if={@label || @inner_block != []} class="hm-checkbox-label">
          {@label}{render_slot(@inner_block)}
        </span>
      </label>
      """
    end

    @doc """
    Renders an on/off switch with a label, as React's `Switch` renders it: a
    native checkbox with `role="switch"`, so Space toggles it and its state
    is announced as on or off.

        <.hm_switch field={@form[:sms]} label="Send me text notifications" />

    It takes `field`, `value`, `checked`, `checked_value`, `unchecked_value`
    and `errors`, and submits `"true"` or `"false"`, like `hm_checkbox/1`.
    `class` and `style` go on the wrapping `<label>`; other attributes go on
    the switch.
    """
    attr :field, Phoenix.HTML.FormField, default: nil
    attr :id, :any, default: nil
    attr :name, :any, default: nil
    attr :value, :any, default: nil, doc: "The current value; on when it is `checked_value`."
    attr :checked, :boolean, default: nil, doc: "Turns the switch on, whatever the value."
    attr :checked_value, :any, default: "true", doc: "Submitted while on."

    attr :unchecked_value, :any,
      default: "false",
      doc: "Submitted while off; `nil` submits nothing."

    attr :label, :string, default: nil
    attr :size, :string, default: "md", values: ~w(sm md lg)

    attr :described, :boolean,
      default: false,
      doc: "Links the control to the `hm_field_description/1` with the same `field`."

    attr :disabled, :boolean, default: false
    attr :errors, :list, default: [], doc: "Error messages; any message marks the switch invalid."
    attr :class, :any, default: nil
    attr :style, :string, default: nil
    attr :rest, :global, include: ~w(autofocus form required)
    slot :inner_block, doc: "The label, instead of `label`."

    def hm_switch(assigns) do
      assigns = check_assigns(assigns)

      ~H"""
      <label class={["hm-switch", @class]} {label_style(@style)} data-size={@size}>
        <.check_input type="checkbox" role="switch" class="hm-switch-input" {@input} />
        <span class="hm-switch-track" data-disabled={@disabled} aria-hidden="true">
          <span class="hm-switch-thumb"></span>
        </span>
        <span :if={@label || @inner_block != []} class="hm-switch-label">
          {@label}{render_slot(@inner_block)}
        </span>
      </label>
      """
    end

    defp check_assigns(assigns) do
      assigns = form_control(assigns)

      checked =
        if is_nil(assigns.checked),
          do: same_value?(assigns.value, assigns.checked_value),
          else: assigns.checked

      assign(assigns, :input, %{
        id: assigns.id,
        name: assigns.name,
        value: assigns.checked_value,
        unchecked_value: assigns.unchecked_value,
        checked: checked,
        disabled: assigns.disabled,
        rest: assigns.control
      })
    end

    # The hidden unchecked value, then the checkbox.
    defp check_input(assigns) do
      ~H"""
      <input
        :if={@name && !is_nil(@unchecked_value)}
        type="hidden"
        name={@name}
        value={@unchecked_value}
        disabled={@disabled}
        form={@rest[:form]}
      />
      <input
        type={@type}
        role={assigns[:role]}
        id={@id}
        name={@name}
        value={@value}
        checked={@checked}
        disabled={@disabled}
        class={@class}
        {@rest}
      />
      """
    end

    @doc """
    Renders a group of radios with a legend, as React's `RadioGroup` renders
    it: a `<fieldset role="radiogroup">` labelled by its `<legend>`, holding
    native radios that share a `name`, so the arrow keys move the selection.
    The group always has an accessible name: give it a `legend` (its id comes
    from `id`, `field` or `name`) or an `aria-label`, or it raises.

        <.hm_field field={@form[:role]}>
          <.hm_radio_group
            field={@form[:role]}
            legend="Role"
            options={[{"Pilot", "pilot"}, {"Volunteer", "volunteer"}]}
          />
          <.hm_field_error field={@form[:role]} />
        </.hm_field>

    Pass `field` to fill in `id`, `name` and the chosen `value`, and to set
    `aria-invalid` and `aria-errormessage` on the group once the field has
    been used and has errors. `options` takes `{label, value}` tuples, maps
    or keyword lists with `:label` and `:value`, or plain strings. For radios
    that need more (a disabled one, a rich label), render `hm_radio/1`s in
    the inner block, after the options:

        <.hm_radio_group field={@form[:role]} legend="Role">
          <.hm_radio field={@form[:role]} value="pilot" label="Pilot" />
          <.hm_radio field={@form[:role]} value="volunteer" label="Volunteer" disabled />
        </.hm_radio_group>

    A hidden input with the group's `name` and an empty value comes first, so
    the form submits the field (as `""`) even while nothing is chosen, and
    its errors can show. Other attributes go on the `<fieldset>`.
    """
    attr :field, Phoenix.HTML.FormField, default: nil
    attr :id, :any, default: nil, doc: "The fieldset's; radio ids are `\"\#{id}_\#{value}\"`."
    attr :name, :any, default: nil
    attr :value, :any, default: nil, doc: "The chosen value."
    attr :legend, :string, default: nil, doc: "The group's visible and accessible label."
    attr :options, :list, default: []

    attr :described, :boolean,
      default: false,
      doc: "Links the control to the `hm_field_description/1` with the same `field`."

    attr :disabled, :boolean, default: false
    attr :required, :boolean, default: false
    attr :errors, :list, default: [], doc: "Error messages; any message marks the group invalid."
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, doc: "`hm_radio/1`s, after the options."

    def hm_radio_group(assigns) do
      id = assigns.id || (assigns.field && assigns.field.id) || radio_group_id(assigns.name)
      assigns = assigns |> assign(:id, id) |> form_control()
      assigns = assign(assigns, :options, Enum.map(assigns.options, &combobox_option/1))
      ensure_radio_group_name!(assigns)

      ~H"""
      <fieldset
        id={@id}
        class={["hm-radio-group", @class]}
        disabled={@disabled}
        {attrs(@control, role: "radiogroup", "aria-labelledby": @legend && "#{@id}-legend")}
      >
        <legend :if={@legend} id={@id && "#{@id}-legend"} class="hm-radio-legend">{@legend}</legend>
        <input :if={@name} type="hidden" name={@name} value="" />
        <div class="hm-radio-options">
          <.hm_radio
            :for={option <- @options}
            id={@id && radio_id(@id, option.value)}
            name={@name}
            value={option.value}
            checked={same_value?(@value, option.value)}
            label={option.label}
            required={@required}
          />
          {render_slot(@inner_block)}
        </div>
      </fieldset>
      """
    end

    # The legend names the group through aria-labelledby, which needs an id:
    # fall back to one derived from the name, as Phoenix.HTML.Form.input_id/2 does.
    defp radio_group_id(nil), do: nil

    defp radio_group_id(name),
      do: String.replace(to_string(name), ~r/[^a-zA-Z0-9_-]+/, "_") |> String.trim("_")

    defp ensure_radio_group_name!(assigns) do
      named_by_rest? =
        Map.has_key?(assigns.rest, :"aria-label") or
          Map.has_key?(assigns.rest, :"aria-labelledby")

      cond do
        assigns.legend && is_nil(assigns.id) ->
          raise ArgumentError,
                "hm_radio_group needs an id, a name or a field, so its legend can name the group"

        is_nil(assigns.legend) and not named_by_rest? ->
          raise ArgumentError,
                "hm_radio_group needs a legend (or an aria-label), so the group has an accessible name"

        true ->
          :ok
      end
    end

    @doc """
    Renders a radio with a label, as React's `Radio` renders it, on a native
    `<input type="radio">`. Use it in `hm_radio_group/1`.

    Pass `field` to fill in `name`, the `id` (`"\#{field.id}_\#{value}"`) and
    `checked` (whether the field's value is this `value`). As in React,
    `class` and `style` go on the wrapping `<label>`; other attributes go on
    the radio.
    """
    attr :field, Phoenix.HTML.FormField, default: nil
    attr :id, :any, default: nil
    attr :name, :any, default: nil
    attr :value, :any, required: true, doc: "Submitted while chosen."
    attr :checked, :boolean, default: nil
    attr :label, :string, default: nil
    attr :disabled, :boolean, default: false
    attr :class, :any, default: nil
    attr :style, :string, default: nil
    attr :rest, :global, include: ~w(autofocus form required)
    slot :inner_block, doc: "The label, instead of `label`."

    def hm_radio(%{field: %Phoenix.HTML.FormField{} = field} = assigns) do
      assigns
      |> assign(field: nil)
      |> assign(:id, assigns.id || radio_id(field.id, assigns.value))
      |> assign(:name, assigns.name || field.name)
      |> assign(
        :checked,
        if(is_nil(assigns.checked),
          do: same_value?(field.value, assigns.value),
          else: assigns.checked
        )
      )
      |> hm_radio()
    end

    def hm_radio(assigns) do
      ~H"""
      <label class={["hm-radio", @class]} {label_style(@style)}>
        <input
          type="radio"
          id={@id}
          name={@name}
          value={@value}
          checked={@checked}
          disabled={@disabled}
          class="hm-radio-input"
          {@rest}
        />
        <span class="hm-radio-indicator" data-disabled={@disabled} aria-hidden="true"></span>
        <span :if={@label || @inner_block != []} class="hm-radio-label">
          {@label}{render_slot(@inner_block)}
        </span>
      </label>
      """
    end

    # `style={nil}` would render `style=""`.
    defp label_style(nil), do: %{}
    defp label_style(style), do: %{style: style}

    # Compares two values as they are submitted.
    defp same_value?(nil, _value), do: false
    defp same_value?(a, b), do: value_string(a) == value_string(b)

    defp value_string(value),
      do: value |> Phoenix.HTML.html_escape() |> Phoenix.HTML.safe_to_string()

    # As `Phoenix.HTML.Form.input_id/3`.
    defp radio_id(id, value), do: "#{id}_" <> String.replace(value_string(value), ~r/\W/u, "_")

    @doc """
    Translates a form error (`{message, opts}`) into a string.

    Uses the `{module, function}` configured under `:error_translator` in the
    `:harmonium` application environment when present; otherwise
    interpolates `%{key}` placeholders in the message.
    """
    @spec translate_error({String.t(), keyword()} | String.t()) :: String.t()
    def translate_error({message, opts} = error) do
      case Application.get_env(:harmonium, :error_translator) do
        {module, function} ->
          apply(module, function, [error])

        nil ->
          Enum.reduce(opts, message, fn {key, value}, acc ->
            String.replace(acc, "%{#{key}}", fn _ -> to_string(value) end)
          end)
      end
    end

    def translate_error(message) when is_binary(message), do: message

    defp form_control(%{field: %Phoenix.HTML.FormField{} = field} = assigns) do
      name =
        if assigns[:multiple] || assigns[:rest][:multiple],
          do: field.name <> "[]",
          else: field.name

      assigns
      |> assign(field: nil, errors: field_errors(field) ++ assigns.errors)
      |> assign(:id, assigns.id || field.id)
      |> assign(:name, assigns.name || name)
      |> assign(:value, if(is_nil(assigns.value), do: field.value, else: assigns.value))
      |> form_control()
    end

    # `control` is the attributes for the control: the consumer's (`rest`), over
    # those that link it to its error and description.
    defp form_control(%{id: id} = assigns) do
      invalid = assigns.errors != []

      assign(assigns,
        invalid: invalid,
        control:
          attrs(assigns[:rest] || %{},
            "aria-invalid": invalid && "true",
            "aria-errormessage": invalid && id && error_id(id),
            "aria-describedby": assigns[:described] && id && description_id(id)
          )
      )
    end

    defp field_errors(nil), do: []

    defp field_errors(%Phoenix.HTML.FormField{} = field) do
      if used_input?(field), do: Enum.map(field.errors, &translate_error/1), else: []
    end

    defp error_id(id), do: "#{id}-error"
    defp description_id(id), do: "#{id}-description"

    # ------------------------------------------------------------------
    # Combobox and multi select
    # ------------------------------------------------------------------

    @sr_only "position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0"

    # Attributes that name or describe the text input rather than the root.
    @combobox_input_attrs ~w(aria-label aria-labelledby aria-describedby autofocus)a

    @doc """
    Renders a searchable single select whose options come from the server, as
    React's `Combobox` renders it. For lists too long to send to the page,
    such as 20,000 airports: typing sends the query to your LiveView, which
    answers with the matching `options`.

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

    The text input only searches: it has no `name`, so it isn't submitted and
    doesn't trigger the form's `phx-change`. The chosen value is in a hidden
    input with the field's `name`, so it submits like any other field;
    choosing an option fires the form's `phx-change` (`_target` is the
    field). Errors show once the field has been used, and the input gets
    `aria-invalid` and `aria-errormessage`, as with `hm_input/1`.

    ## Searching

    After the user pauses typing for `debounce` ms, `on_search` runs with the
    query as `"value"` (it is the `phx-click` of a hidden button, so it can be
    an event name or a `Phoenix.LiveView.JS` command, such as
    `JS.push("search", target: @myself)`). Assign the results to `options`:

        def handle_event("search_airports", %{"value" => query}, socket) do
          {:noreply, assign(socket, airports: Airports.search(query))}
        end

    For a slow search, set `loading` while it runs (for example with
    `start_async/3`): the list then says `loading_text` instead of results.
    When there are no options the list says `empty_text`.

    ## The selected label

    The input shows the label of the current value, looked up in `options`
    and then in `selected` (an option, or the options, you know are chosen).
    Pass `selected` whenever the value may not be among the latest search
    results: when editing a saved record, or after the user searched again
    without choosing. Without a label, the value itself is shown.

    ## Options

    `options` and `selected` take `{label, value}` tuples, maps or keyword
    lists with `:label` and `:value` (atom or string keys), or plain strings
    (label and value). Values are compared as strings.

    ## Browser behavior

    Needs `harmonium.js`, which follows the WAI-ARIA combobox pattern as
    React's Base UI combobox does: the results open below the input (flipping
    above it and staying on screen when there's no room); ArrowDown and
    ArrowUp move the highlight (`aria-activedescendant`, `data-highlighted`),
    passing through the input at either end; Enter or a click chooses the
    highlighted option, which is announced, and closes the list; Escape
    closes the list and puts the chosen label back, and with the list closed
    Escape clears only typed text, never the value; Tab closes it and moves
    on. Clearing the text clears the value. The open list, highlight and focus survive
    LiveView re-renders; new results keep the highlighted option when it is
    still there.

    Without the script the input shows the chosen label and the form submits
    the current value, but you can't search.

    `aria-label`, `aria-labelledby`, `aria-describedby` and `autofocus` go on
    the text input; other attributes go on the root `<div>`. `id` (from
    `field` or given) is the text input's; the list is `"\#{id}-listbox"`.
    """
    attr :field, Phoenix.HTML.FormField, default: nil
    attr :id, :any, default: nil, doc: "Required without `field`."
    attr :name, :any, default: nil
    attr :value, :any, default: nil
    attr :options, :list, default: [], doc: "The search results."
    attr :selected, :any, default: nil, doc: "The chosen option, to label the value."

    attr :on_search, :any,
      required: true,
      doc: "Event name or `Phoenix.LiveView.JS` command; receives `%{\"value\" => query}`."

    attr :debounce, :integer, default: 300, doc: "Milliseconds to wait after typing."
    attr :loading, :boolean, default: false, doc: "Shows `loading_text` instead of results."
    attr :loading_text, :string, default: "Loading..."
    attr :empty_text, :string, default: "No results"
    attr :placeholder, :string, default: "Search..."

    attr :selected_text, :string,
      default: "%{label}, selected",
      doc: "Announced when an option is chosen."

    attr :described, :boolean,
      default: false,
      doc: "Links the control to the `hm_field_description/1` with the same `field`."

    attr :disabled, :boolean, default: false
    attr :errors, :list, default: []
    attr :class, :any, default: nil
    attr :rest, :global, include: ~w(autofocus)

    def hm_combobox(assigns) do
      assigns = combobox_assigns(assigns, "hm_combobox")
      [value | _] = assigns.values ++ [""]
      label = if value == "", do: "", else: Map.get(assigns.labels, value, value)

      assigns =
        assign(assigns,
          value: value,
          label: label,
          shown: assigns.options,
          status: combobox_status(assigns, assigns.options)
        )

      ~H"""
      <hm-combobox debounce={@debounce} style="display: contents">
        <div class={["hm-combobox", @class]} data-selected-text={@selected_text} {@root_attrs}>
          <input
            type="text"
            id={@id}
            class="hm-combobox-input"
            value={@label}
            placeholder={@placeholder}
            disabled={@disabled}
            {combobox_input_attrs(assigns)}
          />
          <.combobox_value name={@name} value={@value} disabled={@disabled} />
          <.combobox_popup
            kind="combobox"
            id={@id}
            on_search={@on_search}
            disabled={@disabled}
            shown={@shown}
            values={@values}
            status={@status}
            loading={@loading}
          />
          <span id={"#{@id}-announce"} role="status" phx-update="ignore" style={@sr_only}></span>
        </div>
      </hm-combobox>
      """
    end

    @doc """
    Renders a searchable multi select whose options come from the server, as
    React's `MultiSelect` renders it: chosen options show as removable tags
    before the text input.

        <.hm_multi_select
          field={@form[:crew]}
          options={@people}
          selected={@crew}
          on_search="search_crew"
          placeholder="Add crew"
        />

    Each value is submitted as `name[]` (e.g. `flight[crew][]`) from a hidden
    input in its tag. An empty `name[]` comes first, so removing every tag
    submits `[""]`, which `Ecto.Changeset.cast/4` turns into `[]` for an
    array field.

    Search, `selected`, `options`, `loading`, `empty_text`, errors and the
    keyboard work as in `hm_combobox/1`, except that choosing an option adds
    a tag, clears the text and keeps the list open for the next one; chosen
    options are left out of the list. The field is one Tab stop: as in Base
    UI, ArrowLeft at the start of the input moves to the last tag, ArrowLeft
    and ArrowRight move between tags (past the last, back to the input), and
    Backspace or Delete removes the focused tag. Backspace in the empty
    input removes the last tag, and each tag's remove button (named
    `"\#{remove_label} \#{label}"`) removes it; each addition or removal is
    announced. Escape never removes tags. Choosing or removing fires the
    form's `phx-change`, so render the tags from the field's new value.
    """
    attr :field, Phoenix.HTML.FormField, default: nil
    attr :id, :any, default: nil, doc: "Required without `field`."
    attr :name, :any, default: nil, doc: "Without `field`, include the `[]`."
    attr :value, :list, default: nil, doc: "The chosen values."
    attr :options, :list, default: [], doc: "The search results."
    attr :selected, :list, default: [], doc: "The chosen options, to label the values."

    attr :on_search, :any,
      required: true,
      doc: "Event name or `Phoenix.LiveView.JS` command; receives `%{\"value\" => query}`."

    attr :debounce, :integer, default: 300, doc: "Milliseconds to wait after typing."
    attr :loading, :boolean, default: false, doc: "Shows `loading_text` instead of results."
    attr :loading_text, :string, default: "Loading..."
    attr :empty_text, :string, default: "No results"
    attr :placeholder, :string, default: "Select..."
    attr :remove_label, :string, default: "Remove", doc: "Prefix of each remove button's name."

    attr :selected_text, :string,
      default: "%{label}, added",
      doc: "Announced when an option is chosen."

    attr :removed_text, :string,
      default: "%{label}, removed",
      doc: "Announced when a tag is removed."

    attr :described, :boolean,
      default: false,
      doc: "Links the control to the `hm_field_description/1` with the same `field`."

    attr :disabled, :boolean, default: false
    attr :errors, :list, default: []
    attr :class, :any, default: nil
    attr :rest, :global, include: ~w(autofocus)

    def hm_multi_select(assigns) do
      assigns = combobox_assigns(assigns, "hm_multi_select")
      chosen = Enum.map(assigns.values, &%{value: &1, label: Map.get(assigns.labels, &1, &1)})
      shown = Enum.reject(assigns.options, &(&1.value in assigns.values))

      assigns =
        assign(assigns,
          chosen: chosen,
          shown: shown,
          status: combobox_status(assigns, shown)
        )

      ~H"""
      <hm-multi-select debounce={@debounce} style="display: contents">
        <div
          class={["hm-multi-select", @class]}
          data-disabled={@disabled}
          data-remove-label={@remove_label}
          data-selected-text={@selected_text}
          data-removed-text={@removed_text}
          {@root_attrs}
        >
          <.combobox_value name={@name} value="" disabled={@disabled} />
          <div class="hm-multi-select-control" role={@chosen != [] && "toolbar"}>
            <span
              :for={option <- @chosen}
              class="hm-multi-select-tag"
              data-value={option.value}
              tabindex="-1"
            >
              {option.label}<button
                type="button"
                class="hm-multi-select-tag-remove"
                tabindex="-1"
                aria-label={"#{@remove_label} #{option.label}"}
                disabled={@disabled}
              >&times;</button><.combobox_value
                name={@name}
                value={option.value}
                disabled={@disabled}
              />
            </span>
            <input
              type="text"
              id={@id}
              class="hm-multi-select-input"
              placeholder={if @chosen == [], do: @placeholder, else: ""}
              data-placeholder={@placeholder}
              disabled={@disabled}
              {combobox_input_attrs(assigns)}
            />
          </div>
          <.combobox_popup
            kind="multi-select"
            id={@id}
            on_search={@on_search}
            disabled={@disabled}
            shown={@shown}
            values={@values}
            status={@status}
            loading={@loading}
          />
          <span id={"#{@id}-announce"} role="status" phx-update="ignore" style={@sr_only}></span>
        </div>
      </hm-multi-select>
      """
    end

    defp combobox_assigns(assigns, component) do
      assigns = form_control(assign(assigns, :multiple, component == "hm_multi_select"))

      if is_nil(assigns.id),
        do: raise(ArgumentError, "#{component} needs an id or a field")

      options = Enum.map(assigns.options, &combobox_option/1)
      selected = assigns.selected |> selected_options() |> Enum.map(&combobox_option/1)

      values =
        assigns.value
        |> List.wrap()
        |> Enum.reject(&(&1 in [nil, ""]))
        |> Enum.map(&to_string/1)

      {input_attrs, root_attrs} = Map.split(assigns.rest, @combobox_input_attrs)

      assign(assigns,
        options: options,
        values: values,
        labels: Map.new(selected ++ options, &{&1.value, &1.label}),
        input_attrs: input_attrs,
        root_attrs: root_attrs,
        sr_only: @sr_only
      )
    end

    defp combobox_status(%{loading: true, loading_text: text}, _shown), do: text
    defp combobox_status(%{empty_text: text}, []), do: text
    defp combobox_status(_assigns, _shown), do: nil

    # The combobox ARIA on the text input. The script owns `aria-expanded`,
    # `aria-activedescendant` and `data-popup-open`.
    defp combobox_input_attrs(assigns) do
      attrs(assigns.input_attrs,
        role: "combobox",
        "aria-expanded": "false",
        "aria-haspopup": "listbox",
        "aria-controls": "#{assigns.id}-listbox",
        "aria-autocomplete": "list",
        "aria-invalid": assigns.invalid && "true",
        "aria-errormessage": assigns.invalid && error_id(assigns.id),
        "aria-describedby": assigns.described && description_id(assigns.id),
        autocomplete: "off",
        autocorrect: "off",
        autocapitalize: "none",
        spellcheck: "false",
        "phx-mounted":
          JS.ignore_attributes(["aria-expanded", "aria-activedescendant", "data-popup-open"])
      )
    end

    # A submitted value. A text input with `hidden` rather than
    # `type="hidden"`, so LiveView reports the field as unused (and its
    # errors stay hidden) until the user chooses something or submits.
    attr :name, :any, required: true
    attr :value, :any, required: true
    attr :disabled, :boolean, default: false

    defp combobox_value(assigns) do
      ~H"""
      <input
        type="text"
        hidden
        name={@name}
        value={@value}
        disabled={@disabled}
        autocomplete="off"
        tabindex="-1"
        data-hm-value
      />
      """
    end

    defp combobox_popup(assigns) do
      ~H"""
      <button
        type="button"
        hidden
        tabindex="-1"
        data-hm-search
        phx-click={@on_search}
        disabled={@disabled}
      ></button>
      <div
        class={"hm-#{@kind}-positioner"}
        role="presentation"
        data-side="bottom"
        data-empty={@kind == "combobox" and @shown == []}
        hidden
        phx-mounted={ignore_positioner()}
      >
        <div class={"hm-#{@kind}-popup"} role="presentation">
          <div
            class={"hm-#{@kind}-empty"}
            id={"#{@id}-status"}
            role="status"
            aria-live="polite"
            aria-atomic="true"
            phx-no-format
          >{@status}</div>
          <ul
            class={"hm-#{@kind}-list"}
            id={"#{@id}-listbox"}
            role="listbox"
            aria-multiselectable={@kind == "multi-select" && "true"}
            aria-busy={@loading && "true"}
            hidden={@loading or @shown == []}
            phx-mounted={JS.ignore_attributes(["aria-label"])}
          >
            <li
              :for={{option, index} <- Enum.with_index(@shown)}
              id={"#{@id}-option-#{index}"}
              class={"hm-#{@kind}-option"}
              role="option"
              data-value={option.value}
              aria-selected={to_string(option.value in @values)}
              data-selected={option.value in @values}
              phx-mounted={JS.ignore_attributes(["data-highlighted"])}
            >
              {option.label}
            </li>
          </ul>
        </div>
      </div>
      """
    end

    # One option may itself be a keyword list.
    defp selected_options(selected) do
      if Keyword.keyword?(selected) and Keyword.has_key?(selected, :value),
        do: [selected],
        else: List.wrap(selected)
    end

    defp combobox_option({label, value}), do: combobox_option(label, value)

    defp combobox_option(%{} = option) do
      field = fn key ->
        case Map.fetch(option, key) do
          {:ok, value} -> value
          :error -> Map.get(option, Atom.to_string(key))
        end
      end

      combobox_option(field.(:label), field.(:value))
    end

    defp combobox_option([{key, _} | _] = option) when is_atom(key),
      do: combobox_option(option[:label], option[:value])

    defp combobox_option(value), do: combobox_option(value, value)

    defp combobox_option(label, value), do: %{label: to_string(label), value: to_string(value)}

    # ------------------------------------------------------------------
    # Feedback
    # ------------------------------------------------------------------

    @doc "Renders a badge."
    attr :variant, :string,
      default: "neutral",
      values: ~w(primary secondary success warning error neutral)

    attr :size, :string, default: "md", values: ~w(sm md lg)
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_badge(assigns) do
      ~H"""
      <span class={["hm-badge", @class]} data-variant={@variant} data-size={@size} {@rest}>
        {render_slot(@inner_block)}
      </span>
      """
    end

    @doc """
    Renders an alert. Info and success alerts use `role="status"`; warning and
    error alerts use `role="alert"`.

    Set `dismissible` to render a dismiss button; `on_dismiss` is its
    `phx-click` (an event name or a `Phoenix.LiveView.JS` command).
    """
    attr :variant, :string, default: "info", values: ~w(info success warning error)
    attr :dismissible, :boolean, default: false
    attr :on_dismiss, :any, default: nil
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_alert(assigns) do
      ~H"""
      <div
        class={["hm-alert", @class]}
        data-variant={@variant}
        {attrs(@rest, role: if(@variant in ~w(warning error), do: "alert", else: "status"))}
      >
        <div class="hm-alert-content">{render_slot(@inner_block)}</div>
        <button
          :if={@dismissible}
          type="button"
          class="hm-alert-dismiss"
          aria-label="Dismiss"
          phx-click={@on_dismiss}
        >
          &times;
        </button>
      </div>
      """
    end

    @doc "Renders a loading spinner with `role=\"status\"`."
    attr :size, :string, default: "md", values: ~w(sm md lg)
    attr :label, :string, default: "Loading", doc: "Accessible label."
    attr :class, :any, default: nil
    attr :rest, :global

    def hm_spinner(assigns) do
      ~H"""
      <span
        class={["hm-spinner", @class]}
        data-size={@size}
        {attrs(@rest, role: "status", "aria-label": @label)}
      >
        <span class="hm-spinner-circle"></span>
      </span>
      """
    end

    @doc """
    Renders a progress bar with `role="progressbar"`.

    `show_label` prints the rounded percentage after the bar; an inner block
    replaces that label. A `max` of zero or less renders an empty bar.
    """
    attr :value, :any, default: 0, doc: "Current value (a number)."
    attr :max, :any, default: 100, doc: "Maximum value (a number)."
    attr :size, :string, default: "md", values: ~w(sm md lg)

    attr :variant, :string,
      default: "primary",
      values: ~w(primary secondary success warning error)

    attr :show_label, :boolean, default: false
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block

    def hm_progress(assigns) do
      valid? = is_number(assigns.max) and assigns.max > 0

      assigns =
        assigns
        |> assign(:percent, percent(assigns.value, assigns.max))
        |> assign(:value_max, if(valid?, do: assigns.max, else: 0))
        |> assign(
          :value_now,
          if(valid? and is_number(assigns.value),
            do: assigns.value |> max(0) |> min(assigns.max),
            else: 0
          )
        )

      ~H"""
      <div
        class={["hm-progress", @class]}
        data-variant={@variant}
        data-size={@size}
        {attrs(@rest,
          role: "progressbar",
          "aria-valuenow": @value_now,
          "aria-valuemin": "0",
          "aria-valuemax": @value_max
        )}
      >
        <div class="hm-progress-bar" style={"width: #{format_percent(@percent)}%"}></div>
      </div>
      <span :if={@show_label or @inner_block != []} class="hm-progress-label" aria-hidden="true">
        <%= if @inner_block != [] do %>
          {render_slot(@inner_block)}
        <% else %>
          {round(@percent)}%
        <% end %>
      </span>
      """
    end

    defp percent(value, max) when is_number(value) and is_number(max) and max > 0 do
      (value / max * 100) |> max(0) |> min(100)
    end

    defp percent(_value, _max), do: 0

    defp format_percent(percent) when is_integer(percent), do: Integer.to_string(percent)

    defp format_percent(percent) do
      rounded = Float.round(percent, 2)

      if rounded == trunc(rounded),
        do: Integer.to_string(trunc(rounded)),
        else: to_string(rounded)
    end

    @doc "Renders a skeleton loading placeholder (hidden from assistive technology)."
    attr :variant, :string, default: "text", values: ~w(text circular rectangular)
    attr :width, :string, default: nil, doc: "CSS width, e.g. `\"120px\"`."
    attr :height, :string, default: nil, doc: "CSS height, e.g. `\"1rem\"`."
    attr :class, :any, default: nil
    attr :rest, :global

    def hm_skeleton(assigns) do
      # Size declarations go first so a consumer `style` can still override them.
      style =
        [width: assigns.width, height: assigns.height]
        |> Enum.reject(fn {_key, value} -> is_nil(value) end)
        |> Enum.map(fn {key, value} -> "#{key}: #{value};" end)
        |> Enum.concat(List.wrap(assigns.rest[:style]))
        |> Enum.join(" ")

      rest = if style == "", do: assigns.rest, else: Map.put(assigns.rest, :style, style)
      assigns = assign(assigns, :rest, rest)

      ~H"""
      <div class={["hm-skeleton", @class]} data-variant={@variant} {attrs(@rest, "aria-hidden": "true")}>
      </div>
      """
    end

    @doc """
    Renders a fixed-position container for toasts.

    It is the toasts' live region (`role="region"`, `aria-live="polite"`), as
    in React's `ToastProvider`: render it once, so it is in the page before any
    toast, and each toast added inside it is announced once. With
    `harmonium.js` loaded, F6 moves focus to it, as in React.
    """
    attr :position, :string,
      default: "top-right",
      values: ~w(top-right top-left bottom-right bottom-left)

    attr :label, :string, default: "Notifications", doc: "Accessible name of the region."
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block

    def hm_toast_container(assigns) do
      ~H"""
      <div
        class={["hm-toast-container", @class]}
        data-position={@position}
        {attrs(@rest,
          role: "region",
          tabindex: "-1",
          "aria-live": "polite",
          "aria-atomic": "false",
          "aria-relevant": "additions text",
          "aria-label": @label
        )}
      >
        {render_slot(@inner_block)}
      </div>
      """
    end

    @doc """
    Renders a toast. Put it inside `hm_toast_container/1`, which announces it.
    `warning` and `error` toasts are also `role="alert"`, so they are announced
    right away, as in React.

    `on_dismiss` (an event name or `Phoenix.LiveView.JS` command) renders a
    dismiss button. With `harmonium.js` loaded, the toast dismisses itself
    after `duration` milliseconds (default 5000; `0` or `:infinity` keeps it
    open), pausing while it is hovered or focused: it clicks the dismiss button
    when there is one, so `on_dismiss` runs, and otherwise removes the toast
    from the page. The server doesn't know about that removal: give a toast
    that LiveView re-renders an `on_dismiss` that stops rendering it.
    """
    attr :variant, :string, default: "info", values: ~w(info success warning error)
    attr :on_dismiss, :any, default: nil
    attr :duration, :any, default: 5000, doc: "Milliseconds before it dismisses itself."
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_toast(assigns) do
      assigns =
        assign(
          assigns,
          :duration,
          if(is_integer(assigns.duration), do: assigns.duration, else: 0)
        )

      ~H"""
      <hm-toast duration={@duration} style="display: contents">
        <div
          class={["hm-toast-toast", @class]}
          data-variant={@variant}
          {attrs(@rest, role: @variant in ~w(warning error) && "alert")}
        >
          <span class="hm-toast-message">{render_slot(@inner_block)}</span>
          <button
            :if={@on_dismiss}
            type="button"
            class="hm-toast-dismiss"
            aria-label="Dismiss"
            phx-click={@on_dismiss}
          >
            &times;
          </button>
        </div>
      </hm-toast>
      """
    end

    # ------------------------------------------------------------------
    # Overlays
    # ------------------------------------------------------------------

    @doc """
    Renders a modal dialog inside its overlay while `open` is true.

    With `harmonium.js` loaded, `on_close` (an event name or
    `Phoenix.LiveView.JS` command) runs when the user presses Escape or clicks
    outside the dialog. When several are open, only the top one closes. A `JS`
    command needs an explicit `to` for its target. Without the script, close
    it with your own button.

    The script also moves focus into the dialog (the `autofocus` element, else
    the first focusable one, else the dialog), keeps Tab inside it, locks page
    scroll, and returns focus to the element that opened it when `open` turns
    false. Without `aria-labelledby` or `aria-label`, an `hm_dialog_header/1`
    inside labels it.
    """
    attr :open, :boolean, default: false
    attr :size, :string, default: "md", values: ~w(sm md lg full)
    attr :on_close, :any, default: nil
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_dialog(assigns) do
      ~H"""
      <.modal
        :if={@open}
        base="hm-dialog"
        on_close={@on_close}
        class={@class}
        data={["data-size": @size]}
        rest={@rest}
      >
        {render_slot(@inner_block)}
      </.modal>
      """
    end

    @doc """
    Renders a slide-out drawer inside its overlay while `open` is true.

    `on_close` and the focus behavior are as in `hm_dialog/1`.
    """
    attr :open, :boolean, default: false
    attr :side, :string, default: "right", values: ~w(left right)
    attr :size, :string, default: "md", values: ~w(sm md lg)
    attr :on_close, :any, default: nil
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_drawer(assigns) do
      ~H"""
      <.modal
        :if={@open}
        base="hm-drawer"
        on_close={@on_close}
        class={@class}
        data={["data-side": @side, "data-size": @size]}
        rest={@rest}
      >
        {render_slot(@inner_block)}
      </.modal>
      """
    end

    # harmonium.js clicks the hidden button to run `on_close`, so it gets the
    # `phx-target` and `phx-value-*` the consumer put on the dialog.
    defp modal(assigns) do
      ~H"""
      <hm-overlay style="display: contents">
        <button
          :if={@on_close}
          type="button"
          hidden
          data-hm-close
          phx-click={@on_close}
          {event_attrs(@rest)}
        ></button>
        <div class={"#{@base}-overlay"}>
          <div
            class={[@base, @class]}
            {@data}
            {attrs(@rest, role: "dialog", "aria-modal": "true", tabindex: "-1")}
          >
            {render_slot(@inner_block)}
          </div>
        </div>
      </hm-overlay>
      """
    end

    defp event_attrs(rest) do
      Map.filter(rest, fn {name, _value} ->
        name == :"phx-target" or String.starts_with?("#{name}", "phx-value-")
      end)
    end

    # The button that opens a popover or menu. `slot` is the consumer's
    # `:trigger`, whose attributes go on the button.
    attr :slot, :map, required: true
    attr :id, :string, required: true
    attr :class, :string, default: nil
    attr :haspopup, :string, required: true
    attr :controls, :string, required: true

    defp popup_trigger(assigns) do
      ~H"""
      <button
        type="button"
        id={"#{@id}-trigger"}
        class={["hm-button", @class, @slot[:class]]}
        data-variant={@slot[:variant] || "outline"}
        data-size={@slot[:size] || "md"}
        aria-haspopup={@haspopup}
        aria-expanded="false"
        aria-controls={@controls}
        {attrs(assigns_to_attributes(@slot, [:variant, :size, :class]), "phx-mounted": ignore_trigger())}
      >
        {render_slot(@slot)}
      </button>
      """
    end

    @doc """
    Renders a popover: a button (the `trigger` slot) that opens floating
    content (the inner block), as React's `Popover` does.

    Needs `harmonium.js`: the trigger toggles the content, which is placed on
    `side` (flipping to the other side and staying on screen when there's no
    room), takes focus, and closes on Escape, an outside click or when focus
    leaves it, returning focus to the trigger. The open state survives
    LiveView re-renders. Without the script the content stays hidden.

    The trigger is an `hm_button/1`-style `<button>`; its slot takes
    `variant` (default `"outline"`), `size` (default `"md"`), `class` and other
    attributes such as `aria-label`. `id` is required; the trigger is
    `"\#{id}-trigger"` and the content `"\#{id}-popup"`.

        <.hm_popover id="filters" side="bottom">
          <:trigger>Filters</:trigger>
          <.hm_stack gap="sm">...</.hm_stack>
        </.hm_popover>
    """
    attr :id, :string, required: true
    attr :side, :string, default: "bottom", values: ~w(top bottom left right)
    attr :class, :any, default: nil
    attr :rest, :global
    # Unvalidated, so `variant`, `size` and any button attribute pass through
    # without "undefined attribute" warnings in the caller.
    slot :trigger, required: true, validate_attrs: false, doc: "The button's content."
    slot :inner_block, required: true, doc: "The popover's content."

    def hm_popover(assigns) do
      ~H"""
      <hm-popover side={@side} style="display: contents">
        <div class={["hm-popover", @class]} id={@id} {@rest}>
          <.popup_trigger
            slot={hd(@trigger)}
            id={@id}
            class="hm-popover-trigger"
            haspopup="dialog"
            controls={"#{@id}-popup"}
          />
          <div
            class="hm-popover-positioner"
            data-side={@side}
            hidden
            phx-mounted={ignore_positioner()}
          >
            <div
              class="hm-popover-content"
              id={"#{@id}-popup"}
              role="dialog"
              tabindex="-1"
              data-side={@side}
              aria-labelledby={"#{@id}-trigger"}
              phx-mounted={JS.ignore_attributes(["data-side"])}
            >
              {render_slot(@inner_block)}
            </div>
          </div>
        </div>
      </hm-popover>
      """
    end

    @doc """
    Renders a tooltip: a short description of its inner block (the trigger)
    shown on hover and focus, as React's `Tooltip` does.

    The trigger must be focusable (for example an `hm_button/1`). Needs
    `harmonium.js`, which gives the trigger `aria-describedby` pointing at the
    tooltip, shows it on hover (after `delay` ms) and on keyboard focus, hides
    it on blur, Escape and when the pointer leaves both, and places it on
    `side`, flipping and staying on screen when there's no room. Without the script the tooltip stays
    hidden. The tooltip's id is `"\#{id}-content"`.

        <.hm_tooltip id="copy-tip" content="Copy link">
          <.hm_button variant="ghost" aria-label="Copy link">...</.hm_button>
        </.hm_tooltip>
    """
    attr :id, :string, required: true
    attr :content, :any, required: true, doc: "The tooltip text."
    attr :side, :string, default: "top", values: ~w(top bottom left right)
    attr :delay, :integer, default: 0, doc: "Milliseconds to wait before showing it on hover."
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_tooltip(assigns) do
      ~H"""
      <hm-tooltip side={@side} delay={@delay} style="display: contents">
        <div class={["hm-tooltip", @class]} id={@id} {@rest}>
          {render_slot(@inner_block)}
          <div
            class="hm-tooltip-positioner"
            data-side={@side}
            hidden
            phx-mounted={ignore_positioner()}
          >
            <div
              class="hm-tooltip-content"
              id={"#{@id}-content"}
              role="tooltip"
              data-side={@side}
              phx-mounted={JS.ignore_attributes(["data-side"])}
            >
              {@content}
            </div>
          </div>
        </div>
      </hm-tooltip>
      """
    end

    @doc """
    Renders a menu of actions, as React's `Menu` does. With a `trigger` slot
    it is a dropdown that opens from that button; without one it renders
    inline.

    Needs `harmonium.js`, which follows the WAI-ARIA menu button pattern:
    Enter, Space or ArrowDown on the trigger open the menu on its first item
    (ArrowUp on the last); the arrow keys move with wrap-around, Home and End
    jump, typing a letter moves to the next item starting with it, and
    disabled items are skipped. Enter or Space chooses the item (its
    `phx-click`, `navigate` or `href` runs) and closes the menu. Escape and a
    click outside close it and return focus to the trigger; Tab closes it and
    moves on. It opens on `side`, flipping and staying on screen when there's
    no room, and stays open across LiveView re-renders. Without the script the
    dropdown stays closed.

    The trigger is an `hm_button/1`-style `<button>`; its slot takes `variant`
    (default `"outline"`), `size` (default `"md"`), `class` and other
    attributes such as `aria-label`. `id` is required for a dropdown: the menu
    is `id` and the trigger `"\#{id}-trigger"`.

        <.hm_menu id="user-menu" side="bottom">
          <:trigger variant="ghost">Dana Broussard</:trigger>
          <.hm_menu_item navigate={~p"/profile"}>Profile</.hm_menu_item>
          <.hm_menu_separator />
          <.hm_menu_item href={~p"/users/log_out"} method="delete">Sign out</.hm_menu_item>
        </.hm_menu>
    """
    attr :id, :string, default: nil, doc: "Required with a `trigger`."
    attr :side, :string, default: "bottom", values: ~w(top bottom left right)
    attr :class, :any, default: nil
    attr :rest, :global

    slot :trigger,
      validate_attrs: false,
      doc: "The button's content. Without it, the menu renders inline."

    slot :inner_block, required: true, doc: "The menu's items."

    def hm_menu(%{trigger: [_ | _]} = assigns) do
      if is_nil(assigns.id), do: raise(ArgumentError, "hm_menu with a trigger needs an id")

      ~H"""
      <hm-menu side={@side} style="display: contents">
        <.popup_trigger slot={hd(@trigger)} id={@id} haspopup="menu" controls={@id} />
        <div
          class="hm-menu-positioner"
          data-side={@side}
          role="presentation"
          hidden
          phx-mounted={ignore_positioner()}
        >
          <div
            class={["hm-menu", @class]}
            id={@id}
            data-side={@side}
            {attrs(@rest,
              role: "menu",
              tabindex: "-1",
              "aria-labelledby": "#{@id}-trigger",
              "phx-mounted": JS.ignore_attributes(["data-side", "data-open"])
            )}
          >
            {render_slot(@inner_block)}
          </div>
        </div>
      </hm-menu>
      """
    end

    def hm_menu(assigns) do
      ~H"""
      <hm-menu style="display: contents">
        <div class={["hm-menu", @class]} id={@id} {attrs(@rest, role: "menu")}>
          {render_slot(@inner_block)}
        </div>
      </hm-menu>
      """
    end

    @doc """
    Renders an item of an `hm_menu/1` (`role="menuitem"`): a link when given
    `href`, `navigate` or `patch` (through `Phoenix.Component.link/1`),
    otherwise a `<button>` for `phx-click`. `variant="danger"` marks a
    destructive action. A disabled item is skipped by the keyboard and can't
    be chosen.
    """
    attr :variant, :string, default: "default", values: ~w(default danger)
    attr :disabled, :boolean, default: false
    attr :href, :any, default: nil
    attr :navigate, :string, default: nil
    attr :patch, :string, default: nil
    attr :replace, :boolean, default: false, doc: "For `patch` and `navigate`."
    attr :type, :string, default: "button", doc: "The button's type, when it isn't a link."
    attr :class, :any, default: nil

    attr :rest, :global, include: @link_attrs ++ ~w(form name value autofocus)

    slot :inner_block, required: true

    def hm_menu_item(assigns) do
      ~H"""
      <.action
        href={@href}
        navigate={@navigate}
        patch={@patch}
        replace={@replace}
        type={@type}
        disabled={@disabled}
        class={["hm-menu-item", @class]}
        data-variant={@variant}
        data-disabled={@disabled}
        {attrs(@rest,
          role: "menuitem",
          "phx-mounted": JS.ignore_attributes(["tabindex", "data-highlighted"])
        )}
      >
        {render_slot(@inner_block)}
      </.action>
      """
    end

    @doc "Renders a divider between groups of `hm_menu_item/1`s."
    attr :class, :any, default: nil
    attr :rest, :global

    def hm_menu_separator(assigns) do
      ~H"""
      <div class={["hm-menu-separator", @class]} {attrs(@rest, role: "separator")}></div>
      """
    end

    # ------------------------------------------------------------------
    # Navigation
    # ------------------------------------------------------------------

    @doc """
    Renders a tabbed interface. Which tab is `active` stays with the server:

        <.hm_tabs>
          <.hm_tabs_list aria-label="Settings">
            <.hm_tabs_trigger
              id="tab-account"
              aria-controls="panel-account"
              active={@tab == "account"}
              phx-click="select_tab"
              phx-value-tab="account"
            >
              Account
            </.hm_tabs_trigger>
            ...
          </.hm_tabs_list>
          <.hm_tabs_content
            id="panel-account"
            aria-labelledby="tab-account"
            active={@tab == "account"}
          >
            ...
          </.hm_tabs_content>
        </.hm_tabs>

    With `harmonium.js` (`<hm-tabs>`), the tabs are one Tab stop, and the arrow
    keys, Home and End move between them; Enter, Space or a click chooses one.
    Without it, each tab is a Tab stop.
    """
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_tabs(assigns) do
      ~H"""
      <hm-tabs style="display: contents">
        <div class={["hm-tabs", @class]} {@rest}>{render_slot(@inner_block)}</div>
      </hm-tabs>
      """
    end

    @doc "Renders a tab trigger (`role=\"tab\"`). Set `active` on the selected tab."
    attr :active, :boolean, default: false
    attr :class, :any, default: nil
    attr :rest, :global, include: ~w(disabled)
    slot :inner_block, required: true

    def hm_tabs_trigger(assigns) do
      ~H"""
      <button
        type="button"
        class={["hm-tabs-trigger", @class]}
        data-active={@active}
        data-state={if @active, do: "active", else: "inactive"}
        {attrs(@rest, role: "tab", "aria-selected": to_string(@active))}
      >
        {render_slot(@inner_block)}
      </button>
      """
    end

    @doc "Renders a tab panel (`role=\"tabpanel\"`) while `active` is true."
    attr :active, :boolean, default: false
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_tabs_content(assigns) do
      ~H"""
      <div
        :if={@active}
        class={["hm-tabs-content", @class]}
        {attrs(@rest, role: "tabpanel", tabindex: "0")}
      >
        {render_slot(@inner_block)}
      </div>
      """
    end

    @doc "Renders a step indicator for multi-step flows (`role=\"list\"`)."
    attr :orientation, :string, default: "horizontal", values: ~w(horizontal vertical)
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_stepper(assigns) do
      ~H"""
      <div class={["hm-stepper", @class]} data-orientation={@orientation} {attrs(@rest, role: "list")}>
        {render_slot(@inner_block)}
      </div>
      """
    end

    @doc """
    Renders a single step within a stepper: a numbered indicator (a check
    mark once completed), a label and an optional description.
    """
    attr :state, :string, default: "pending", values: ~w(pending active completed)
    attr :number, :any, default: nil, doc: "Step number shown in the indicator."
    attr :label, :string, required: true
    attr :description, :string, default: nil

    attr :completed_label, :string,
      default: "Completed",
      doc: "Text announced to screen readers for a completed step."

    attr :class, :any, default: nil
    attr :rest, :global

    def hm_stepper_step(assigns) do
      ~H"""
      <div
        class={["hm-stepper-step", @class]}
        data-state={@state}
        {attrs(@rest, role: "listitem", "aria-current": @state == "active" && "step")}
      >
        <div class="hm-stepper-indicator" data-state={@state}>
          <%= if @state == "completed" do %>
            <span aria-hidden="true">✓</span>
            <span style="position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0">
              {@completed_label}
            </span>
          <% else %>
            {@number}
          <% end %>
        </div>
        <div class="hm-stepper-content">
          <div class="hm-stepper-label">{@label}</div>
          <div :if={@description} class="hm-stepper-description">{@description}</div>
        </div>
      </div>
      """
    end

    @doc "Renders the connector line between two steps, hidden from assistive tech."
    attr :state, :string, default: "pending", values: ~w(pending completed)
    attr :class, :any, default: nil
    attr :rest, :global

    def hm_stepper_connector(assigns) do
      ~H"""
      <div
        class={["hm-stepper-connector", @class]}
        data-state={@state}
        {attrs(@rest, "aria-hidden": "true")}
      >
      </div>
      """
    end

    @doc """
    Renders pagination: previous and next controls around page numbers, as
    React's `Pagination` renders it. At most `max_visible` page numbers show,
    always including the first and last, with an ellipsis for skipped pages.

    The current page has `aria-current="page"`. "Previous" on the first page
    and "Next" on the last are disabled buttons, so they can't be focused or
    followed.

    Pages are links when given `patch`, `navigate` or `href`: a function that
    takes a page number and returns its path. With `patch`, LiveView updates
    the page through `handle_params/3`:

        <.hm_pagination
          page={@page}
          total_pages={@total_pages}
          patch={&~p"/users?page=\#{&1}"}
        />

    Or, with `on_page_change`, pages are buttons that send that event (a name
    or a `Phoenix.LiveView.JS` command) with the page as `"page"`:

        <.hm_pagination page={@page} total_pages={4} on_page_change="paginate" />

        def handle_event("paginate", %{"page" => page}, socket), do: ...
    """
    attr :page, :integer, required: true, doc: "The current page, from 1."
    attr :total_pages, :integer, required: true
    attr :max_visible, :integer, default: 5, doc: "The most page numbers to show."

    attr :patch, :any,
      default: nil,
      doc: "A function from a page number to its path, for `patch`."

    attr :navigate, :any, default: nil, doc: "As `patch`, for `navigate`."
    attr :href, :any, default: nil, doc: "As `patch`, for a full page load."
    attr :replace, :boolean, default: false, doc: "For `patch` and `navigate`."

    attr :on_page_change, :any,
      default: nil,
      doc: "An event (name or `JS`) sent with `\"page\"`, for pages as buttons."

    attr :label, :string, default: "Pagination", doc: "The navigation's accessible name."
    attr :previous_label, :string, default: "Previous page"
    attr :next_label, :string, default: "Next page"
    attr :class, :any, default: nil
    attr :rest, :global

    def hm_pagination(assigns) do
      # Clamp out-of-range input, as React does, so the controls never point
      # past either end.
      total = max(1, assigns.total_pages)
      page = assigns.page |> max(1) |> min(total)

      assigns =
        assign(assigns,
          page: page,
          total_pages: total,
          pages: page_range(page, total, assigns.max_visible),
          to: pagination_target!(assigns)
        )

      ~H"""
      <nav class={["hm-pagination", @class]} {attrs(@rest, "aria-label": @label)}>
        <.page_control
          page={@page - 1}
          to={@to}
          replace={@replace}
          disabled={@page <= 1}
          aria-label={@previous_label}
        >
          &lsaquo;
        </.page_control>
        <%= for item <- @pages do %>
          <span :if={item == :ellipsis} class="hm-pagination-ellipsis" aria-hidden="true">
            &hellip;
          </span>
          <.page_control
            :if={item != :ellipsis}
            page={item}
            to={@to}
            replace={@replace}
            current={item == @page}
          >
            {item}
          </.page_control>
        <% end %>
        <.page_control
          page={@page + 1}
          to={@to}
          replace={@replace}
          disabled={@page >= @total_pages}
          aria-label={@next_label}
        >
          &rsaquo;
        </.page_control>
      </nav>
      """
    end

    defp pagination_target!(assigns) do
      targets =
        for key <- [:patch, :navigate, :href, :on_page_change],
            value = assigns[key],
            not is_nil(value),
            do: {key, value}

      case targets do
        [{:on_page_change, event}] ->
          {:event, event}

        [{key, fun}] when is_function(fun, 1) ->
          {key, fun}

        [{key, _}] ->
          raise ArgumentError,
                "hm_pagination's #{key} must be a function from a page number to its path"

        _ ->
          raise ArgumentError,
                "hm_pagination needs exactly one of patch, navigate, href or on_page_change"
      end
    end

    attr :page, :integer, required: true
    attr :to, :any, required: true
    attr :replace, :boolean, default: false
    attr :disabled, :boolean, default: false
    attr :current, :boolean, default: false
    attr :rest, :global
    slot :inner_block, required: true

    defp page_control(%{disabled: true} = assigns) do
      ~H"""
      <button type="button" class="hm-pagination-button" disabled {@rest}>
        {render_slot(@inner_block)}
      </button>
      """
    end

    defp page_control(%{to: {:event, event}} = assigns) do
      assigns = assign(assigns, :event, event)

      ~H"""
      <button
        type="button"
        class="hm-pagination-button"
        data-active={@current}
        aria-current={@current && "page"}
        phx-click={@event}
        phx-value-page={@page}
        {@rest}
      >
        {render_slot(@inner_block)}
      </button>
      """
    end

    defp page_control(%{to: {kind, fun}} = assigns) do
      assigns = assign(assigns, :target, %{kind => fun.(assigns.page)})

      ~H"""
      <.link
        class="hm-pagination-button"
        replace={@replace}
        data-active={@current}
        aria-current={@current && "page"}
        {@target}
        {@rest}
      >
        {render_slot(@inner_block)}
      </.link>
      """
    end

    # Page numbers to show, with `:ellipsis` for skipped runs, as React's
    # `getPageRange`: at most `max_visible` pages, pinning the first and last
    # once there is room for them.
    defp page_range(page, total, max_visible) do
      visible = max(1, max_visible)

      cond do
        total <= visible ->
          Enum.to_list(1..total)

        # Too few slots to pin the first and last pages: a window around page.
        visible < 3 ->
          start = page |> Kernel.-(div(visible - 1, 2)) |> max(1) |> min(total - visible + 1)
          Enum.to_list(start..(start + visible - 1))

        true ->
          size = visible - 2
          start = page |> Kernel.-(div(size - 1, 2)) |> max(2) |> min(total - size)
          stop = start + size - 1

          [1] ++
            if(start > 2, do: [:ellipsis], else: []) ++
            Enum.to_list(start..stop) ++
            if(stop < total - 1, do: [:ellipsis], else: []) ++ [total]
      end
    end

    @doc """
    Renders breadcrumbs, as React's `Breadcrumbs` renders them: a
    `<nav aria-label="Breadcrumb">` with an ordered list and a decorative
    separator between items.

    Each `item` is a link through `Phoenix.Component.link/1` (`navigate`,
    `patch` or `href`, plus any other link attribute). The current page, the
    last item unless one sets `current`, has `aria-current="page"` and is not
    a link.

        <.hm_breadcrumbs>
          <:item navigate={~p"/requests"}>Supply requests</:item>
          <:item navigate={~p"/requests/\#{@request}"}>200 cases of water to KBTR</:item>
          <:item>Flight 3</:item>
        </.hm_breadcrumbs>
    """
    attr :separator, :string,
      default: "/",
      doc: "Shown between items, hidden from assistive tech."

    attr :label, :string, default: "Breadcrumb", doc: "The navigation's accessible name."
    attr :class, :any, default: nil
    attr :rest, :global

    # Unvalidated, so any link attribute (`replace`, `method`, `data-*`, ...)
    # passes through without "undefined attribute" warnings in the caller.
    slot :item, required: true, validate_attrs: false do
      attr :navigate, :string
      attr :patch, :string
      attr :href, :any
      attr :current, :boolean, doc: "Marks the current page; defaults to the last item."
      attr :class, :any
    end

    def hm_breadcrumbs(assigns) do
      last = length(assigns.item) - 1
      explicit? = Enum.any?(assigns.item, &Map.has_key?(&1, :current))

      items =
        assigns.item
        |> Enum.with_index()
        |> Enum.map(fn {item, index} ->
          current = if explicit?, do: item[:current] == true, else: index == last
          {item, current, index == last}
        end)

      assigns = assign(assigns, :items, items)

      ~H"""
      <nav class={["hm-breadcrumbs", @class]} {attrs(@rest, "aria-label": @label)}>
        <ol class="hm-breadcrumbs-list">
          <li :for={{item, current, last} <- @items} class="hm-breadcrumbs-item">
            <.breadcrumb item={item} current={current} />
            <span :if={not last} class="hm-breadcrumbs-separator" aria-hidden="true">
              {@separator}
            </span>
          </li>
        </ol>
      </nav>
      """
    end

    # Link-only attributes, dropped from the current page's `<span>`, as in React.
    @link_only_attrs [
      :navigate,
      :patch,
      :href,
      :replace | Enum.map(@link_attrs, &String.to_atom/1)
    ]

    defp breadcrumb(%{current: true} = assigns) do
      assigns =
        assign(
          assigns,
          :attrs,
          assigns_to_attributes(assigns.item, [:current, :class | @link_only_attrs])
        )

      ~H"""
      <span
        class={["hm-breadcrumbs-link hm-breadcrumbs-active", @item[:class]]}
        aria-current="page"
        {@attrs}
      >
        {render_slot(@item)}
      </span>
      """
    end

    defp breadcrumb(assigns) do
      assigns =
        assign(assigns,
          attrs: assigns_to_attributes(assigns.item, [:current, :class]),
          link: Enum.any?([:navigate, :patch, :href], &assigns.item[&1])
        )

      ~H"""
      <.link :if={@link} class={["hm-breadcrumbs-link", @item[:class]]} {@attrs}>
        {render_slot(@item)}
      </.link>
      <a :if={!@link} class={["hm-breadcrumbs-link", @item[:class]]} {@attrs}>
        {render_slot(@item)}
      </a>
      """
    end

    # ------------------------------------------------------------------
    # App shell, top bar and sidebar
    # ------------------------------------------------------------------

    @doc """
    Renders the page layout grid with header, sidebar, main and footer areas,
    as React's `AppShell` does. Put `hm_app_shell_header/1`,
    `hm_app_shell_sidebar/1`, `hm_app_shell_main/1` and
    `hm_app_shell_footer/1` inside it.

    `sidebar_collapsed` narrows the sidebar column to 60px (pair it with
    `collapsed` on the `hm_sidebar/1` inside). Below 768px the areas stack and
    the sidebar becomes a drawer from the left, opened by an
    `hm_app_shell_menu_button/1`.

    The drawer needs `harmonium.js`: it traps focus, closes on its close button, Escape, a
    backdrop click, choosing an `hm_sidebar_item/1` and when the screen grows
    past 768px, returns focus to the menu button, locks page scroll and shows
    full labels in a collapsed sidebar. Its open state survives LiveView
    re-renders; a page that LiveView navigates to starts closed. Without the
    script the desktop layout is unchanged and the sidebar stays hidden on
    phones.

        <.hm_app_shell>
          <.hm_app_shell_header>
            <.hm_top_bar as="div">
              <.hm_top_bar_section>
                <.hm_app_shell_menu_button />
                <strong>Dispatch</strong>
              </.hm_top_bar_section>
            </.hm_top_bar>
          </.hm_app_shell_header>
          <.hm_app_shell_sidebar>
            <.hm_sidebar aria-label="Main">...</.hm_sidebar>
          </.hm_app_shell_sidebar>
          <.hm_app_shell_main>{@inner_content}</.hm_app_shell_main>
        </.hm_app_shell>
    """
    attr :sidebar_collapsed, :boolean, default: false
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_app_shell(assigns) do
      ~H"""
      <hm-app-shell style="display: contents">
        <div
          class={["hm-app-shell", @class]}
          data-sidebar-collapsed={@sidebar_collapsed}
          {attrs(@rest, "phx-mounted": JS.ignore_attributes(["data-sidebar-open"]))}
        >
          {render_slot(@inner_block)}
        </div>
      </hm-app-shell>
      """
    end

    @doc """
    Renders the `hm_app_shell/1` header area, a `<header>` (the page's banner
    landmark). Inside it, render `hm_top_bar/1` with `as="div"`, so the page
    doesn't get a second, nested banner.
    """
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_app_shell_header(assigns) do
      ~H"""
      <header class={["hm-app-shell-header", @class]} {@rest}>
        {render_slot(@inner_block)}
      </header>
      """
    end

    @doc """
    Renders the `hm_app_shell/1` sidebar column, an `<aside>`, and the
    backdrop shown behind it when it opens as a drawer below 768px.

    While open as a drawer (with `harmonium.js`) the aside is a modal dialog
    (`role="dialog"`, `aria-modal="true"`, `data-open`) named by your
    `aria-label` or "Navigation", as in React. `id` (default
    `"app-shell-sidebar"`) is what `hm_app_shell_menu_button/1`'s `controls`
    points at.
    """
    attr :id, :string, default: "app-shell-sidebar"

    attr :close_label, :string,
      default: "Close menu",
      doc: "Accessible name of the drawer's close button."

    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_app_shell_sidebar(assigns) do
      ~H"""
      <div
        class="hm-app-shell-backdrop"
        phx-mounted={JS.ignore_attributes(~w(data-open data-starting-style data-ending-style))}
      >
      </div>
      <aside
        id={@id}
        class={["hm-app-shell-sidebar", @class]}
        {attrs(@rest,
          "phx-mounted":
            JS.ignore_attributes(
              ~w(data-open data-starting-style data-ending-style role aria-modal aria-label tabindex)
            )
        )}
      >
        <button type="button" class="hm-app-shell-close-button" aria-label={@close_label}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path
              d="M5 5l10 10M15 5L5 15"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
            />
          </svg>
        </button>
        {render_slot(@inner_block)}
      </aside>
      """
    end

    @doc "Renders the `hm_app_shell/1` main content area, a `<main>`."
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_app_shell_main(assigns) do
      ~H"""
      <main class={["hm-app-shell-main", @class]} {@rest}>
        {render_slot(@inner_block)}
      </main>
      """
    end

    @doc "Renders the `hm_app_shell/1` footer area, a `<footer>`."
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_app_shell_footer(assigns) do
      ~H"""
      <footer class={["hm-app-shell-footer", @class]} {@rest}>
        {render_slot(@inner_block)}
      </footer>
      """
    end

    @doc """
    Renders the button that opens the `hm_app_shell/1` sidebar drawer, shown
    only below 768px. Put it in the header, e.g. in an `hm_top_bar_section/1`.

    It renders a menu icon named "Menu" unless you give it content or an
    `aria-label`. `controls` is the sidebar's id (default
    `"app-shell-sidebar"`, as in `hm_app_shell_sidebar/1`). With
    `harmonium.js` it toggles the drawer and keeps `aria-expanded` up to date.
    """
    attr :controls, :string, default: "app-shell-sidebar", doc: "The sidebar's id."
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block

    def hm_app_shell_menu_button(assigns) do
      ~H"""
      <button
        type="button"
        class={["hm-app-shell-menu-button", @class]}
        aria-haspopup="dialog"
        aria-expanded="false"
        aria-controls={@controls}
        {attrs(@rest,
          "aria-label": @inner_block == [] && "Menu",
          "phx-mounted": ignore_trigger()
        )}
      >
        <%= if @inner_block != [] do %>
          {render_slot(@inner_block)}
        <% else %>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path
              d="M3 5h14M3 10h14M3 15h14"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
            />
          </svg>
        <% end %>
      </button>
      """
    end

    @doc """
    Renders an application header bar with `hm_top_bar_section/1`s aligned
    left, center or right, as React's `TopBar` does. `fixed` pins it to the top
    of the viewport. Items that don't fit wrap onto another row.

    It is a `<header>`. Inside `hm_app_shell_header/1`, which is already the
    page's banner, pass `as="div"` (React does this for you).
    """
    attr :fixed, :boolean, default: false
    attr :as, :string, default: "header", values: ~w(header div)
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_top_bar(assigns) do
      ~H"""
      <.dynamic_tag
        tag_name={@as}
        class={["hm-top-bar", @class]}
        data-fixed={@fixed}
        {@rest}
      >
        <div class="hm-top-bar-inner">{render_slot(@inner_block)}</div>
      </.dynamic_tag>
      """
    end

    @doc "Renders a group of items in an `hm_top_bar/1`, aligned with `align`."
    attr :align, :string, default: "left", values: ~w(left center right)
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_top_bar_section(assigns) do
      ~H"""
      <div class={["hm-top-bar-section", @class]} data-align={@align} {@rest}>
        {render_slot(@inner_block)}
      </div>
      """
    end

    @doc """
    Renders side navigation: a `<nav>` of `hm_sidebar_section/1`s and
    `hm_sidebar_item/1`s, as React's `Sidebar` does. When `collapsed`, items
    show only their icons and keep their label as their accessible name (in
    the `hm_app_shell/1` drawer it shows labels); with `harmonium.js` loaded,
    each also gets its label as a tooltip (`title`). Give it an `aria-label` when
    the page has more than one `<nav>`.
    """
    attr :collapsed, :boolean, default: false, doc: "Icon-only mode, 60px wide."
    attr :width, :string, default: "md", values: ~w(sm md lg)
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_sidebar(assigns) do
      ~H"""
      <hm-sidebar style="display: contents">
        <nav
          class={["hm-sidebar", @class]}
          data-collapsed={@collapsed}
          data-width={@width}
          {@rest}
        >
          {render_slot(@inner_block)}
        </nav>
      </hm-sidebar>
      """
    end

    @doc """
    Renders a group of `hm_sidebar_item/1`s. A `label` is shown above the
    items and names the group (`role="group"`). The label's id is
    `"\#{id}-label"`, or derived from the label when there's no `id`; give
    sections with the same label different ids.
    """
    attr :label, :string, default: nil
    attr :id, :string, default: nil
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_sidebar_section(assigns) do
      assigns = assign(assigns, :label_id, section_label_id(assigns.id, assigns.label))

      ~H"""
      <div
        id={@id}
        class={["hm-sidebar-section", @class]}
        {attrs(@rest, role: @label && "group", "aria-labelledby": @label_id)}
      >
        <div :if={@label} id={@label_id} class="hm-sidebar-section-label">{@label}</div>
        {render_slot(@inner_block)}
      </div>
      """
    end

    defp section_label_id(_id, nil), do: nil
    defp section_label_id(id, _label) when is_binary(id), do: "#{id}-label"

    defp section_label_id(nil, label) do
      slug =
        label
        |> String.downcase()
        |> String.replace(~r/[^\p{L}\p{N}]+/u, "-")
        |> String.trim("-")

      "sidebar-section-#{slug}-label"
    end

    @doc """
    Renders a sidebar navigation item: a link when given `href`, `navigate`
    or `patch` (through `Phoenix.Component.link/1`, so LiveView navigation
    works), otherwise a `<button>` for `phx-click`.

    `active` marks the current page (`aria-current="page"`). A disabled
    link loses its target and gets `aria-disabled="true"`; a disabled button
    is `disabled`. In the `hm_app_shell/1` drawer, choosing an item closes
    the drawer.

        <.hm_sidebar_item navigate={~p"/users"} active={@current == :users}>
          <:icon><.user_icon /></:icon>
          Users
        </.hm_sidebar_item>
    """
    attr :active, :boolean, default: false, doc: "Whether this item is the current page."
    attr :disabled, :boolean, default: false
    attr :href, :any, default: nil
    attr :navigate, :string, default: nil
    attr :patch, :string, default: nil
    attr :replace, :boolean, default: false, doc: "For `patch` and `navigate`."
    attr :type, :string, default: "button", doc: "The button's type, when it isn't a link."
    attr :class, :any, default: nil

    attr :rest, :global, include: @link_attrs ++ ~w(form name value autofocus)

    slot :icon, doc: "Rendered before the label, hidden from assistive tech."
    slot :inner_block, required: true

    def hm_sidebar_item(assigns) do
      ~H"""
      <.action
        href={@href}
        navigate={@navigate}
        patch={@patch}
        replace={@replace}
        type={@type}
        disabled={@disabled}
        class={["hm-sidebar-item", @class]}
        data-active={@active}
        {attrs(@rest, "aria-current": @active && "page")}
      >
        <span :if={@icon != []} class="hm-sidebar-item-icon" aria-hidden="true">
          {render_slot(@icon)}
        </span>
        <span class="hm-sidebar-item-label">{render_slot(@inner_block)}</span>
      </.action>
      """
    end

    # ------------------------------------------------------------------
    # Content
    # ------------------------------------------------------------------

    @doc "Renders an empty state placeholder."
    attr :size, :string, default: "md", values: ~w(sm md lg)
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_empty_state(assigns) do
      ~H"""
      <div class={["hm-empty-state", @class]} data-size={@size} {@rest}>
        {render_slot(@inner_block)}
      </div>
      """
    end

    @doc "Renders styled text, as a `<p>` by default."
    attr :as, :string, default: "p", values: ~w(p span div label)
    attr :size, :string, default: "md", values: ~w(xs sm md lg xl)

    attr :weight, :string,
      default: nil,
      values: [nil | ~w(light normal medium semibold bold)]

    attr :color, :string,
      default: nil,
      values: [nil | ~w(default muted primary success warning error)]

    attr :truncate, :boolean, default: false
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_text(assigns) do
      ~H"""
      <.dynamic_tag
        tag_name={@as}
        class={["hm-typography-text", @class]}
        data-size={@size}
        data-weight={@weight}
        data-color={@color}
        data-truncate={@truncate}
        {@rest}
      >
        {render_slot(@inner_block)}
      </.dynamic_tag>
      """
    end

    @heading_sizes %{1 => "4xl", 2 => "3xl", 3 => "2xl", 4 => "xl", 5 => "lg", 6 => "md"}

    @doc """
    Renders a heading, `<h2>` by default.

    `level` picks the element (`<h1>`–`<h6>`); `size` defaults to the
    level's size (4xl for h1 down to md for h6).
    """
    attr :level, :integer, default: 2, values: [1, 2, 3, 4, 5, 6]
    attr :size, :string, default: nil, values: [nil | ~w(xs sm md lg xl 2xl 3xl 4xl)]
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_heading(assigns) do
      assigns = assign(assigns, :size, assigns.size || Map.fetch!(@heading_sizes, assigns.level))

      ~H"""
      <.dynamic_tag
        tag_name={"h#{@level}"}
        class={["hm-typography-heading", @class]}
        data-size={@size}
        {@rest}
      >
        {render_slot(@inner_block)}
      </.dynamic_tag>
      """
    end

    @doc "Renders a data grid (`<table>`)."
    attr :striped, :boolean, default: false
    attr :hoverable, :boolean, default: false
    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, required: true

    def hm_data_grid(assigns) do
      ~H"""
      <table
        class={["hm-data-grid", @class]}
        data-striped={@striped}
        data-hoverable={@hoverable}
        {@rest}
      >
        {render_slot(@inner_block)}
      </table>
      """
    end

    @doc """
    Renders a table of `rows`, one column per `col` slot, as React's `Table`
    renders it. Its API follows Phoenix's generated `core_components` table,
    so LiveView streams work: only an inserted, updated or deleted row
    changes on the page.

        <.hm_table id="users" rows={@streams.users} aria-label="Users" striped>
          <:col :let={{_id, user}} label="Name">{user.name}</:col>
          <:col :let={{_id, user}} label="Email">{user.email}</:col>
          <:action :let={{id, user}}>
            <.hm_button variant="ghost" size="sm" phx-click={JS.push("delete", value: %{id: user.id})}>
              Delete
            </.hm_button>
          </:action>
          <:empty>No users yet.</:empty>
        </.hm_table>

    `id` goes on the `<tbody>`, which a stream needs (`phx-update="stream"` is
    set for you); other attributes go on the `<table>`. Rows get ids from
    `row_id`, or from the stream.

    ## Clickable rows

    `row_navigate` or `row_patch` (a function from a row to a path) make each
    row open that path: the first column's content becomes a link to it, so
    keyboard and screen reader users can follow it too, and a click anywhere
    else in the row (outside the `action` column) follows it as well.

        <.hm_table id="users" rows={@streams.users} row_navigate={fn {_id, user} -> ~p"/users/\#{user}" end}>

    `row_click`, as in `core_components`, takes a function from a row to a
    `phx-click` event or `JS` command; the first column's content becomes a
    button that runs it. Keep other links and buttons out of the first
    column (put them in `action`), so controls aren't nested.

    ## Responsive

    `responsive` (the default) wraps the table in a container that scrolls
    sideways on narrow screens instead of widening the page. While it
    overflows, the container is a keyboard focusable stop, so it can be
    scrolled without a mouse, and, when the table has an `aria-label` or
    `aria-labelledby`, a region with that name. The server renders it
    focusable; `harmonium.js` (`<hm-scroll-region>`) removes the Tab stop
    while everything fits, as React does.

    The `empty` slot shows in a full-width row while there are no rows,
    including once a stream's last row is deleted.
    """
    attr :id, :string, required: true, doc: "The `<tbody>`'s id."
    attr :rows, :list, required: true, doc: "A list or a LiveView stream."
    attr :row_id, :any, default: nil, doc: "A function from a row to its `<tr>` id."

    attr :row_click, :any,
      default: nil,
      doc: "A function from a row to a `phx-click` event or `JS` command."

    attr :row_navigate, :any,
      default: nil,
      doc: "A function from a row to the path it opens, with `navigate`."

    attr :row_patch, :any, default: nil, doc: "As `row_navigate`, with `patch`."

    attr :row_item, :any,
      default: &Function.identity/1,
      doc: "A function applied to each row before it is passed to the slots."

    attr :striped, :boolean, default: false
    attr :hoverable, :boolean, default: false
    attr :responsive, :boolean, default: true, doc: "Scrolls sideways inside its container."
    attr :actions_label, :string, default: "Actions", doc: "The actions column's hidden header."
    attr :class, :any, default: nil
    attr :rest, :global

    slot :col, required: true do
      attr :label, :string
      attr :class, :any
    end

    slot :action, doc: "Rendered in a last column, for each row."
    slot :empty, doc: "Shown while there are no rows."

    def hm_table(assigns) do
      stream? = match?(%Phoenix.LiveView.LiveStream{}, assigns.rows)

      assigns =
        assign(assigns,
          stream?: stream?,
          row_id: assigns.row_id || (stream? && fn {id, _item} -> id end),
          row_action: table_row_action!(assigns),
          columns: length(assigns.col) + if(assigns.action != [], do: 1, else: 0)
        )

      ~H"""
      <.table_scroll responsive={@responsive} rest={@rest}>
        <table
          class={["hm-table", @class]}
          data-striped={@striped}
          data-hoverable={@hoverable}
          {@rest}
        >
          <thead class="hm-table-head">
            <tr class="hm-table-row">
              <th :for={col <- @col} scope="col" class="hm-table-header-cell">{col[:label]}</th>
              <th :if={@action != []} scope="col" class="hm-table-header-cell">
                <span class="hm-table-visually-hidden">{@actions_label}</span>
              </th>
            </tr>
          </thead>
          <tbody id={@id} class="hm-table-body" phx-update={@stream? && "stream"}>
            <tr
              :for={row <- @rows}
              id={@row_id && @row_id.(row)}
              class="hm-table-row"
              data-clickable={@row_action != nil}
            >
              <td
                :for={{col, index} <- Enum.with_index(@col)}
                class={["hm-table-cell", col[:class]]}
                phx-click={cell_click(@row_action, row, index)}
              >
                <.row_control
                  :if={index == 0 and @row_action != nil}
                  action={row_action(@row_action, row)}
                >
                  {render_slot(col, @row_item.(row))}
                </.row_control>
                <%= if index != 0 or @row_action == nil do %>
                  {render_slot(col, @row_item.(row))}
                <% end %>
              </td>
              <td :if={@action != []} class="hm-table-cell">
                <div class="hm-group" data-gap="sm">
                  <%= for action <- @action do %>
                    {render_slot(action, @row_item.(row))}
                  <% end %>
                </div>
              </td>
            </tr>
          </tbody>
          <tbody :if={@empty != [] and (@stream? or @rows == [])} class="hm-table-empty">
            <tr>
              <td class="hm-table-cell" colspan={@columns}>{render_slot(@empty)}</td>
            </tr>
          </tbody>
        </table>
      </.table_scroll>
      """
    end

    defp table_row_action!(assigns) do
      case for key <- [:row_click, :row_navigate, :row_patch], fun = assigns[key], do: {key, fun} do
        [] ->
          nil

        [{key, fun}] when is_function(fun, 1) ->
          {key, fun}

        [{key, _}] ->
          raise ArgumentError, "hm_table's #{key} must be a function of one argument, the row"

        _ ->
          raise ArgumentError, "hm_table takes only one of row_click, row_navigate or row_patch"
      end
    end

    defp row_action({:row_click, fun}, row), do: {:click, fun.(row)}
    defp row_action({:row_navigate, fun}, row), do: {:navigate, fun.(row)}
    defp row_action({:row_patch, fun}, row), do: {:patch, fun.(row)}

    # The mouse can click anywhere in the row. The first cell holds the link
    # or button (which runs it on its own), so a link isn't followed twice.
    defp cell_click(nil, _row, _index), do: nil
    defp cell_click({:row_click, fun}, row, _index), do: fun.(row)
    defp cell_click(_link, _row, 0), do: nil
    defp cell_click({:row_navigate, fun}, row, _index), do: JS.navigate(fun.(row))
    defp cell_click({:row_patch, fun}, row, _index), do: JS.patch(fun.(row))

    attr :action, :any, required: true
    slot :inner_block, required: true

    defp row_control(%{action: {:click, click}} = assigns) do
      assigns = assign(assigns, :click, click)

      ~H"""
      <button type="button" class="hm-table-row-link" phx-click={@click}>
        {render_slot(@inner_block)}
      </button>
      """
    end

    defp row_control(%{action: {kind, path}} = assigns) do
      assigns = assign(assigns, :target, %{kind => path})

      ~H"""
      <.link class="hm-table-row-link" {@target}>{render_slot(@inner_block)}</.link>
      """
    end

    # React's responsive wrapper. React makes it focusable only while it
    # overflows, measured in the browser. The server renders it focusable,
    # so keyboard users can scroll it without JavaScript; <hm-scroll-region>
    # in harmonium.js removes the stop while the table fits, and LiveView
    # leaves those attributes to it.
    defp table_scroll(%{responsive: true} = assigns) do
      assigns =
        assign(assigns,
          label: assigns.rest[:"aria-label"],
          labelledby: assigns.rest[:"aria-labelledby"]
        )

      ~H"""
      <hm-scroll-region style="display: contents">
        <div
          class="hm-table-responsive"
          tabindex="0"
          role={(@label || @labelledby) && "region"}
          aria-label={!@labelledby && @label}
          aria-labelledby={@labelledby}
          phx-mounted={JS.ignore_attributes(["tabindex", "role", "aria-label", "aria-labelledby"])}
        >
          {render_slot(@inner_block)}
        </div>
      </hm-scroll-region>
      """
    end

    defp table_scroll(assigns) do
      ~H"{render_slot(@inner_block)}"
    end

    @doc """
    Renders a file upload drop zone, as React's `FileUpload` renders it.

    Pass a LiveView upload (from `allow_upload/3`) as `upload`: the zone
    renders its `live_file_input/1` (which takes `accept`, `multiple` through
    `max_entries`, and the size limit from the upload) and is its
    `phx-drop-target`, so dropped files are uploaded too. Without `upload`,
    put your own `<input type="file">` in the inner block, for a
    controller-rendered `multipart` form.

    The inner block replaces the default "Drop files here or click to
    browse" text, which names the zone unless you name it: point
    `aria-labelledby` at the field label and `aria-describedby` at help text
    such as the accepted types. Set the label's `for` to the upload's `ref`
    too, so it labels the input when that shows (without the script) and a
    click on it opens the file picker.

    With `harmonium.js` (`<hm-file-upload>`), the zone becomes a button that
    opens the file picker on click, Enter or Space, the input is hidden, a
    drag over the zone sets `data-drag-active`, and the chosen or dropped
    files are announced (`selected_text`). Without the script, the native file
    input shows inside the zone and works as usual.

        <.hm_field>
          <.hm_field_label id="avatar-label" for={@uploads.avatar.ref}>Avatar</.hm_field_label>
          <.hm_file_upload
            upload={@uploads.avatar}
            aria-labelledby="avatar-label"
            aria-describedby="avatar-help"
          />
          <.hm_field_description id="avatar-help">PNG or JPG, up to 2 MB.</.hm_field_description>
        </.hm_field>
    """
    attr :upload, Phoenix.LiveView.UploadConfig,
      default: nil,
      doc: "A LiveView upload, `@uploads.name`."

    attr :disabled, :boolean, default: false

    attr :selected_text, :string,
      default: "%{files} selected",
      doc: "Announced when files are chosen or dropped; `%{files}` is their names."

    attr :class, :any, default: nil
    attr :rest, :global
    slot :inner_block, doc: "Replaces the default placeholder."

    def hm_file_upload(assigns) do
      assigns =
        assign(assigns,
          status_id:
            (assigns.upload && "#{assigns.upload.ref}-status") ||
              (assigns.rest[:id] && "#{assigns.rest[:id]}-status"),
          sr_only: @sr_only
        )

      ~H"""
      <hm-file-upload style="display: contents" data-selected-text={@selected_text}>
        <div
          class={["hm-file-upload", @class]}
          data-disabled={@disabled}
          phx-drop-target={@upload && !@disabled && @upload.ref}
          {attrs(@rest,
            "aria-disabled": @disabled && "true",
            "phx-mounted": JS.ignore_attributes(["role", "tabindex", "data-drag-active"])
          )}
        >
          <.live_file_input
            :if={@upload}
            upload={@upload}
            disabled={@disabled}
            phx-mounted={JS.ignore_attributes(["hidden", "tabindex", "aria-hidden"])}
          />
          <%= if @inner_block != [] do %>
            {render_slot(@inner_block)}
          <% else %>
            <div class="hm-file-upload-placeholder">
              <span class="hm-file-upload-icon" aria-hidden="true">↑</span>
              <span>Drop files here or click to browse</span>
            </div>
          <% end %>
        </div>
        <span
          id={@status_id}
          role="status"
          phx-update={@status_id && "ignore"}
          style={@sr_only}
        ></span>
      </hm-file-upload>
      """
    end
  end
end
