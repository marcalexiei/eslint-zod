---
'eslint-plugin-zod': patch
'eslint-plugin-zod-mini': patch
'eslint-plugin-zod-core': patch
---

perf: read each file's zod imports and schemas once for all rules

Compared with `eslint-plugin-zod` 5.7.0, with every rule on.
Reports are identical on the generated projects.

| Oxlint, whole run on generated projects | Before | After | Change |
| --------------------------------------- | ------ | ----- | ------ |
| 4,000 small files, 1,248 importing zod  | 2.4 s  | 1.3 s | −45%   |
| 300 large files, all importing zod      | 7.0 s  | 3.8 s | −46%   |
| 800 large files, 244 importing zod      | 8.5 s  | 3.1 s | −63%   |

| ESLint, zod's own source         | Before | After  | Change |
| -------------------------------- | ------ | ------ | ------ |
| Rules, 159 files importing zod   | 305 ms | 138 ms | −55%   |
| Rules, 173 files without zod     | 100 ms | 14 ms  | −86%   |
| Whole lint run, parsing included | 1.82 s | 1.58 s | −13%   |

| Packed size              | Before  | After   | Change |
| ------------------------ | ------- | ------- | ------ |
| `@eslint-zod/utils`      | 65.7 kB | 56.1 kB | −15%   |
| `eslint-plugin-zod`      | 20.5 kB | 19.1 kB | −7%    |
| `eslint-plugin-zod-mini` | 11.4 kB | 11.4 kB | same   |
| `eslint-plugin-zod-core` | 4.1 kB  | 4.1 kB  | same   |

| Source lines, without specs | Before | After | Change |
| --------------------------- | ------ | ----- | ------ |
| `@eslint-zod/utils`         | 8,758  | 6,995 | −20%   |
| The three plugins           | 3,669  | 3,417 | −7%    |
