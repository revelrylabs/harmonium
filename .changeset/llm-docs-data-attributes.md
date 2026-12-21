---
'harmonium': patch
---

The LLM docs (`components.json`, `llms-full.txt`) now list every `data-*` attribute a component's styles use, with the classes they go on (`data-clickable` on `hm-table-row`) and their per-breakpoint forms. `components.json` adds `dataAttributesByClass` and `responsiveDataAttributes` to each family.
