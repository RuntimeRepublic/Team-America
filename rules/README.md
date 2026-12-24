# Rules data (How to Train Your AI)

Public data for the **Rules** view on https://blueprintliberty.com/how-to-train-your-ai/. One file per level of government. No visitor data and no household numbers, ever.

## Files
- `federal.json`: grades for the 14 AGCL controls, applied to today's federal tax system and to the AGCL plan.

## Who changes what
- **The weekly update** (a scheduled Claude task) may change only `controls[]`: `principle`, `today`, `today_why`, `agcl`, `agcl_why`, `sources`, `checked`, `status`. It opens a pull request; only the admin (James) merges.
- **`fixed_quotes`** (economists and Scripture) is changed only by hand, after a person checks each quote against its book. The weekly update never touches it.
- A grade with no official source stays `UNVERIFIED`.

## Grades
`PASS`, `WARN`, `FAIL`, or `null` for not graded yet. Shown on the page as ✔ PASS, ◐ WARN, ✖ FAIL: an icon and a word, never color alone.

Sources for the controls: [RuntimeRepublic/AGCL-Control-Documents](https://github.com/RuntimeRepublic/AGCL-Control-Documents).
