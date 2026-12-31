# The standard letter layout (LTR-0006 layout)

Every listener letter uses this layout, whoever makes the PDF. The script `make_letter.py` draws it exactly; this page describes it for AIs that make PDFs but can't run the script. If the PDF doesn't match the checklist below, paste your block into the website instead: it makes the official letter.

## Paper
US Letter (8.5 × 11 in), portrait, 2 pages. Print double-sided, flip on the long edge.

## Page 1: the letter (front)
- Font: Times (Times New Roman), 12 pt, black. Margins about 0.75 in top, 0.9 in sides.
- Top left: sender name and return address. Then the date. Then the official's name, title and office address.
- The letter body (one issue, one page, signed as an individual). About 4 blank lines after "Sincerely," for the signature, then name and city.
- Bottom, 8.5 pt: the `front_footer` lines from the back file, then in italics: "Over: the request at a glance, for staff."

## Page 2: "At a glance" (back), top to bottom
1. **Header band**, full width, navy `#1B2A4A`, white text: the `header` (19 pt bold), then "For staff. One request from one citizen, NAME of CITY. DATE." (9.5 pt).
2. **THE ASK** (navy, 10.5 pt bold caps), then the ask (Helvetica/Arial 9.5 pt).
3. **Quote box**: rounded, gold `#D4A017` border, cream `#FBF6E6` fill, centered serif italic 13 pt navy, in curly quotes.
4. **Bars title** (navy caps), then the legend in 8 pt gray: "Gold diamond = now · hollow diamond = if you act · left = worse, right = better. Filled triangle = better, scored · hollow triangle = better indirectly, not yet scored · double line = no change."
5. **Six bar rows**: name (bold) · value ("0.83 → 1.00", or "79% kept" when unchanged) · a gray track with navy fill up to now, a **gold diamond at now** and a **hollow diamond at if you act** (dashed line between) · a shape icon (filled triangle up = better, hollow triangle = indirectly, double line = no change, triangle down = worse) and bold label ("Better: 0.00 to 0.75"), with the bar's one-line note under it in 8 pt gray. Scales: 0–1, percent, level 0–5; higher is better. If the sender changed a number: add "(sender's score; team: X)".
6. **Count banner**, navy rounded bar, white bold: "If you act: N better (scored) · N better indirectly · N no change · N worse".
7. **HOW LIFE WILL BE BETTER**: bullet lines.
8. **Examples** section, only if the back file has examples.
9. **WHERE IT STANDS**, then **WHAT THE RULES SAY** (rules lines + push back line).
10. **QR codes**, up to 4 in two columns, each about 0.75 in square with a bold label and the short link: the **campaign video**, the **member's chosen video** (one QR each, opening YouTube; the Rumble link printed as text under it), "This issue: reply here" (the no-account office reply page), "Team America: join".
11. **Sources line** at the bottom, 7.5 pt gray: sources, "Data as of …", "BlueprintLiberty.com · RuntimeRepublic.com".

Meaning never depends on color alone: every state has a shape and words.

## Checklist (the listener checks the PDF before printing)
The same list is in the back file (`checklist`), and the website shows it.

- [ ] Page 1 is one page: your address, the date, the official's address, your letter, room to sign.
- [ ] Page 1 ends with the small footer and "Over: the request at a glance, for staff."
- [ ] Page 2 starts with a navy band: "At a glance: FairTax" and your name, city and date.
- [ ] The ask, and the quote in a gold box.
- [ ] Six bars, each with a track, a gold diamond (now), a hollow diamond (if you act) where it changes, a shape icon, and a one-line note.
- [ ] A navy banner counting better, indirectly, no change and worse.
- [ ] How life will be better, where it stands, and what the rules say.
- [ ] The QR codes (campaign video and your chosen video when they exist, reply, join) and the sources line at the bottom.
