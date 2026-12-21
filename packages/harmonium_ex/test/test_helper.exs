# Phoenix.LiveView.JS commands (phx-mounted={JS.ignore_attributes(...)}) are
# JSON-encoded when rendered. Apps have Jason or configure a JSON library;
# here, use Elixir's built-in JSON instead of adding a dependency.
Application.put_env(:phoenix, :json_library, JSON)

ExUnit.start()
