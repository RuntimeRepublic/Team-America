# Weekly action vote

Card: TA-CWC-010. Draft 1, December 24, 2026.

The website's **Action** section shows "Your move this week": what people can do this week for the FairTax. Teams pick those moves by vote.

## How it works

1. **Every week a vote issue opens** in this repo, titled "VOTE: This week's actions (closes Fri <date>, 6 PM Central)."
2. **Propose:** add a comment that starts with `Action:`, one action per comment. Add a line `Link: https://...` if it helps. For example: a letter to send, an office to call, a hearing to attend, a card waiting for a second check.
3. **Vote:** give a thumbs-up to each proposal you support. Only **active team members** count (people with a file in `members/`), one vote per person per proposal.
4. **Friday at 6 PM Central** the bot closes the vote, writes the top 3 to [actions.json](actions.json), posts the result and opens next week's vote.
5. **Ties at third place:** the team's co-leads pick, then edit actions.json by pull request.

If nobody votes, last week's moves stay.

## Files

| File | What it is |
|---|---|
| `.github/action-vote/logic.js` | The rules (closing time, who counts, top 3, ties) |
| `.github/action-vote/logic.test.js` | Tests (`node --test .github/action-vote/logic.test.js`) |
| `.github/workflows/action-vote.yml` | The bot (runs Friday evening, with a Saturday morning backup; can also be run by hand) |
| `bills/fairtax/actions.json` | This week's moves, read by the website |

## Later

- "Active" will also need the at-large rule (no team action in 4 weeks). Until that is built, every member with a file in `members/` counts as active.
