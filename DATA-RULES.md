# Data rules

This repository is public. It holds group information only.

## Never here

Names, initials, addresses, employers, account numbers, dollar amounts, or any single bill or receipt. A pull request that contains one is not merged; the member fixes it and sends it again.

Exception — letters/: a member's own name and signature on their own open letter, by their choice. Home addresses, phone numbers and account numbers are never allowed there either; crop or cover the return address before uploading.

Exception — public officials: the names, offices, districts, votes and other official actions of elected officials, taken from the official public record (for example Congress.gov, clerk.house.gov, the Congressional Record, GovInfo, or a state legislature or county website), with a link to that record. This covers officials only, never team members, and never an official's home address, phone number or family.

## What goes where

| Path | Holds | Who writes it |
|---|---|---|
| `packets/<YYYY>-W<ww>/<CallSign>.csv` | One member's weekly packet: call sign, flags, CE levels and impact ratings, governments counted, budget order | The member, by pull request |
| `data/group-counts.csv` | One row per week: team totals and averages only | A team admin, after the week's packets are merged |
| `data/study/` | Study files each member reviewed and pushed by hand | The member |
| `data/team.json` | Team card for the website: seat counts, roles counted, open cards and vote issue; counts only, never usernames or call signs | The team-card bot (TA-CWC-011); never by hand |
| `data/activity.json` | Registry feed for the website: each member's onboarding steps done (by GitHub username) and the last 90 days of team issues (type, date, title, link); never call signs or personal data | The team-card bot (TA-CWC-012); never by hand |
| `teams/<slug>.json` | One approved team: name, level, place, topic tags, goal, repo and folders; no personal data | James or a co-lead, by pull request (merging is the approval) |
| `MEMBERS.md` | Members who said yes to being listed, and the team's admins | A team admin |
| `news/goals.md` | Team goals and deadlines | A team admin |
| Team news issues (`news` label) | Wins, findings and issues, by GitHub username | Any member, with the Team news form |
| `members/<login>.md` | One file per member: GitHub username, role, join date, AI used, onboarding issue number | The onboarding bot |
| `letters/LTR-####/<login>/<office-slug>/` | One open letter: letter.md, letter.jpg, envelope.jpg, reply files, meta.yml (no home address, phone or account numbers) | The member, by pull request |
| `letters/log.csv`, `letters/offices/` | Letter log and office pages, rebuilt automatically | The letters-log Action |
| `bills/fairtax/<congress>/<bill>/official/` | Official bill text from GovInfo, unchanged (public record) | The FairTax bill text Action |
| `bills/fairtax/drafts/` | The team's working draft of the bill | Members, by pull request |
| Action card issues (`action-card` label) | One action by one official, with the official-record link | Any member; a different member verifies with `/verify` |
| `bills/fairtax/onboard.json`, `onboard.sample.json` | On board list for the website, rebuilt automatically | The action-cards Action |
| Weekly vote issues (`action-vote` label) | Proposed actions for the week (comments starting `Action:`) and thumbs-up votes | Any member proposes; active members vote |
| `bills/fairtax/actions.json` | This week's top 3 moves for the website | The weekly action vote Action |

## data/group-counts.csv columns

| Column | Meaning |
|---|---|
| `week` | ISO week, for example `2026-W48` |
| `members` | Members on the team that week |
| `closed_week` | Members who closed the week |
| `pf_level_1` … `pf_level_5` | Members at each personal finance level |
| `ce1_earned` … `ce5_earned` | Members who have earned each Close Encounter level |
| `ce1_impact_avg` … `ce5_impact_avg` | Average impact rating among those members (one decimal) |
| `governments_avg` | Average governments counted (one decimal) |
| `federal_rank_avg`, `state_rank_avg`, `local_rank_avg`, `family_rank_avg` | Average place in the budget order, 1 = paid first (one decimal) |
| `family_first` | Members whose budget puts Family first |

The packet format is in [Formats/TEAM-PACKET.md](https://github.com/RuntimeRepublic/Runtime-Republic-Controls/blob/main/Formats/TEAM-PACKET.md). Rules: Runtime-Republic-Controls CONTROL 07.
