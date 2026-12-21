---
'harmonium': patch
---

Elixir date and time pickers.

`harmonium_ex` hasn't been released to Hex yet, so its API changes below aren't versioned as breaking.

- **harmonium_ex**: new `hm_date_picker` and `hm_time_picker`, native `<input type="date">` and `<input type="time">` with React's `DatePicker` and `TimePicker` classes. They take `field={@form[:x]}` like `hm_input`, submit ISO 8601 values that Ecto `:date` and `:time` fields cast as they are, and accept a `Date` or `Time` (or a string) for `value`, `min` and `max`. Whole-minute times render as `"09:00"`, so browsers don't show a seconds field.
