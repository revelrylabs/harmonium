---
'harmonium': patch
---

Escape no longer clears what was chosen in a Combobox or MultiSelect, and the highlighted option shows in high contrast mode.

- **Combobox**: Escape closes the list and puts the chosen label back in the input. Pressing Escape again (with the list closed) used to clear the selection, as Base UI does by default; now it keeps it and the key bubbles, so an enclosing Dialog can close. Clear the selection by clearing the input's text.
- **MultiSelect**: Escape closes the list and clears the typed text. Pressing it again used to remove every tag; now tags are only removed with their remove button or Backspace.
- **Combobox**, **MultiSelect** and **CommandPalette**: the highlighted option is outlined in Windows high contrast mode, where its background doesn't show.
