# FairTax bill

Team goal: pass the FairTax on or before April 15, 2028. See [news/goals.md](../../news/goals.md).

## What's here

| Path | Holds | Who writes it |
|---|---|---|
| `lineage.yml` | Which bill numbers make up the FairTax across Congresses | A team admin, by pull request |
| `119/hr25/official/BILLS-119hr25ih.txt` | Official text of H.R. 25 as introduced (119th Congress), unchanged | The FairTax bill text Action |
| `119/hr25/official/source.md` | Where and when the official text was downloaded | The FairTax bill text Action |
| `drafts/FairTax-Act-draft.md` | A working copy of the official text, for reading and study. Not for changing the bill (see the scripture rule) | Created once by the Action |
| `WEEKLY-RECORD-CHECK.md` | The weekly check that scores members of Congress On board or In the way (TA-CWC-008) | A team admin, by pull request |
| `amendments/` | Ideas for **companion bills**, one file each (AMD-001: Senior Liberty rebate, withdrawn by the author on December 25, 2026, to become a separate or state bill) | Members, by pull request |
| `videos/` | Video scripts about the FairTax, for team review | Members, by pull request |

## The scripture rule

The team treats H.R. 25 like scripture: **not one jot or tittle of the bill is changed.** We ask Congress for a vote on the bill as filed.

- Other people only need to agree on the FairTax. They don't have to agree with anything else we believe.
- Every improvement we want goes in its own **companion bill**, with its own vote, after the FairTax. Examples: the Senior Liberty rebate (AMD-001, now withdrawn to become a separate or state bill), and a quarterly rate step-down (0.025 percentage points every 3 months, for example 30% → 29.975%).
- When the FairTax is refiled in a new Congress, the rule applies to the bill as filed.

## Official text vs. working copy

- **Official text:** never edit it by hand. The Action downloads it from GovInfo (with Congress.gov as a backup) and updates it only if the government publishes a change.
- **Working copy (`drafts/`):** for reading, quoting and study. Don't propose changes to the bill here. The Action writes it once and never overwrites it.

## How to propose a companion bill

1. Add a new file in `amendments/`, named like `AMD-002-short-name.md`. Write what the companion bill does in plain words.
2. One idea per file and one file per pull request.
3. In the pull request, say what it does and why, and which AGCL control it supports.
4. Mark any number or claim you could not check as **UNVERIFIED**.
5. Companion bills wait until after the FairTax gets its vote. They are never added to the FairTax itself.

## When the FairTax is refiled

H.R. 25 dies when the 119th Congress ends on January 3, 2027, unless it passes. When it is refiled in the 120th Congress, add a new entry to `lineage.yml` by pull request with `text: true`. The Action then saves the new official text. Compare the new official text with the old one and post any differences, so the team knows exactly which bill it's asking a vote on.

## Getting the text the first time

The Action runs when this folder's `lineage.yml` or the script changes on `main`, every Monday morning, and when an admin presses **Run workflow** on the [Actions tab](https://github.com/RuntimeRepublic/Team-America/actions/workflows/fairtax-bill-text.yml).
