# Letter backs

Each file here is the **back page** ("At a glance", for the office's staff) of one kind of letter. The listener letter maker on BlueprintLiberty.com reads these files; nobody edits them on the website. Change a back with a pull request.

## Sections
- **ask** — the one request, in one or two sentences.
- **quotes** — short lines a member can put in the quote box. Short and attributed; no song lyrics or long passages.
- **bars** — the six government score bars, `now` and `if` the bill passes. Scales: `0-1` (0.00 to 1.00), `pct` (0 to 100), `level` (0 to 5). Higher is better. Members may change the numbers on their own letter; the printed back labels changed bars "Sender's score" and shows the team's number beside it.
- **life_better** — suggested lines on how life will be better. Members keep them or write their own. Any number needs a source.
- Each bar also has **effect** (`scored`, `indirect` = better but not scored, `none`) and a one-line **note** printed under it.
- **examples_title** / **examples** — optional section (like "What a four-month clock would have caught" on LTR-0006). Empty = not printed.
- **rules_lines** — the "What the rules say" lines.
- **links** — the reply QR codes on the back (label + url): "This issue: reply here" and "Team America: reply or join". An empty url is skipped.
- **campaign_video** — the campaign's own video (`title`, `youtube`, `rumble`); one QR code, Rumble as text. Every letter campaign has one (James, 2026-12-31).
- **ltr** / **issue** — the campaign's letter card (LTR-0007 = issue #60); header, footer and records point to it.
- **videos** — existing videos a member picks one from as their second video (one QR code, Rumble as text): `{"title": "...", "youtube": "https://youtu.be/...", "rumble": "https://rumble.com/..."}`. The member picks one, or turns video QR codes off. Empty list = no video choice shown.
- **front_footer** — small lines at the bottom of the letter's front, above "Over: the request at a glance, for staff."
- **where_it_stands**, **sources**, **data_as_of**, **push_back**.

The layout matches LTR-0006 (the Trump letter): navy header, quote box, bar tracks (gold diamond = now, hollow diamond = if you act), count banner, QR codes, sources line.

**Who makes the PDF (James, 2026-12-31):** the member's own AI first. AIs that can run Python use `make_letter.py` (exact layout); others follow `LAYOUT.md`. The member checks the PDF against the `checklist`; if anything is missing, they paste their block into the website, which makes the official letter in their browser. The letter text, name and address never reach the website or GitHub.

## Files
- `make_letter.py` — makes the standard two-page PDF from the back file and the interview answers (reportlab).
- `LAYOUT.md` — the standard layout in words, plus the checklist.
- `hr25-cosponsor.json` — ask your member of Congress to cosponsor the FairTax (Exit Point Listeners).
