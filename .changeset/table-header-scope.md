---
'harmonium': patch
---

`TableHeader` sets `scope`: `"col"` in a `TableHead` and `"row"` in a `TableBody` (unless it spans columns), so screen readers tie each cell to its headers. Pass `scope` to override it. `DataGrid`'s column headers have `scope="col"`.
