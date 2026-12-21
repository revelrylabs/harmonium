---
'harmonium': patch
---

`TableHeader` sets `scope`: `"col"` in a `TableHead` and `"row"` in a `TableBody`, so screen readers tie each cell to its headers. Pass `scope` to override it. `DataGrid`'s column headers have `scope="col"`.
