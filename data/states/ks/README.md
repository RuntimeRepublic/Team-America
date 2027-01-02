# Kansas daily feed

Written every morning (about 5:37 AM Central) by the **Kansas daily** workflow from the official Kansas Legislature API (kslegislature.gov /api/v1/).

- `bills.json`: every bill in the newest biennium: number, titles, sponsors, status, latest history and the official bill page link.
- `sample.json`: one raw record from the API, kept so we can check the data's shape.

BlueprintLiberty.com builds one page per bill from this file. Members still read each bill on the official page; where the feed is silent, a member adds what they found.
