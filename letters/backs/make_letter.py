#!/usr/bin/env python3
"""
Make a listener letter PDF in the standard Team America layout (the LTR-0006 layout).

Page 1: the member's letter (Times, business-letter format) with the issue footer.
Page 2: "At a glance" for the office's staff: navy header, the ask, gold quote box,
six bar tracks (gold diamond = now, hollow diamond = if you act), count banner,
how life will be better, where it stands, what the rules say, QR codes, sources.

For the member's own AI (Claude, ChatGPT or any AI that can run Python):
    pip install reportlab           # usually already installed
    python make_letter.py --back hr25-cosponsor.json --answers answers.json --out letter.pdf

answers.json (everything comes from the interview; nothing here is sent anywhere):
{
  "letter": "Dear Representative ...\n\n...\n\nSincerely,\nName\nCity, State",
  "ask": "...",                       optional; default = the back file's ask
  "quote": "...",                     optional; default = the first quote
  "bars": {"property": 1.0, ...},     optional; the member's "if passed" numbers
  "life_better": ["...", "..."],      optional; default = the back file's lines
  "name": "...", "address": "line 1\nline 2",
  "to": "The Honorable ...", "to_address": "line 1\nline 2",
  "city": "Wichita, KS",              optional; for the back's "of CITY"
  "video": 0                          optional; index into the back file's videos (the member's second video), or null for none
  "office": "ks-04"                   optional; the office id from letters/officials.json, so the reply QR opens that office's page
}

--back can be a file path or a URL (raw.githubusercontent.com). The layout here is the standard;
see LAYOUT.md. Changes go through a pull request.
"""
import argparse
import datetime
import json
import sys
import urllib.request

from reportlab.graphics import renderPDF
from reportlab.graphics.barcode import qr
from reportlab.graphics.shapes import Drawing
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph

NAVY = HexColor("#1B2A4A")
GOLD = HexColor("#D4A017")
CREAM = HexColor("#FBF6E6")
TRACK = HexColor("#D8D8D8")
GRAY = HexColor("#444444")
W, H = letter
RAW = "https://raw.githubusercontent.com/RuntimeRepublic/Team-America/main/letters/backs/"


