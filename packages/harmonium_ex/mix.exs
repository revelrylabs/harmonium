defmodule Harmonium.MixProject do
  use Mix.Project

  @version "9.0.0-alpha.4"
  @source_url "https://github.com/revelrylabs/harmonium"

  def project do
    [
      app: :harmonium,
      version: @version,
      elixir: "~> 1.15",
      deps: deps(),
      package: package(),
      name: "Harmonium",
      description:
        "CSS design system for Phoenix and LiveView. Design tokens, component styles and function components, with one small dependency-free script for interactive components.",
      source_url: @source_url,
      docs: docs()
    ]
  end

  def application do
    []
  end

  defp deps do
    [
      # LIVE_VIEW is set in CI, to test the oldest version supported.
      {:phoenix_live_view, System.get_env("LIVE_VIEW", "~> 1.1"), optional: true},
      {:lazy_html, ">= 0.1.0", only: :test},
      # What LiveView encodes `JS` commands with, as in a Phoenix app.
      {:jason, "~> 1.4", only: :test},
      {:ex_doc, "~> 0.34", only: :dev, runtime: false}
    ]
  end

  defp package do
    [
      maintainers: ["Revelry Labs"],
      licenses: ["MIT"],
      links: %{
        "GitHub" => @source_url,
        "Changelog" => "#{@source_url}/blob/main/packages/harmonium/CHANGELOG.md",
        "npm (React)" => "https://www.npmjs.com/package/harmonium",
        "Storybook" => "https://revelrylabs.github.io/harmonium"
      },
      files: ~w(lib priv/static priv/templates .formatter.exs mix.exs README.md LICENSE)
    ]
  end

  defp docs do
    [
      main: "readme",
      source_ref: "main",
      source_url_pattern: "#{@source_url}/blob/main/packages/harmonium_ex/%{path}#L%{line}",
      extras: ["README.md"]
    ]
  end
end
