# A Phoenix app showing every Harmonium function component, with a form that
# validates as you type (the app is in app.ex). No mix project, database or
# asset build: it uses this checkout's harmonium_ex, harmonium.css and
# harmonium.js.
#
#   elixir packages/harmonium_ex/example/example.exs          # http://localhost:4000
#   PORT=4001 elixir packages/harmonium_ex/example/example.exs
#   elixir packages/harmonium_ex/example/example.exs --test   # run its tests (CI)
#
# The first run downloads and compiles the dependencies, which takes a minute.

test? = "--test" in System.argv()

Mix.install(
  [
    {:phoenix, "~> 1.8"},
    {:phoenix_live_view, "~> 1.1"},
    {:phoenix_ecto, "~> 4.6"},
    {:ecto, "~> 3.12"},
    {:bandit, "~> 1.5"},
    {:jason, "~> 1.4"},
    {:harmonium, path: Path.expand("..", __DIR__)}
  ] ++ if(test?, do: [{:lazy_html, ">= 0.1.0"}], else: []),
  config: [
    example: [
      {Example.Endpoint,
       [
         url: [host: "localhost"],
         http: [ip: {127, 0, 0, 1}, port: String.to_integer(System.get_env("PORT", "4000"))],
         server: not test?,
         check_origin: ["//localhost", "//127.0.0.1"],
         adapter: Bandit.PhoenixAdapter,
         render_errors: [formats: [html: Example.ErrorHTML], layout: false],
         live_view: [signing_salt: "harmonium-example"],
         secret_key_base: String.duplicate("harmonium-example", 4),
         pubsub_server: Example.PubSub
       ]}
    ],
    phoenix: [json_library: Jason, plug_init_mode: :runtime]
  ]
)

# Fail on any compiler warning in the app, such as an unknown component
# attribute, so CI catches it.
{_, diagnostics} =
  Code.with_diagnostics([log: true], fn -> Code.require_file("app.ex", __DIR__) end)

if test? and Enum.any?(diagnostics, &(&1.severity == :warning)) do
  IO.puts(:stderr, "example/app.ex compiled with warnings")
  System.halt(1)
end

{:ok, _} =
  Supervisor.start_link([{Phoenix.PubSub, name: Example.PubSub}, Example.Endpoint],
    strategy: :one_for_one
  )

if test? do
  # LiveViewTest looks up the directory of the endpoint's otp_app, which a
  # script doesn't have; give it an empty one.
  ebin = Path.join([System.tmp_dir!(), "harmonium-example", "example", "ebin"])
  File.mkdir_p!(ebin)
  Code.prepend_path(ebin)
  Logger.configure(level: :warning)
  ExUnit.start(autorun: false)

  defmodule Example.Test do
    use ExUnit.Case
    import Phoenix.ConnTest
    import Phoenix.LiveViewTest
    @endpoint Example.Endpoint

    test "the page uses every Harmonium function component" do
      source = File.read!(Path.join(__DIR__, "app.ex"))

      missing =
        for {name, %{kind: :def}} <- Harmonium.Components.__components__(),
            not (source =~ ~r/<\.#{name}[\s>\/]/),
            do: name

      assert missing == [], "Add these components to example/app.ex: #{inspect(missing)}"
    end

    test "the page renders, with the stylesheet and script" do
      conn = get(build_conn(), "/")
      html = html_response(conn, 200)
      assert html =~ ~s(href="/harmonium/harmonium.css")
      assert html =~ ~s(src="/harmonium/harmonium.js")
      assert get(build_conn(), "/harmonium/harmonium.css").status == 200
      assert get(build_conn(), "/harmonium/harmonium.js").status == 200
    end

    test "the form validates as you type and saves" do
      {:ok, view, _html} = live(build_conn(), "/")

      html =
        view
        |> form("#signup-form", signup: %{name: "D", email: "dana", notes: ""})
        |> render_change()

      assert html =~ "should be at least 2 character(s)"
      assert html =~ "must be an email address"

      assert render_hook(view, "search_airports", %{"value" => "lafay"}) =~
               "KLFT – Lafayette Regional"

      assert render_hook(view, "search_people", %{"value" => "dana"}) =~ "Dana Broussard"

      params = %{
        name: "Dana Broussard",
        email: "dana@example.com",
        role: "pilot",
        base: "KLFT",
        crew: ["dana"],
        contact: "phone",
        starts_on: Date.to_iso8601(Date.utc_today()),
        starts_at: "09:00",
        terms: "true"
      }

      html = view |> form("#signup-form", signup: params) |> render_change()
      refute html =~ ~s(class="hm-field-error")
      assert html =~ "KLFT – Lafayette Regional"

      html = view |> form("#signup-form", signup: params) |> render_submit()
      assert html =~ "Saved Dana Broussard&#39;s signup."
      assert has_element?(view, "#saved", "dana@example.com")
    end

    test "submitting an empty form shows every required field's error" do
      {:ok, view, _html} = live(build_conn(), "/")
      html = view |> form("#signup-form", signup: %{name: ""}) |> render_submit()
      assert html =~ "can&#39;t be blank"
      assert html =~ "must be accepted"
      assert html =~ "add at least one person"
    end

    test "the file upload takes files" do
      {:ok, view, _html} = live(build_conn(), "/")

      upload =
        file_input(view, "#signup-form", :attachments, [
          %{name: "photo.png", content: "png", type: "image/png"}
        ])

      assert render_upload(upload, "photo.png") =~ "photo.png"
      assert has_element?(view, ".upload-entry", "photo.png")
    end

    test "tabs, pagination, dialog and drawer update" do
      {:ok, view, _html} = live(build_conn(), "/")
      assert view |> element("#tab-password") |> render_click() =~ "Change your password here."

      assert view |> element(".hm-pagination-button", ~r/^\s*2\s*$/) |> render_click() =~
               ~s(aria-current="page")

      assert view |> element("button", "Open dialog") |> render_click() =~ "Delete this project?"

      assert view |> element("button", "Open drawer") |> render_click() =~
               "Show archived projects"
    end
  end

  %{failures: failures} = ExUnit.run()
  System.halt(if failures == 0, do: 0, else: 1)
else
  IO.puts(
    "Harmonium example running at http://localhost:#{Example.Endpoint.config(:http)[:port]}"
  )

  Process.sleep(:infinity)
end