def load(src):
    if src.startswith("http"):
        with urllib.request.urlopen(src, timeout=20) as r:
            return json.loads(r.read().decode("utf-8"))
    if not src.endswith(".json"):
        src += ".json"
    try:
        with open(src, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return load(RAW + src.split("/")[-1])


def clamp(v, scale):
    v = float(v)
    if scale == "pct":
        return round(max(0, min(100, v)), 1)
    if scale == "level":
        return float(max(0, min(5, round(v))))
    return round(max(0, min(1, v)), 2)


def fmt(v, scale):
    v = float(v)
    if scale == "pct":
        return ("%g" % round(v, 1)) + "%"
    if scale == "level":
        return "level %d" % round(v)
    return "%.2f" % v


def norm(v, scale):
    return float(v) / 100 if scale == "pct" else float(v) / 5 if scale == "level" else float(v)


def esc(s):
    return str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def para(c, text, x, y, w, style):
    p = Paragraph(text, style)
    _, h = p.wrap(w, 1000)
    p.drawOn(c, x, y - h)
    return y - h


def diamond(c, x, y, fill):
    p = c.beginPath()
    p.moveTo(x, y + 5); p.lineTo(x + 4.5, y); p.lineTo(x, y - 5); p.lineTo(x - 4.5, y); p.close()
    c.setStrokeColor(NAVY); c.setLineWidth(0.9)
    c.setFillColor(GOLD if fill else white)
    c.drawPath(p, stroke=1, fill=1)


def front(c, a, back, today):
    serif = ParagraphStyle("f", fontName="Times-Roman", fontSize=12, leading=16)
    x, w, y = 0.9 * inch, W - 1.8 * inch, H - 0.75 * inch
    block = esc(a.get("name", "")) + "<br/>" + esc(a.get("address", "")).replace("\n", "<br/>")
    y = para(c, block, x, y, w, serif) - 10
    y = para(c, today, x, y, w, serif) - 10
    y = para(c, esc(a.get("to", "")) + "<br/>" + esc(a.get("to_address", "")).replace("\n", "<br/>"), x, y, w, serif) - 10
    for chunk in [p for p in a["letter"].replace("\r", "").split("\n\n") if p.strip()]:
        t = esc(chunk.strip()).replace("\n", "<br/>")
        if chunk.strip().lower().startswith(("sincerely", "respectfully", "thank you", "regards")):
            t = t.replace("<br/>", "<br/><br/><br/><br/>", 1)
            y -= 6
        y = para(c, t, x, y, w, serif) - 9
    if y < 1.6 * inch:
        sys.exit("The letter is longer than one page. Shorten it and run again.")
    small = ParagraphStyle("s", fontName="Times-Roman", fontSize=8.5, leading=11)
    lines = [esc(l) for l in back.get("front_footer", [])] + ["<i>Over: the request at a glance, for staff.</i>"]
    p = Paragraph("<br/>".join(lines), small)
    _, h = p.wrap(w, 200)
    p.drawOn(c, x, 0.6 * inch)


def icon(c, f, x, y):
    """Shapes, not color: filled triangle = better (scored), hollow = indirectly, double line = no change, down = worse."""
    c.setStrokeColor(NAVY); c.setFillColor(NAVY); c.setLineWidth(0.9)
    if f == "s":
        c.line(x - 4, y + 1.5, x + 4, y + 1.5); c.line(x - 4, y - 1.5, x + 4, y - 1.5)
        return
    p = c.beginPath()
    if f == "w":
        p.moveTo(x - 4, y + 3.5); p.lineTo(x + 4, y + 3.5); p.lineTo(x, y - 3.5)
    else:
        p.moveTo(x - 4, y - 3.5); p.lineTo(x + 4, y - 3.5); p.lineTo(x, y + 3.5)
    p.close()
    if f == "i":
        c.setFillColor(white)
    c.drawPath(p, stroke=1, fill=1)


def effect(b, v):
    changed = abs(v - clamp(b["if"], b["scale"])) > 1e-4
    if not changed and b.get("effect") == "indirect":
        return "i"
    d = v - clamp(b["now"], b["scale"])
    if abs(d) < 1e-4:
        return "i" if b.get("effect") == "indirect" else "s"
    return "b" if d > 0 else "w"


def back_page(c, a, back, today):
    sans = ParagraphStyle("b", fontName="Helvetica", fontSize=9.5, leading=12.5)
    small = ParagraphStyle("sm", fontName="Helvetica", fontSize=8, leading=10, textColor=GRAY)
    h2 = ParagraphStyle("h2", fontName="Helvetica-Bold", fontSize=10.5, leading=13, textColor=NAVY)
    x, w = 0.6 * inch, W - 1.2 * inch
    # header band
    c.setFillColor(NAVY); c.rect(0, H - 1.05 * inch, W, 1.05 * inch, stroke=0, fill=1)
    c.setFillColor(white); c.setFont("Helvetica-Bold", 19)
    c.drawString(x, H - 0.5 * inch, back.get("header", "At a glance"))
    city = a.get("city") or (a.get("address", "").split("\n")[-1].rsplit(" ", 1)[0] if a.get("address") else "")
    c.setFont("Helvetica", 9.5)
    c.drawString(x, H - 0.78 * inch, "For staff. One request from one citizen, %s%s. %s." % (a.get("name", "a constituent"), (" of " + city) if city else "", today))
    y = H - 1.3 * inch
    y = para(c, "THE ASK", x, y, w, h2) - 2
    y = para(c, esc(a.get("ask") or back["ask"]), x, y, w, sans) - 8
    q = a.get("quote") or (back.get("quotes") or [{}])[0].get("text", "")
    if q:
        q = q.strip().strip('"\u201c\u201d')
        qs = ParagraphStyle("q", fontName="Times-Italic", fontSize=13, leading=16, textColor=NAVY, alignment=1)
        p = Paragraph("\u201c" + esc(q) + "\u201d", qs)
        _, ph = p.wrap(w - 20, 200)
        c.setFillColor(CREAM); c.setStrokeColor(GOLD); c.setLineWidth(1.3)
        c.roundRect(x, y - ph - 12, w, ph + 12, 6, stroke=1, fill=1)
        p.drawOn(c, x + 10, y - ph - 6)
        y -= ph + 22
    y = para(c, esc(back.get("bars_title", "Six citizen taxpayer safety bars: now, and if you act")).upper(), x, y, w, h2) - 1
    y = para(c, "Gold diamond = now \u00b7 hollow diamond = if you act \u00b7 left = worse, right = better.<br/>Filled triangle = better, scored \u00b7 hollow triangle = better indirectly, not yet scored \u00b7 double line = no change.", x, y, w, small) - 6
    counts = {"b": 0, "i": 0, "s": 0, "w": 0}
    mine = a.get("bars") or {}
    for b in back["bars"]:
        sc = b["scale"]
        team = clamp(b["if"], sc)
        v = clamp(mine.get(b["key"], team), sc)
        now = clamp(b["now"], sc)
        f = effect(b, v)
        counts[f] += 1
        c.setFillColor(HexColor("#111111")); c.setFont("Helvetica-Bold", 9.5)
        c.drawString(x, y - 9, b["label"])
        c.setFont("Helvetica", 8.5)
        c.drawString(x + 1.45 * inch, y - 9, fmt(now, sc) + (" kept" if sc == "pct" and abs(v - now) < 1e-4 else "") if abs(v - now) < 1e-4 else fmt(now, sc) + " \u2192 " + fmt(v, sc))
        tx, tw = x + 2.5 * inch, 1.5 * inch
        c.setFillColor(TRACK); c.roundRect(tx, y - 8, tw, 4, 2, stroke=0, fill=1)
        a_x = tx + 6 + norm(now, sc) * (tw - 12)
        b_x = tx + 6 + norm(v, sc) * (tw - 12)
        c.setFillColor(NAVY); c.roundRect(tx, y - 8, max(0, a_x - tx), 4, 2, stroke=0, fill=1)
        if abs(b_x - a_x) > 0.5:
            c.setStrokeColor(NAVY); c.setDash(2, 2); c.line(a_x, y - 6, b_x, y - 6); c.setDash()
        diamond(c, a_x, y - 6, True)
        if abs(b_x - a_x) > 0.5:
            diamond(c, b_x, y - 6, False)
        lab = {"b": "Better: %s to %s" % (fmt(now, sc), fmt(v, sc)), "i": "Better, indirectly (not scored)",
               "w": "Worse: %s to %s" % (fmt(now, sc), fmt(v, sc)), "s": "No change"}[f]
        if abs(v - team) > 1e-4:
            lab += " (sender's score; team: %s)" % fmt(team, sc)
        ex = x + 4.15 * inch
        icon(c, f, ex + 4, y - 5.5)
        ex += 12
        yy = para(c, "<b>" + esc(lab) + "</b>", ex, y, w - 4.27 * inch, ParagraphStyle("e", fontName="Helvetica", fontSize=8.5, leading=10.5))
        yy = para(c, esc(b.get("note", "")), ex, yy, w - 4.27 * inch, small)
        y = min(yy, y - 18) - 6
    banner = "If you act: %d better (scored) \u00b7 %d better indirectly \u00b7 %d no change \u00b7 %d worse" % (counts["b"], counts["i"], counts["s"], counts["w"])
    c.setFillColor(NAVY); c.roundRect(x, y - 18, w, 18, 8, stroke=0, fill=1)
    c.setFillColor(white); c.setFont("Helvetica-Bold", 9.5); c.drawCentredString(W / 2, y - 12.5, banner)
    y -= 28
    life = a.get("life_better") or back.get("life_better") or []
    if life:
        y = para(c, esc(back.get("life_better_title", "How life will be better")).upper(), x, y, w, h2) - 1
        for l in life:
            y = para(c, "\u2022 " + esc(str(l).lstrip("-\u2022* ").strip()), x + 6, y, w - 6, sans) - 1
        y -= 5
    if back.get("examples"):
        y = para(c, esc(back.get("examples_title", "Examples")).upper(), x, y, w, h2) - 1
        for e in back["examples"]:
            y = para(c, esc(e), x, y, w, sans) - 1
        y -= 5
    y = para(c, "WHERE IT STANDS", x, y, w, h2) - 1
    y = para(c, esc(back.get("where_it_stands", "")), x, y, w, sans) - 6
    y = para(c, "WHAT THE RULES SAY", x, y, w, h2) - 1
    rules = back.get("rules_lines") or [back.get("rules", "")]
    y = para(c, "<br/>".join(esc(r) for r in rules) + " " + esc(back.get("push_back", "")), x, y, w, sans) - 12
    # QR codes: campaign video, the member's chosen video (one QR each, YouTube; Rumble printed as text), then reply and join.
    links = []
    cv = back.get("campaign_video") or {}
    if cv.get("youtube") or cv.get("rumble"):
        links.append(("Campaign video", cv.get("youtube") or cv.get("rumble"), cv.get("rumble") if cv.get("youtube") else ""))
    vi = a.get("video")
    vids = back.get("videos") or []
    if isinstance(vi, int) and 0 <= vi < len(vids) and (vids[vi].get("youtube") or vids[vi].get("rumble")):
        v = vids[vi]
        links.append((v.get("title") or "Watch next", v.get("youtube") or v.get("rumble"), v.get("rumble") if v.get("youtube") else ""))
    office = str(a.get("office") or "").lower()
    import re as _re
    ok_office = bool(_re.match(r"^[a-z]{2}-(\d{2}|al|sen-c[123])$", office))
    for l in back.get("links", []):
        url = l.get("office_url", "").replace("{office}", office) if ok_office and l.get("office_url") else l.get("url")
        if url:
            links.append((l["label"], url, ""))
    for i, (label, url, extra) in enumerate(links[:4]):
        cx = x + (i % 2) * (w / 2)
        cy = y - (i // 2) * 0.95 * inch
        code = qr.QrCodeWidget(url)
        b0, b1, b2, b3 = code.getBounds()
        size = 0.75 * inch
        d = Drawing(size, size, transform=[size / (b2 - b0), 0, 0, size / (b3 - b1), 0, 0])
        d.add(code)
        renderPDF.draw(d, c, cx, cy - size)
        c.setFillColor(HexColor("#111111")); c.setFont("Helvetica-Bold", 8.5); c.drawString(cx + size + 8, cy - 10, label[:40])
        txt = esc(url.replace("https://", "").replace("http://", ""))
        if extra:
            txt += "<br/>Rumble: " + esc(extra.replace("https://", "").replace("http://", ""))
        para(c, txt, cx + size + 8, cy - 14, w / 2 - size - 16, small)
    src = "Sources: " + "; ".join(back.get("sources", [])) + ". Data as of " + back.get("data_as_of", "") + ". BlueprintLiberty.com \u00b7 RuntimeRepublic.com"
    para(c, esc(src), x, 0.6 * inch, w, ParagraphStyle("src", fontName="Helvetica", fontSize=7.5, leading=9, textColor=GRAY))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--back", default="hr25-cosponsor.json", help="back file path or URL")
    ap.add_argument("--answers", required=True, help="answers.json from the interview")
    ap.add_argument("--out", default="letter.pdf")
    args = ap.parse_args()
    back = load(args.back)
    with open(args.answers, encoding="utf-8") as f:
        a = json.load(f)
    if not a.get("letter", "").strip():
        sys.exit("answers.json needs the letter text.")
    today = datetime.date.today().strftime("%B %-d, %Y") if sys.platform != "win32" else datetime.date.today().strftime("%B %d, %Y")
    c = canvas.Canvas(args.out, pagesize=letter)
    c.setTitle("Letter: " + back.get("title", ""))
    front(c, a, back, today)
    c.showPage()
    back_page(c, a, back, today)
    c.showPage()
    c.save()
    print("Made " + args.out + " (2 pages). Check it against CHECKLIST in LAYOUT.md before printing.")


if __name__ == "__main__":
    main()
