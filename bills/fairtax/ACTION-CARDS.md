# Action cards

Card: TA-CWC-009. Draft 1, December 24, 2026.

Every **On board** listing on the website comes from an Action card: one GitHub issue for one action by one official. The rules for what counts are in [WEEKLY-RECORD-CHECK.md](WEEKLY-RECORD-CHECK.md).

## How a card moves

1. **Open a card.** Issues → New issue → **Action card**. Fill in the official, the office, the action, the date and the link. It starts labeled `unverified`.
   - **Official record** (the House Clerk, senate.gov, Congress.gov, the Congressional Record or GovInfo): the card can be verified.
   - **Lead only** (a newsletter or press release on the official's own .gov site): the card is labeled `claimed` and shows on the site as "claimed, not in the record yet." It can't be verified. When the record shows the action, open a new card with that link.
2. **Second check.** A **different** team member opens the link, confirms the official, the action and the date, and comments `/verify`. The bot changes the label to `verified`. Editing a verified card puts it back to `unverified`.
3. **Listed.** The bot rebuilds [onboard.json](onboard.json) from every card. A verified action is listed **On board for 7 days** from its date. Removing a name from a discharge petition ends On board at once. A Senate objection to a vote is listed as recorded opposition. Nobody edits onboard.json by hand.

The bot also runs every morning, so listings drop off after their 7 days.

## Who opens cards

- **Team members**, during the weekly record check.
- **The AI review** (a weekly scheduled task) drafts cards from press releases and the official record. It marks them "AI review (drafted)." A person still checks every card.
- **An official's office**, if it joins. Same rules: official link, and a team member's second check.

One rule for everyone, whatever the party.

## Practice cards

Start the Official field with `SAMPLE` (for example "SAMPLE Rep. A, XX-1"). Practice cards go to [onboard.sample.json](onboard.sample.json) only, never to the real list.

## Files

| File | What it is |
|---|---|
| `.github/ISSUE_TEMPLATE/action-card.yml` | The card form |
| `.github/action-cards/logic.js` | The rules (record links, 7 days, who may verify) |
| `.github/action-cards/logic.test.js` | Tests (`node --test .github/action-cards/logic.test.js`) |
| `.github/workflows/action-cards.yml` | The bot |
| `bills/fairtax/onboard.json` | Real list, read by the website |
| `bills/fairtax/onboard.sample.json` | Practice list |

## Open (UNVERIFIED until checked)

- The House motions that bring a bill to a floor vote, after the 120th Congress adopts its rules.
- The five Senate actions, against the Senate rules and CRS reports.
