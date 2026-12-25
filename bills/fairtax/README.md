# FairTax bill

Team goal: pass the FairTax on or before April 15, 2028. See [news/goals.md](../../news/goals.md).

## What's here

| Path | Holds | Who writes it |
|---|---|---|
| `lineage.yml` | Which bill numbers make up the FairTax across Congresses | A team admin, by pull request |
| `119/hr25/official/BILLS-119hr25ih.txt` | Official text of H.R. 25 as introduced (119th Congress), unchanged | The FairTax bill text Action |
| `119/hr25/official/source.md` | Where and when the official text was downloaded | The FairTax bill text Action |
| `drafts/FairTax-Act-draft.md` | The team's working draft, started from the official text | Members, by pull request |
| `WEEKLY-RECORD-CHECK.md` | The weekly check that scores members of Congress On board or In the way (TA-CWC-008) | A team admin, by pull request |
| `amendments/` | Proposed amendments to the draft, one file each (AMD-001: Senior Liberty rebate, withdrawn by the author on December 25, 2026) | Members, by pull request |

## Official text vs. draft

- **Official text:** never edit it by hand. The Action downloads it from GovInfo (with Congress.gov as a backup) and updates it only if the government publishes a change.
- **Draft:** this is where the team proposes amendments, for example a Senior Liberty rebate for people who already paid income and payroll tax. The Action writes it once and never overwrites it.

## How to propose a change to the draft

1. Open `drafts/FairTax-Act-draft.md` and edit the paragraph you want to change. Each paragraph is one line, so the change shows clearly in the pull request.
2. Change one thing per pull request.
3. In the pull request, say what the change does and why, and which AGCL control it supports.
4. Mark any number or claim you could not check as **UNVERIFIED**.

## When the FairTax is refiled

H.R. 25 dies when the 119th Congress ends on January 3, 2027, unless it passes. When it is refiled in the 120th Congress, add a new entry to `lineage.yml` by pull request with `text: true`. The Action then saves the new official text. Keep the existing draft and compare it with the new text.

## Getting the text the first time

The Action runs when this folder's `lineage.yml` or the script changes on `main`, every Monday morning, and when an admin presses **Run workflow** on the [Actions tab](https://github.com/RuntimeRepublic/Team-America/actions/workflows/fairtax-bill-text.yml).
