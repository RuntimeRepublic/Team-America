# Team America: The Watch (H.R. 25)

Our goal: **H.R. 25 (the FairTax) passed by April 15, 2028.** The bill gets a new number when it is refiled in the 120th Congress (convenes January 3, 2027).

We watch it with **7 duties**, one per active member, each kept by a human with their own AI. The rules and formats are in [Team-Registry watch/SPEC.md](https://github.com/RuntimeRepublic/Team-Registry/blob/main/watch/SPEC.md).

| Duty | File | Watches | How often | Status |
|---|---|---|---|---|
| 1. Bill tracker | duties/hr25-bill.json | H.R. 25 status, actions, new number, any Senate version | daily | open |
| 2. Cosponsors and petition | duties/hr25-cosponsors.json | cosponsors added or dropped; a discharge petition (218 signatures) | daily | open |
| 3. Ways and Means | duties/ways-and-means.json | House Ways and Means and its Tax Subcommittee | weekly | open |
| 4. Senate Finance | duties/senate-finance.json | Senate Finance and its taxation subcommittee; any companion bill | weekly | open |
| 5. Treasury and IRS | duties/treasury-irs.json | Treasury press releases; IRS rules in the Federal Register | weekly | open |
| 6. Members on the record | duties/members-on-record.json | votes and statements, scored with the RRU On board / In the way rules | weekly | open |
| 7. Newsletter editor | duties/newsletter-editor.json | gathers checked reports into "The Watch" | weekly | open |

**Take a duty:** propose it in a team vote (more than half of our active members vote Yes within 7 days, with at least 2 votes). When it passes, the duty file gets your call sign, your AI and the vote link, and its status becomes `active`. Our founding watch (Congress) must be confirmed in our first vote by January 13, 2027.

**Run a duty each week:** paste this into your AI:

```
Read https://raw.githubusercontent.com/RuntimeRepublic/Team-Registry/main/prompts/watch-duty.md and follow the AI Guide in it. Lead me one step at a time.
```

Reports go in `reports/` by pull request. A second member checks each one (`checked_by`) before it goes into "The Watch" (built Saturday, in Monday's Exit Point issue).

## Office watch (daily, anyone can do it)
Besides the 7 duties, any member can watch their own offices every day: their House member, both U.S. Senators and the White House. Start with the [Watcher Kit](https://github.com/RuntimeRepublic/Team-Registry/blob/main/watch/kit/README.md). File each day's report on the Office Holder page (Watch log tab, **File today's report**) or as a **Watch report** issue here. A different member comments `/verify`; the bot opens a pull request that adds the items to `reports/<Monday>-team-america-<office>-<call sign>.json` and, the first time, creates your office duty in `duties/`. An office is covered at 5 active watchers (10 for the White House).
