# Team files

Each file here is one approved team in the national registry. The website (BlueprintLiberty.com) reads this folder every night. When a new team file is merged, the site creates that team's private group by itself.

## How a new team is approved

1. Copy `team-america.json` to `teams/<slug>.json`. The slug is lower case, with letters, numbers and dashes only (for example `kansas-property-tax`).
2. Fill in the fields below and open a pull request.
3. James or a co-lead reviews it. **Merging the pull request is the approval.** A team can start with one member and recruit up to 13.

## Fields

| Field | What it holds |
|---|---|
| `slug` | Short id; also the group's web address (`/groups/<slug>/`) |
| `name` | Team name shown on the website |
| `level` | `federal`, `state`, `county`, `city` or `school` |
| `place` | Where the team works (for example `Kansas` or `Sedgwick County, KS`) |
| `topics` | One or more short tags. Teams that share a tag, or work at the same level and place, see each other's activity on the website |
| `goal` | One sentence with a deadline |
| `repo` | The GitHub repo where the team works |
| `members_path` | Folder with one `<github-username>.md` file per member |
| `activity_path` | The team's activity file, built by its team-card bot |
| `approved` | Date merged |

No names, addresses or personal data here (DATA-RULES.md).
