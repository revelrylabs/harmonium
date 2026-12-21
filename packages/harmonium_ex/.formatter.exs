[
  import_deps: [:phoenix],
  plugins: [Phoenix.LiveView.HTMLFormatter],
  # test/fixtures holds files as `mix phx.new` generates them; keep them as is.
  inputs: ["*.{ex,exs}", "lib/**/*.{ex,exs,heex}", "test/**/*_test.exs", "test/test_helper.exs"]
]
