# Bills and ratings

`ratings.json` feeds the **At a glance** tab and the bill pages on each Office Holder page (blueprintliberty.com/office/<id>/).

- **ratings**: the six AGCL bars (Property, Spending, Safety, Simplicity, Supremacy, Telemetry), 0 to 10, higher is better for the taxpayer. Fill them only from a review card checked against the AGCL Control Documents. Leave `null` until then: the page shows "Not rated yet".
- **step**: where the bill is (0 Introduced … 7 Law).
- **votes**: each office's position, keyed by the office id from `letters/officials.json`, taken from the official record only.
- Every change is a pull request. The Human Engineer merges.

Office entries (portrait link, press page, committees, candidates, watch log) live in `letters/officials.json`. Candidates are listed only when they have publicly said they are running or exploring, with a dated source; every party is treated the same.
