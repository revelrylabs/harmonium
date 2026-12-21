defmodule Mix.Tasks.Harmonium.InstallTest do
  # Mix.shell is global, so these run one at a time.
  use ExUnit.Case, async: false

  alias Mix.Tasks.Harmonium.Install

  # Files as `mix phx.new my_app --database sqlite3` (Phoenix 1.8.19)
  # generates them; secrets replaced.
  @fixture Path.expand("../../fixtures/phoenix_app", __DIR__)

  @core "lib/my_app_web/components/core_components.ex"
  @layouts "lib/my_app_web/components/layouts.ex"
  @home "lib/my_app_web/controllers/page_html/home.html.heex"
  @root_layout "lib/my_app_web/components/layouts/root.html.heex"

  # root.html.heex as Phoenix 1.8.0 to 1.8.7 generate it (their theme script
  # is the same in all eight).
  @root_1_8_0 Path.expand("../../fixtures/phoenix_1.8.0/root.html.heex", __DIR__)

  setup context do
    root = Path.join(System.tmp_dir!(), "harmonium_install_#{System.unique_integer([:positive])}")
    File.cp_r!(@fixture, root)
    on_exit(fn -> File.rm_rf!(root) end)

    Mix.shell(Mix.Shell.Process)
    on_exit(fn -> Mix.shell(Mix.Shell.IO) end)

    ctx = %{
      root: root,
      top: "",
      app: "my_app",
      base: "MyApp",
      web: "MyAppWeb",
      web_path: "lib/my_app_web",
      gettext: Map.get(context, :gettext, true),
      live: Map.get(context, :live, true),
      harmonium: Path.join(root, "deps/harmonium")
    }

    %{ctx: ctx, root: root}
  end

  defp read(root, path), do: File.read!(Path.join(root, path))

  defp snapshot(root) do
    for path <- Path.wildcard(Path.join(root, "**/*"), match_dot: true),
        File.regular?(path),
        into: %{},
        do: {Path.relative_to(path, root), File.read!(path)}
  end

  defp output do
    receive_all([]) |> Enum.reverse() |> Enum.join("\n")
  end

  defp receive_all(acc) do
    receive do
      {:mix_shell, _, [message]} -> receive_all([message | acc])
      {:mix_shell, _, message} when is_binary(message) -> receive_all([message | acc])
    after
      0 -> acc
    end
  end

  test "switches a new Phoenix app from Tailwind to Harmonium", %{ctx: ctx, root: root} do
    results = Install.install(ctx, [])

    assert {:changed, @core} in results
    assert {:removed, "assets/vendor/heroicons.js"} in results
    refute Enum.any?(results, &match?({:kept, _}, &1))
    refute Enum.any?(results, &match?({:manual, _, _}, &1))

    core = read(root, @core)
    assert core =~ "defmodule MyAppWeb.CoreComponents"
    assert core =~ "import Harmonium.Components, except: [translate_error: 1]"
    assert core =~ "use Gettext, backend: MyAppWeb.Gettext"

    # The functions and attributes Phoenix's generators call are all there.
    for fun <-
          ~w(flash button input header table list icon show hide translate_error translate_errors) do
      assert core =~ ~r/def #{fun}\(/
    end

    # No daisyUI markup is left (the docs name its classes that phx.gen.auth uses).
    refute core =~ ~r/class="[^"]*\b(btn|table-zebra|fieldset|input|select|textarea|checkbox)\b/
    assert {:ok, _} = Code.string_to_quoted(core)

    layouts = read(root, @layouts)
    assert layouts =~ "def app(assigns)"
    assert layouts =~ "def flash_group(assigns)"
    assert layouts =~ "def theme_toggle(assigns)"
    assert layouts =~ ~s|gettext("We can't find the internet")|

    # The page controller test generated with the app still finds its text.
    assert read(root, @home) =~ "Peace of mind from prototype to production"

    css = read(root, "assets/css/app.css")
    assert css =~ ~s|@import "../../deps/harmonium/priv/static/harmonium.css";|
    assert css =~ ~s|@import "phoenix-colocated/my_app/colocated.css";|
    assert css =~ ~s|[data-theme="dark"]|
    refute css =~ ~r/tailwind|daisyui/i

    refute File.exists?(Path.join(root, "assets/vendor/heroicons.js"))

    # Phoenix 1.8.19's theme script already follows the system setting.
    assert {:unchanged, @root_layout} in results

    assert read(root, "assets/js/app.js") =~
             ~s|import "../../deps/harmonium/priv/static/harmonium.js"|

    assert read(root, "lib/my_app_web.ex") =~
             ~r/import MyAppWeb.CoreComponents\n.*\n\s+import Harmonium.Components, except: \[translate_error: 1\]/

    mix = read(root, "mix.exs")
    refute mix =~ "{:tailwind"
    refute mix =~ "{:daisyui"
    refute mix =~ ~r/"tailwind[ .]/
    assert mix =~ ~s|"assets.setup": ["esbuild.install --if-missing"]|
    assert mix =~ ~s|"assets.build": ["compile", "esbuild my_app"]|
    assert mix =~ "{:heroicons,"
    assert {:ok, _} = Code.string_to_quoted(mix)

    config = read(root, "config/config.exs")
    refute config =~ "config :tailwind"
    assert config =~ "~w(js/app.js css/app.css --bundle"
    assert config =~ "--outdir=../priv/static/assets "

    assert config =~
             "config :harmonium, :error_translator, {MyAppWeb.CoreComponents, :translate_error}"

    assert {:ok, _} = Code.string_to_quoted(config)

    dev = read(root, "config/dev.exs")
    refute dev =~ "Tailwind"

    assert dev =~
             ~s|esbuild: {Esbuild, :install_and_run, [:my_app, ~w(--sourcemap=inline --watch)]}\n  ]|

    assert {:ok, _} = Code.string_to_quoted(dev)

    agents = read(root, "AGENTS.md")
    assert agents =~ "styled with **Harmonium**"
    refute agents =~ "@import \"tailwindcss\""
  end

  test "running it again changes nothing", %{ctx: ctx, root: root} do
    Install.install(ctx, [])
    output()
    before = snapshot(root)

    results = Install.install(ctx, [])

    assert Enum.all?(results, &match?({tag, _} when tag in [:unchanged, :missing], &1))
    assert snapshot(root) == before
    assert output() =~ "Harmonium is already installed. Nothing to change."
  end

  test "a dry run lists the changes and changes nothing", %{ctx: ctx, root: root} do
    File.write!(Path.join(root, @core), read(root, @core) <> "# mine\n")
    before = snapshot(root)

    Install.install(ctx, dry_run: true)

    assert snapshot(root) == before
    out = output()
    assert out =~ "would replace #{@layouts}"
    assert out =~ "would remove assets/vendor/heroicons.js"
    assert out =~ "would update mix.exs"
    assert out =~ "would ask: #{@core} has changes of yours"
    assert out =~ "Dry run: nothing was changed."
    refute_received {:mix_shell, :yes?, _}
  end

  test "a dry run with --yes lists changed files as replaced", %{ctx: ctx, root: root} do
    File.write!(Path.join(root, @core), read(root, @core) <> "# mine\n")
    Install.install(ctx, dry_run: true, yes: true)

    out = output()
    assert out =~ "would replace #{@core}"
    refute out =~ "would ask"
  end

  test "asks before replacing a file the developer changed, and keeps it on no",
       %{ctx: ctx, root: root} do
    custom = read(root, @core) <> "\n# Our own button tweaks\n"
    File.write!(Path.join(root, @core), custom)
    send(self(), {:mix_shell_input, :yes?, false})

    results = Install.install(ctx, [])

    assert_received {:mix_shell, :yes?, [question]}
    assert question =~ "#{@core} has changes of yours"
    assert question =~ "Replace it with Harmonium's version?"
    assert {:kept, @core} in results
    assert read(root, @core) == custom
    assert output() =~ "Kept your version of:"

    # The rest of the install still happens.
    assert read(root, @layouts) =~ "hm_toast_container"
  end

  test "leaves Harmonium's files alone once the developer has edited them",
       %{ctx: ctx, root: root} do
    Install.install(ctx, [])
    output()

    for path <- [@core, @layouts, @home, "assets/css/app.css"],
        do: File.write!(Path.join(root, path), read(root, path) <> "\n")

    before = snapshot(root)
    Install.install(ctx, yes: true)

    assert snapshot(root) == before
    assert output() =~ "Harmonium is already installed. Nothing to change."
  end

  test "replaces a changed file when the developer says yes", %{ctx: ctx, root: root} do
    File.write!(Path.join(root, @core), read(root, @core) <> "\n# mine\n")
    send(self(), {:mix_shell_input, :yes?, true})

    assert {:changed, @core} in Install.install(ctx, [])
    assert_received {:mix_shell, :yes?, _}
    assert read(root, @core) =~ "Harmonium.Components"
  end

  test "--yes replaces changed files without asking", %{ctx: ctx, root: root} do
    File.write!(Path.join(root, @core), read(root, @core) <> "\n# mine\n")
    File.write!(Path.join(root, "assets/vendor/heroicons.js"), "// mine\n")

    results = Install.install(ctx, yes: true)

    refute_received {:mix_shell, :yes?, _}
    assert {:changed, @core} in results
    assert {:removed, "assets/vendor/heroicons.js"} in results
  end

  test "asks before removing a vendored file the developer changed", %{ctx: ctx, root: root} do
    File.write!(Path.join(root, "assets/vendor/heroicons.js"), "// mine\n")
    send(self(), {:mix_shell_input, :yes?, false})

    assert {:kept, "assets/vendor/heroicons.js"} in Install.install(ctx, [])
    assert_received {:mix_shell, :yes?, [question]}
    assert question =~ "Remove it?"
    assert read(root, "assets/vendor/heroicons.js") == "// mine\n"
  end

  test "lists what it can't find for the developer to change by hand",
       %{ctx: ctx, root: root} do
    config =
      read(root, "config/config.exs")
      |> String.replace(
        "# Configure tailwind",
        "config :tailwind, :path, \"/usr/bin/tailwind\"\n\n# Configure tailwind"
      )
      |> String.replace("--outdir=../priv/static/assets/js ", "--outdir=../priv/static/js ")

    File.write!(Path.join(root, "config/config.exs"), config)

    results = Install.install(ctx, [])

    assert {:manual, "config/config.exs", todos} = List.keyfind(results, "config/config.exs", 1)
    assert Enum.any?(todos, &(&1 =~ "config :tailwind"))
    assert Enum.any?(todos, &(&1 =~ "bundle css/app.css"))

    # The edit it could make (the error translator) is still made.
    edited = read(root, "config/config.exs")
    assert edited =~ "config :tailwind"
    assert edited =~ "config :harmonium, :error_translator"
    assert output() =~ "Some changes need doing by hand"
  end

  test "removes only Tailwind's block from the config", %{ctx: ctx, root: root} do
    path = Path.join(root, "config/config.exs")
    config = File.read!(path)

    # Written another way, followed by a block that ends as Phoenix's does.
    [_, tail] = String.split(config, "# Configure Elixir's Logger")
    [head, _] = String.split(config, "# Configure tailwind")

    File.write!(path, """
    #{head}config :tailwind, version: "4.3.3", my_app: [args: ~w(--input=assets/css/app.css)]

    config :other,
      mine: [
        kept: true
      ]

    # Configure Elixir's Logger#{tail}\
    """)

    Install.install(ctx, [])

    edited = File.read!(path)
    refute edited =~ "tailwind"
    assert edited =~ "config :other,\n  mine: [\n    kept: true\n  ]"
    assert edited =~ "# Configure Elixir's Logger"
  end

  test "changes only the app's own esbuild profile", %{ctx: ctx, root: root} do
    path = Path.join(root, "config/config.exs")

    admin =
      "admin: [args: ~w(js/app.js --bundle --outdir=../priv/static/assets/js --minify)],"

    File.write!(
      path,
      String.replace(
        File.read!(path),
        ~s(config :esbuild,\n  version: "0.25.4",),
        ~s(config :esbuild,\n  version: "0.25.4",\n  #{admin})
      )
    )

    Install.install(ctx, [])

    edited = File.read!(path)
    assert edited =~ admin
    assert edited =~ "~w(js/app.js css/app.css --bundle"
  end

  test "updates the Tailwind examples in the rest of AGENTS.md", %{ctx: ctx, root: root} do
    Install.install(ctx, [])
    agents = read(root, "AGENTS.md")

    refute agents =~ "Tailwind classes:"
    refute agents =~ "hidden only:block"
    refute agents =~ "no default classes are inherited"
    refute agents =~ "w-5 h-5"
  end

  test "sets up an app generated with --no-tailwind", %{ctx: ctx, root: root} do
    File.rm_rf!(Path.join(root, "assets/css"))
    File.rm!(Path.join(root, "assets/vendor/heroicons.js"))
    layout = Path.join(root, "lib/my_app_web/components/layouts/root.html.heex")
    File.mkdir_p!(Path.dirname(layout))

    File.write!(layout, """
    <html>
      <head>
        <link phx-track-static rel="stylesheet" href={~p"/assets/css/app.css"} />
        <link phx-track-static rel="stylesheet" href={~p"/assets/default.css"} />
      </head>
    </html>
    """)

    File.mkdir_p!(Path.join(root, "priv/static/assets/css"))

    File.write!(Path.join(root, "priv/static/assets/css/app.css"), """
    /* This file is for your main application CSS */
    .mine { color: red }
    """)

    mix = read(root, "mix.exs")
    without = Regex.replace(~r/^ *\{:(tailwind|daisyui|heroicons),[^{}]*\},?\n/m, mix, "")
    File.write!(Path.join(root, "mix.exs"), without)

    Install.install(ctx, [])

    css = read(root, "assets/css/app.css")
    assert css =~ "deps/harmonium/priv/static/harmonium.css"
    assert css =~ ".mine { color: red }"
    assert length(String.split(css, "main application CSS")) == 2

    root_layout = File.read!(layout)
    assert root_layout =~ "/assets/css/app.css"
    refute root_layout =~ "default.css"
    assert root_layout =~ "data-theme-source"

    assert read(root, "mix.exs") =~ "{:heroicons,"
    assert output() =~ "Run mix deps.get"

    before = snapshot(root)
    Install.install(ctx, [])
    assert snapshot(root) == before
  end

  @tag live: false
  test "without LiveView, uses no LiveView commands in the layout", %{ctx: ctx, root: root} do
    Install.install(ctx, yes: true)

    layouts = read(root, @layouts)
    refute layouts =~ ~r{phx-(click|connected|disconnected)}
    refute layouts =~ "client-error"
    # The app.js Phoenix generates closes these.
    assert read(root, @core) =~ ~r/<div[^>]*role="alert"\s+data-flash/s
  end

  test "finds the web app of an umbrella", %{root: root} do
    app = Path.join(root, "apps/shop_web")
    File.mkdir_p!(Path.join(app, "lib/shop_web"))
    project = [app: :shop_web, config_path: "../../config/config.exs"]

    assert %{
             top: "../..",
             app: "shop_web",
             base: "Shop",
             web: "ShopWeb",
             web_path: "lib/shop_web"
           } = Install.context(app, project)

    assert %{top: "", web: "MyAppWeb", web_path: "lib/my_app_web", live: true} =
             Install.context(root, app: :my_app, config_path: "config/config.exs")
  end

  test "says what to do in an app it can't switch", %{ctx: ctx, root: root} do
    assert Install.check!(ctx) == :ok

    File.rm!(Path.join(root, "assets/js/app.js"))
    assert_raise Mix.Error, ~r/no esbuild/, fn -> Install.check!(ctx) end

    File.rm_rf!(Path.join(root, "lib/my_app_web/components"))
    assert_raise Mix.Error, ~r/--no-html/, fn -> Install.check!(ctx) end
  end

  describe "the theme script in root.html.heex (Phoenix 1.8.0 to 1.8.7)" do
    setup %{root: root} do
      File.cp!(@root_1_8_0, Path.join(root, @root_layout))
      :ok
    end

    test "makes System follow the operating system", %{ctx: ctx, root: root} do
      original = File.read!(@root_1_8_0)
      assert original =~ ~s|document.documentElement.removeAttribute("data-theme");|

      results = Install.install(ctx, [])

      assert {:changed, @root_layout} in results
      assert output() =~ "updating #{@root_layout}"
      layout = read(root, @root_layout)
      refute layout =~ ~s|removeAttribute("data-theme")|

      assert layout =~
               ~s|document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");|

      assert layout =~ ~s|setAttribute("data-theme-source", "system")|
      assert layout =~ ~s|setAttribute("data-theme-source", "user")|
      assert layout =~ ~s|addEventListener("change"|

      # Only setTheme changed, at the script's indentation; the rest is as generated.
      [head, tail] = String.split(original, ~r/^ *const setTheme.*?^ *\};\n/ms)
      assert String.starts_with?(layout, head)
      assert String.ends_with?(layout, tail)

      assert layout =~
               "\n        const setTheme = (theme) => {\n          if (theme === \"system\") {\n"

      assert layout =~ ~s|window.addEventListener("phx:set-theme"|

      # Running it again changes nothing.
      output()
      assert {:unchanged, @root_layout} in Install.install(ctx, [])
      assert read(root, @root_layout) == layout
    end

    test "a dry run only lists it", %{ctx: ctx, root: root} do
      Install.install(ctx, dry_run: true)

      assert output() =~ "would update #{@root_layout}"
      assert read(root, @root_layout) == File.read!(@root_1_8_0)
    end

    test "lists a theme script it doesn't recognize for changing by hand",
         %{ctx: ctx, root: root} do
      custom =
        File.read!(@root_1_8_0)
        |> String.replace(~s|localStorage.removeItem("phx:theme");|, ~s|localStorage.clear();|)

      File.write!(Path.join(root, @root_layout), custom)

      results = Install.install(ctx, [])

      assert {:manual, @root_layout, [todo]} = List.keyfind(results, @root_layout, 1)
      assert todo =~ "prefers-color-scheme"
      assert read(root, @root_layout) == custom
    end
  end

  test "the README documents the theme script the installer writes" do
    readme = File.read!(Path.expand("../../../README.md", __DIR__))
    assert readme =~ "```js\n" <> Install.set_theme_script() <> "```"
  end

  @tag gettext: false
  test "without Gettext, the templates don't call it", %{ctx: ctx, root: root} do
    # Phoenix's --no-gettext core components differ, so this one asks.
    Install.install(ctx, yes: true)

    refute read(root, @core) =~ "Gettext, backend"
    refute read(root, @layouts) =~ "gettext("
    refute read(root, "config/config.exs") =~ "config :harmonium"
  end

  require Phoenix.LiveViewTest

  # Compiles the installed core components with a stand-in heroicons
  # dependency.
  defp compile_core(root) do
    heroicons = Path.join(root, "deps/heroicons")
    icons = Path.join(heroicons, "optimized/24/outline")
    File.mkdir_p!(icons)

    for name <- ~w(arrow-left plus) do
      File.write!(
        Path.join(icons, "#{name}.svg"),
        ~s(<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path d="M0 0"/></svg>)
      )
    end

    core = read(root, @core)
    deps_path = "Mix.Project.deps_paths()[:heroicons]"
    assert core =~ deps_path

    [{module, _}] = Code.compile_string(String.replace(core, deps_path, inspect(heroicons)))

    on_exit(fn ->
      :code.purge(module)
      :code.delete(module)
    end)

    module
  end

  defp render(module, component, assigns) do
    Phoenix.LiveViewTest.render_component(Function.capture(module, component, 1), assigns)
  end

  @tag gettext: false
  test "names icons that stand alone and hides the rest", %{ctx: ctx, root: root} do
    Install.install(ctx, yes: true)
    core = compile_core(root)

    # The back button on generated show pages is only an arrow.
    back = render(core, :icon, name: "hero-arrow-left")
    assert back =~ ~s(role="img")
    assert back =~ ~s(aria-label="Back")
    refute back =~ "aria-hidden"

    labelled = render(core, :icon, name: "hero-plus", label: "New post")
    assert labelled =~ ~s(role="img" aria-label="New post")

    # Next to text, as in "+ New Post", an icon is decorative.
    decorative = render(core, :icon, name: "hero-plus")
    assert decorative =~ ~s(aria-hidden="true")
    refute decorative =~ "role="
    refute decorative =~ "aria-label"

    hidden = render(core, :icon, name: "hero-arrow-left", label: "")
    assert hidden =~ ~s(aria-hidden="true")
    refute hidden =~ "aria-label"
  end

  @tag gettext: false
  test "gives phx.gen.auth's button classes Harmonium's variants", %{ctx: ctx, root: root} do
    Install.install(ctx, yes: true)
    core = compile_core(root)
    slot = [%{__slot__: :inner_block, inner_block: fn _, _ -> "Log in" end}]

    primary = render(core, :button, class: "btn btn-primary w-full", inner_block: slot)
    assert primary =~ ~s(data-variant="primary")
    assert primary =~ "data-expanded"

    soft =
      render(core, :button,
        class: "btn btn-primary btn-soft w-full mt-2",
        inner_block: slot
      )

    assert soft =~ ~s(data-variant="outline")

    plain = render(core, :button, inner_block: slot)
    assert plain =~ ~s(data-variant="outline")
    refute plain =~ "data-expanded"
  end

  @tag gettext: false
  test "a select's size is its number of visible options", %{ctx: ctx, root: root} do
    Install.install(ctx, yes: true)
    core = compile_core(root)

    html =
      render(core, :input,
        type: "select",
        name: "tags[]",
        multiple: true,
        size: 5,
        options: ~w(a b),
        value: ["b"]
      )

    assert html =~ ~s(size="5")
    assert html =~ ~s(data-size="md")
    assert html =~ ~s(<input type="hidden" name="tags[]" value="")
    assert html =~ ~s(<option selected value="b">)
  end

  test "imports Harmonium from a path dependency by its relative path", %{ctx: ctx, root: root} do
    ctx = %{ctx | harmonium: Path.join(root, "../harmonium_ex")}
    Install.install(ctx, [])

    assert read(root, "assets/css/app.css") =~
             ~s|@import "../../../harmonium_ex/priv/static/harmonium.css";|

    assert read(root, "assets/js/app.js") =~
             ~s|import "../../../harmonium_ex/priv/static/harmonium.js"|
  end

  test "recognizes generated files whatever the app is called", %{ctx: ctx, root: root} do
    core = read(root, @core)

    shop =
      ctx |> Map.merge(%{app: "shop", base: "Shop", web: "ShopWeb", web_path: "lib/shop_web"})

    renamed = String.replace(core, "MyAppWeb", "ShopWeb")
    assert Install.fingerprint(renamed, shop) == Install.fingerprint(core, ctx)
    refute Install.fingerprint(renamed <> "# mine", shop) == Install.fingerprint(core, ctx)
  end

  # app.css carries the dark theme from the docs (llm-docs/dark-mode.css).
  @dark_mode Path.expand("../../../../harmonium/scripts/llm-docs/dark-mode.css", __DIR__)
  if File.exists?(@dark_mode) do
    test "the app.css template has the documented dark theme" do
      template =
        Path.expand("../../../priv/templates/harmonium.install/app.css.eex", __DIR__)
        |> File.read!()

      assert template =~ String.trim(File.read!(@dark_mode))
    end
  end
end
