#!/usr/bin/env python3
"""Download the official text of a bill and save it in this repository.

Standard library only, so nothing breaks when a package updates.

Writes, for each bill in bills/fairtax/lineage.yml with text: true:
  bills/fairtax/<congress>/<type><number>/official/BILLS-<id>.txt  (official text, unchanged)
  bills/fairtax/<congress>/<type><number>/official/source.md       (where and when it came from)
  bills/fairtax/drafts/<draft file>                                (editable Markdown draft,
                                                                    written only if it does not exist yet)

The official copy is overwritten only when the government text changes.
The draft is never overwritten, so the team's amendments are safe.
"""

import datetime
import html
import pathlib
import re
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
BILLS = ROOT / "bills" / "fairtax"
USER_AGENT = "RuntimeRepublic-Team-America/1.0 (+https://github.com/RuntimeRepublic/Team-America)"


def read_lineage():
    """Very small reader for lineage.yml (a list of flat key: value items)."""
    items, item = [], None
    for raw in (BILLS / "lineage.yml").read_text(encoding="utf-8").splitlines():
        line = raw.split("#", 1)[0].rstrip()
        if not line.strip():
            continue
        m = re.match(r"^\s*-\s+(\w+):\s*(.*)$", line)
        if m:
            item = {m.group(1): m.group(2).strip().strip('"')}
            items.append(item)
            continue
        m = re.match(r"^\s+(\w+):\s*(.*)$", line)
        if m and item is not None:
            item[m.group(1)] = m.group(2).strip().strip('"')
    return items


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.read().decode("utf-8", errors="replace")


def official_text(congress, btype, number, version):
    bill_id = f"{congress}{btype}{number}{version}"
    urls = [
        f"https://www.govinfo.gov/content/pkg/BILLS-{bill_id}/html/BILLS-{bill_id}.htm",
        f"https://www.congress.gov/{congress}/bills/{btype}{number}/BILLS-{bill_id}.htm",
    ]
    last_error = None
    for url in urls:
        try:
            page = fetch(url)
        except Exception as error:  # try the next source
            last_error = error
            continue
        m = re.search(r"<pre[^>]*>(.*)</pre>", page, re.S | re.I)
        if not m:
            last_error = ValueError(f"no <pre> text block at {url}")
            continue
        text = html.unescape(re.sub(r"<[^>]+>", "", m.group(1)))
        text = text.replace("\r\n", "\n").strip("\n") + "\n"
        return bill_id, url, text
    raise SystemExit(f"Could not download BILLS-{bill_id}: {last_error}")


# Lines that start a new paragraph in the draft: enumerators like (a) (1) (A) (i) (I),
# quoted enumerators, section and title headings.
NEW_PARA = re.compile(
    r'^(?:[`"“]*\((?:[a-z]{1,4}|\d{1,3}|[A-Z]{1,4})\)|SECTION \d|SEC\. \d|Sec\. \d|TITLE [IVXLC]+|Subtitle [A-Z]|'
    r'CHAPTER \d|Chapter \d|PART [IVXLC\d]+|Part [IVXLC\d]+|SUBCHAPTER|Subchapter|`?SEC\.)'
)
HEADING = re.compile(r'^(TITLE [IVXLC]+--|Subtitle [A-Z]--|SECTION \d+\.|SEC\. \d+[A-Z]?\.)')


def to_markdown(text, title):
    """Turn the fixed-width official text into a Markdown draft.

    One paragraph per line, so amendments show up as clean one-line diffs in pull requests.
    """
    lines = text.splitlines()
    paras, cur = [], []
    for line in lines:
        s = line.strip()
        if not s:
            if cur:
                paras.append(" ".join(cur))
                cur = []
            continue
        if s in ("<all>",):
            continue
        if NEW_PARA.match(s) and cur:
            paras.append(" ".join(cur))
            cur = []
        cur.append(s)
    if cur:
        paras.append(" ".join(cur))

    out = [f"# {title}", ""]
    for p in paras:
        p = re.sub(r"\s+", " ", p)
        # Bill text uses `` and '' for quotes; in Markdown `` starts code, so use real quotes.
        p = p.replace("``", "“").replace("''", "”")
        if HEADING.match(p):
            level = "##" if p.startswith(("TITLE", "Subtitle")) else "###"
            out += [f"{level} {p}", ""]
        else:
            out += [p, ""]
    return "\n".join(out).rstrip() + "\n"


LABELS = {"hr": "H.R.", "s": "S.", "hjres": "H.J.Res.", "sjres": "S.J.Res."}


def label(btype, number):
    return f"{LABELS.get(btype, btype.upper())} {number}"


def main():
    today = datetime.date.today().isoformat()
    changed = False
    for bill in read_lineage():
        if bill.get("text", "").lower() != "true":
            continue
        congress, btype, number = bill["congress"], bill["type"], bill["number"]
        version = bill.get("version", "ih")
        bill_id, url, text = official_text(congress, btype, number, version)

        folder = BILLS / congress / f"{btype}{number}" / "official"
        folder.mkdir(parents=True, exist_ok=True)
        txt = folder / f"BILLS-{bill_id}.txt"
        if not txt.exists() or txt.read_text(encoding="utf-8") != text:
            txt.write_text(text, encoding="utf-8")
            (folder / "source.md").write_text(
                f"# Source\n\n"
                f"- Bill: {label(btype, number)}, {congress}th Congress, version `{version}`\n"
                f"- Downloaded from: {url}\n"
                f"- Downloaded on: {today}\n"
                f"- This file is the official text, unchanged. Do not edit it. "
                f"Edit the draft in `bills/fairtax/drafts/` instead.\n",
                encoding="utf-8",
            )
            print(f"Saved {txt.relative_to(ROOT)}")
            changed = True
        else:
            print(f"No change: {txt.relative_to(ROOT)}")

        draft_name = bill.get("draft")
        if draft_name:
            draft = BILLS / "drafts" / draft_name
            if not draft.exists():
                draft.parent.mkdir(parents=True, exist_ok=True)
                title = f"DRAFT: {bill.get('name', 'FairTax Act')} (from {label(btype, number)}, {congress}th Congress)"
                body = to_markdown(text, title)
                note = (
                    f"> Working draft for Team America. Started from the official text of "
                    f"{label(btype, number)} ({congress}th Congress, version `{version}`) on {today}.\n"
                    f"> Propose changes by pull request, one change per pull request, and say why.\n"
                    f"> The untouched official text is in `bills/fairtax/{congress}/{btype}{number}/official/`.\n\n"
                )
                head, rest = body.split("\n", 1)
                draft.write_text(head + "\n\n" + note + rest.lstrip("\n"), encoding="utf-8")
                print(f"Started draft {draft.relative_to(ROOT)}")
                changed = True
    if not changed:
        print("Nothing to commit.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
