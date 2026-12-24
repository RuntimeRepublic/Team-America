# Rules data (How to Train Your AI)

Public data for the **Rules** view on https://blueprintliberty.com/how-to-train-your-ai/. One file per level of government. No visitor data and no household numbers, ever.

## Files
- `federal.json`: grades for the 14 AGCL controls, applied to today's federal tax system and to the AGCL plan.

## Who changes what
- **The weekly update** (a scheduled Claude task) may change only `controls[]`: `principle`, `today`, `today_why`, `agcl`, `agcl_why`, `sources`, `checked`, `status`. It opens a pull request; only the admin (James) merges.
- **`fixed_quotes`** (economists and Scripture) is changed only by hand, after a person checks each quote against its book. The weekly update never touches it.
- A grade with no official source stays `UNVERIFIED`.

## Citations
Chicago Manual of Style (Turabian), notes and bibliography, the method used in term papers. Examples:
- Book: Adam Smith, *An Inquiry into the Nature and Causes of the Wealth of Nations* (London: W. Strahan and T. Cadell, 1776), bk. 5, chap. 2.
- Law: 26 U.S.C. § 6331.
- Bill: Smart Fair Tax Act, H.R. 25, 119th Cong. (2025), sec. 602.
- Website: USAspending.gov, U.S. Department of the Treasury, accessed December 24, 2026, https://www.usaspending.gov/.
- Scripture: Matt. 22:21 (KJV).

## Missing information only: how to look it up
Use this only when a field is empty or marked UNVERIFIED.
1. **Scripture:** open a printed King James Bible (or the KJV text at a site that shows the 1769 Oxford text). Copy the verse word for word, keep "LORD" in capitals as printed, and cite it as Book chapter:verse (KJV).
2. **Economist or historian:** find the passage in the book itself. Public-domain books are free at Project Gutenberg (gutenberg.org) or the Online Library of Liberty (oll.libertyfund.org). Record edition, chapter and page. If you can't find the exact words, write a paraphrase with the citation and leave `quote` empty.
3. **Law, bill or number:** use the official source only (govinfo.gov, congress.gov, law.cornell.edu for the U.S. Code, irs.gov, usaspending.gov, bls.gov, the Federal Register, ksrevisor.gov for Kansas). Copy the citation and the date you checked it.
4. Open a pull request with the change, and put your name in `verified_by` only after you've seen the source yourself.

## Grades
`PASS`, `WARN`, `FAIL`, or `null` for not graded yet. Shown on the page as ✔ PASS, ◐ WARN, ✖ FAIL: an icon and a word, never color alone.

Sources for the controls: [RuntimeRepublic/AGCL-Control-Documents](https://github.com/RuntimeRepublic/AGCL-Control-Documents).
