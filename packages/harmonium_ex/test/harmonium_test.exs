defmodule HarmoniumTest do
  use ExUnit.Case, async: true
  doctest Harmonium

  test "ships harmonium.css" do
    css = File.read!(Harmonium.css_path())
    assert css =~ "--harmonium-color-brand-primary"
    assert css =~ ".hm-button"
  end
end
