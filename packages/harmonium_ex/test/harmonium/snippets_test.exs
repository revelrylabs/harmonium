defmodule Harmonium.SnippetsTest do
  # The HEEx examples in snippets/ are shown on the Storybook docs pages, next
  # to the React example (snippets/Button.heex on the Button page), and in
  # llms-full.txt. Compile and render each one, so a broken example fails here.
  #
  # Each one's HTML is also kept in snippets/rendered/<Name>.html, which
  # packages/docs/test/parity.test.tsx compares with the React story the
  # snippet mirrors. Rewrite them after changing a snippet or a component:
  #
  #     HARMONIUM_UPDATE_SNIPPETS=1 mix test test/harmonium/snippets_test.exs
  use ExUnit.Case, async: true

  import Phoenix.Component, only: [to_form: 2]
  import Phoenix.LiveViewTest

  @snippets Path.wildcard(Path.expand("../../snippets/*.heex", __DIR__))
  @stylesheet File.read!(Path.expand("../../priv/static/harmonium.css", __DIR__))
  @rendered Path.expand("../../snippets/rendered", __DIR__)

  # The assigns a snippet reads, as a LiveView would have them.
  defp assigns("Combobox"), do: %{frameworks: [{"Phoenix", "phoenix"}, {"Rails", "rails"}]}
  defp assigns("DataGrid"), do: %{users: users()}
  # Closed, as the React stories start.
  defp assigns("Dialog"), do: %{show_dialog: false}
  defp assigns("Drawer"), do: %{show_drawer: false}
  defp assigns("Field"), do: %{form: to_form(%{"email" => ""}, as: :user)}
  defp assigns("MultiSelect"), do: %{skills: ["Elixir", "React"]}
  defp assigns("Pagination"), do: %{page: 1}
  defp assigns("Table"), do: %{users: users()}
  defp assigns("Tabs"), do: %{tab: "account"}
  defp assigns("Toast"), do: %{flash: %{"info" => "Changes saved"}}

  defp assigns("FileUpload") do
    socket =
      Phoenix.LiveView.allow_upload(%Phoenix.LiveView.Socket{}, :attachments,
        accept: ~w(image/* .pdf)
      )

    %{uploads: socket.assigns.uploads}
  end

  defp assigns(_name), do: %{}

  # Upload refs are random; give the rendered file a fixed one.
  defp normalize(html, %{uploads: uploads}) do
    Enum.reduce(uploads, html, fn
      {_name, %Phoenix.LiveView.UploadConfig{ref: ref, name: name}}, html ->
        String.replace(html, ref, "upload-#{name}")

      _other, html ->
        html
    end)
  end

  defp normalize(html, _assigns), do: html

  # Attributes in a fixed order: LiveView renders global attributes from a
  # map, whose order can change between runs.
  defp canonical(html) do
    html
    |> LazyHTML.from_fragment()
    |> LazyHTML.to_tree()
    |> sort_attributes()
    |> LazyHTML.Tree.to_html()
  end

  defp sort_attributes(nodes) when is_list(nodes), do: Enum.map(nodes, &sort_attributes/1)

  defp sort_attributes({tag, attrs, children}),
    do: {tag, Enum.sort(attrs), sort_attributes(children)}

  defp sort_attributes(other), do: other

  defp users do
    [
      %{id: 1, name: "Alice Johnson", email: "alice@example.com", role: "Admin"},
      %{id: 2, name: "Bob Smith", email: "bob@example.com", role: "Editor"}
    ]
  end

  test "every rendered snippet has its snippet" do
    for path <- Path.wildcard(Path.join(@rendered, "*.html")) do
      assert File.exists?(
               Path.join(Path.dirname(@rendered), Path.basename(path, ".html") <> ".heex")
             ),
             "#{path} has no snippet; delete it"
    end
  end

  test "there is a snippet for every component" do
    used =
      for path <- @snippets,
          [name] <- Regex.scan(~r/<\.(hm_\w+)/, File.read!(path), capture: :all_but_first),
          into: MapSet.new(),
          do: String.to_atom(name)

    public =
      for {name, %{kind: :def}} <- Harmonium.Components.__components__(),
          into: MapSet.new(),
          do: name

    assert MapSet.difference(public, used) == MapSet.new(),
           "Use these components in a snippet in snippets/, for the docs"
  end

  for path <- @snippets do
    name = Path.basename(path, ".heex")

    test "#{name} snippet compiles without warnings and renders" do
      path = unquote(path)
      name = unquote(name)
      module = Module.concat(__MODULE__, name)

      code = """
      defmodule #{inspect(module)} do
        use Phoenix.Component
        use Harmonium.Components
        alias Phoenix.LiveView.JS, warn: false

        def render(assigns) do
          ~H\"\"\"
      #{File.read!(path)}\"\"\"
        end
      end
      """

      {_result, diagnostics} =
        Code.with_diagnostics(fn -> Code.compile_string(code, path) end)

      assert diagnostics == [], "#{name}: #{Enum.map_join(diagnostics, "\n", & &1.message)}"

      assigns = assigns(name)

      html =
        assigns |> module.render() |> rendered_to_string() |> normalize(assigns) |> canonical()

      rendered = Path.join(@rendered, name <> ".html")

      cond do
        System.get_env("HARMONIUM_UPDATE_SNIPPETS") ->
          File.mkdir_p!(@rendered)
          File.write!(rendered, html <> "\n")

        # CI's oldest supported LiveView (see mix.exs) renders its own
        # attributes differently.
        System.get_env("LIVE_VIEW") ->
          :ok

        true ->
          assert File.read(rendered) == {:ok, html <> "\n"},
                 "snippets/rendered/#{name}.html is out of date. Run: HARMONIUM_UPDATE_SNIPPETS=1 mix test test/harmonium/snippets_test.exs"
      end

      classes =
        for [value] <- Regex.scan(~r/ class="([^"]*)"/, html, capture: :all_but_first),
            class <- String.split(value),
            uniq: true,
            do: class

      assert Enum.any?(classes, &String.starts_with?(&1, "hm-"))

      for class <- classes do
        assert @stylesheet =~ ~r/\.#{class}(?![\w-])/,
               "#{name} renders class #{class}, which harmonium.css doesn't style"
      end
    end
  end
end
