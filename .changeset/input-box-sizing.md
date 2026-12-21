---
'harmonium': patch
---

Full-width form controls no longer overflow their container.

- **Input**, **Textarea**, **Select**, **DatePicker**, **TimePicker** and **Combobox**'s input (and the plain-HTML `hm-input`, `hm-textarea`, `hm-select`, `hm-date-picker`, `hm-time-picker` and `hm-combobox-input` classes) are now `box-sizing: border-box`. They were `width: 100%` plus their padding and border, so they stuck out past their field by a few pixels and didn't line up with a MultiSelect. **Accordion** triggers say so explicitly too (browsers already size buttons that way).
