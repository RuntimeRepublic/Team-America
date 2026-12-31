# Bills and ratings

`ratings.json` feeds the **At a glance** tab and the bill pages on each Office Holder page (blueprintliberty.com/office/<id>/).

- **ratings**: the six AGCL bars (Property, Spending, Safety, Simplicity, Supremacy, Telemetry), 0 to 10, higher is better for the taxpayer. Fill them only from a review card checked against the AGCL Control Documents. Leave `null` until then: the page shows "Not rated yet".
- **step**: where the bill is (0 Introduced … 7 Law).
- **votes**: each office's position, keyed by the office id from `letters/officials.json`, taken from the official record only.
- Every change is a pull request. The Human Engineer merges.

Office entries (portrait link, press page, committees, candidates, watch log) live in `letters/officials.json`. Candidates are listed only when they have publicly said they are running or exploring, with a dated source; every party is treated the same.

## How team members update an Office Holder page

1. Open a new issue and pick **Office update**. One field for one seat: portrait, website, press page, phone, committees, bioguide ID, a candidate, a watch-log event or the FEC page.
2. The bot checks it: the seat must exist, links must be https, and the source must be official (house.gov, senate.gov, congress.gov, bioguide.congress.gov, fec.gov). Candidates may cite an FEC filing, their own statement or a news report quoting them, with a date.
3. A **different** team member opens the source, checks it, and comments `/verify`.
4. The bot opens a pull request changing `letters/officials.json`. The Human Engineer merges it, and the page shows it after Run now (or within 15 minutes).

Portrait: on bioguide.congress.gov, right-click the member's photo, "Copy image address", and paste it as the new value.
