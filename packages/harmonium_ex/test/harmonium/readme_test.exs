defmodule Harmonium.ReadmeTest do
  # The README's examples: HEEx must compile without warnings (an unknown
  # attribute or component is one), and Elixir must parse.
  use ExUnit.Case, async: true

  @readme Path.expand("../../README.md", __DIR__)
  @external_resource @readme
  @blocks Regex.scan(~r/^```(heex|elixir)\n(.*?)^```/ms, File.read!(@readme), return: :index)

  # Stands in for Phoenix's verified routes.
  defmodule Routes do
    defmacro sigil_p({:<<>>, _, _} = path, _), do: path
  end

  for [_, {lang_at, lang_size}, {at, size}] <- @blocks do
    readme = File.read!(@readme)
    lang = binary_part(readme, lang_at, lang_size)
    code = binary_part(readme, at, size)
    line = readme |> binary_part(0, at) |> String.split("\n") |> length()

    test "#{lang} example on line #{line}" do
      check(unquote(lang), unquote(code), unquote(line))
    end
  end

  defp check("elixir", code, _line), do: assert({:ok, _} = Code.string_to_quoted(code))

  defp check("heex", code, line) do
    module = """
    defmodule Harmonium.ReadmeTest.Line#{line} do
      use Phoenix.Component
      use Harmonium.Components
      import Harmonium.ReadmeTest.Routes, warn: false
      alias Phoenix.LiveView.JS, warn: false

      def render(assigns) do
        ~H\"""
    #{code}\"""
      end
    end
    """

    {_, diagnostics} = Code.with_diagnostics(fn -> Code.compile_string(module, "README.md") end)
    assert Enum.map(diagnostics, & &1.message) == []
  end
end
