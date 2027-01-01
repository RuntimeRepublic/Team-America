# Congress daily feed

Written every morning (about 5:17 AM Central) by the **Congress daily** workflow from the official Congress.gov API (Library of Congress).

- `<office-id>.json`: bills the official sponsored or cosponsored that were introduced, or had a new action, in the last 7 days. Each item has a congress.gov link to open before you report it.
- `hr-25.json`: H.R. 25 (the FairTax) in the newest Congress where it is filed: latest action, actions and cosponsor count.

Why: congress.gov blocks AI crawlers on its web pages, so member robots read these files instead. Only offices with a `bioguide` id in `letters/officials.json` are read. The API key lives only in the `CONGRESS_API_KEY` secret.
