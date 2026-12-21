---
'harmonium': patch
---

Elixir checkbox, radio group and switch form components.

- **harmonium_ex**: new `hm_checkbox`, `hm_switch`, `hm_radio_group` and `hm_radio`, with React's `Checkbox`, `Switch`, `RadioGroup` and `Radio` classes and ARIA on native inputs, so they need no JavaScript. They take `field={@form[:x]}` like `hm_input`: errors show once the field has been used, with `aria-invalid` and `aria-errormessage` on the checkbox, the switch or the radio group.
- **harmonium_ex**: `hm_checkbox` and `hm_switch` (`role="switch"`, with `size`) submit `"true"` when checked and, from a hidden input before them, `"false"` when not, so unchecking is saved; they are checked when the field's value is `true` or `"true"` (`checked`, `checked_value` and `unchecked_value` override this).
- **harmonium_ex**: `hm_radio_group` is a `<fieldset role="radiogroup">` labelled by its `legend`, with radios from `options` or `hm_radio` children; the arrow keys move the selection. A hidden empty input submits the field while nothing is chosen, so a required group's error can show.
- **harmonium_ex**: `hm_select` with a `placeholder` or `multiple` submits an empty value while nothing is chosen, so a required select shows its error and the last choice of a multiple select can be removed.
- **harmonium_ex**: as in React, these components put `class` and `style` on their wrapping `<label>` and other attributes on the `<input>`.

RadioGroup's legend no longer keeps the browser's default padding, so it lines up with other field labels.
