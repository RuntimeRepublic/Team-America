'use strict';
// Kansas Legislature official API (kslegislature.gov /api/v1/), 2027-01-01 (James: "Kansas, then California").
// Pure helpers. The field names are read case-insensitively because the bill_status shape follows the
// legacy "v13" API; the first run also saves one raw record (sample.json) so we can check the shape.

function pick(obj, names) {
  if (!obj || typeof obj !== 'object') return undefined;
  const keys = Object.keys(obj);
  for (const n of names) {
    const k = keys.find((x) => x.toLowerCase() === n.toLowerCase());
    if (k !== undefined && obj[k] !== null && obj[k] !== '') return obj[k];
  }
  return undefined;
}

function str(v) {
  if (v === undefined || v === null) return '';
  if (Array.isArray(v)) return v.map(str).filter(Boolean).join('; ');
  if (typeof v === 'object') return str(pick(v, ['name', 'full_name', 'display_name', 'title', 'text']));
  return String(v).trim();
}

/** Newest biennium slug (b2027_28 beats b2025_26) from the /biennia/ answer. */
function newestBiennium(answer) {
  const rows = Array.isArray(answer) ? answer : (answer && (answer.results || answer.content)) || [];
  const slugs = rows.map((r) => (typeof r === 'string' ? r : str(pick(r, ['slug', 'biennium', 'id', 'name'])))).filter((s) => /^b\d{4}_\d{2}$/.test(s));
  slugs.sort();
  return slugs[slugs.length - 1] || 'b2025_26';
}

/** Rows from a paged answer (new API: results; legacy: content). */
function rows(answer) {
  if (Array.isArray(answer)) return answer;
  return (answer && (answer.results || answer.content)) || [];
}

function billNo(r) {
  return str(pick(r, ['bill_no', 'billno', 'bill_number', 'measure'])).toUpperCase().replace(/\s+/g, '');
}

/** The newest version of a bill (the API lists them oldest first). */
function lastVersion(r) {
  const v = pick(r, ['versions']);
  return Array.isArray(v) && v.length ? v[v.length - 1] : null;
}

/** Reader link for a version's document or fiscal note. The API gives "/api/v1/files/?apn=<biennium>/...";
 *  members and AIs read the Legislature's viewer page for the same apn (James, 2027-01-01: Claude can read it). */
function fileUrl(v, which) {
  if (!v) return '';
  const p = which === 'document' ? str(pick(v, ['document'])) : str(pick(pick(v, ['associated_documents']) || {}, [which]));
  if (!p) return '';
  const m = p.match(/[?&]apn=((b\d{4}_\d{2})\/[^&]+)/);
  if (m) return `https://www.kslegislature.gov/${m[2]}/documents/view-leg/?apn=${m[1]}`;
  return p.startsWith('http') ? p : 'https://www.kslegislature.gov' + (p.startsWith('/') ? p : '/' + p);
}

/** One bill, trimmed to what a bill page and a robot need. */
function bill(r, biennium) {
  const hist = pick(r, ['history', 'actions']) || [];
  const h = (Array.isArray(hist) ? hist : []).map((x) => ({
    date: str(pick(x, ['session_date', 'date', 'action_date'])).slice(0, 10),
    chamber: str(pick(x, ['chamber'])),
    action: str(pick(x, ['status', 'action', 'text', 'description'])).slice(0, 300),
  })).filter((x) => x.date || x.action);
  h.sort((a, b) => b.date.localeCompare(a.date));
  const no = billNo(r);
  return {
    bill: no,
    title: str(pick(r, ['short_title', 'shorttitle', 'title'])).slice(0, 300),
    long_title: str(pick(r, ['long_title', 'longtitle'])).slice(0, 600),
    sponsors: str(pick(r, ['sponsor_names', 'original_sponsor', 'sponsors', 'sponsor'])).slice(0, 4000), // full list; the site shortens it
    status: str(pick(r, ['status', 'current_status', 'status_message'])).slice(0, 300) || (h[0] ? h[0].action : ''),
    last_action_date: h[0] ? h[0].date : str(pick(r, ['rev_date', 'last_action_date'])).slice(0, 10),
    history: h.slice(0, 12),
    state: str(pick(r, ['measure_state'])),
    text_url: fileUrl(lastVersion(r), 'document'),
    fiscal_note_url: fileUrl(lastVersion(r), 'fiscal_note'),
    link: no ? `https://www.kslegislature.gov/li/${biennium}/measures/${no.toLowerCase()}/` : '',
  };
}

function billsFile(biennium, list) {
  const seen = new Map();
  for (const b of list) if (b.bill && !seen.has(b.bill)) seen.set(b.bill, b);
  const bills = [...seen.values()].sort((a, b) => a.bill.localeCompare(b.bill, 'en', { numeric: true }));
  return {
    format: 'ks-bills/1',
    biennium,
    count: bills.length,
    source: 'https://www.kslegislature.gov/api/v1/ (Kansas Legislature, official)',
    note: 'Members still read the bill: open the link for the official text, fiscal note and history.',
    bills,
  };
}

/** One legislator, trimmed: id, name, chamber, district, party, links. Field names vary, so several are tried. */
function legislator(r, biennium) {
  const id = str(pick(r, ['kpid', 'KPID', 'id', 'slug']));
  const full = str(pick(r, ['full_name', 'fullname', 'FULLNAME', 'display_name', 'name']));
  const last = str(pick(r, ['last_name', 'lastname', 'LASTNAME'])) || (full.includes(',') ? full.split(',')[0].trim() : full.split(' ').slice(-1)[0] || '');
  let chamber = str(pick(r, ['chamber', 'CHAMBER', 'body']));
  if (!chamber && /^sen_/.test(id)) chamber = 'Senate';
  if (!chamber && /^rep_/.test(id)) chamber = 'House';
  const district = str(pick(r, ['district', 'DISTRICT', 'district_number'])).replace(/\D/g, '');
  return {
    id,
    name: full,
    last,
    chamber: /sen/i.test(chamber) ? 'Senate' : /house|rep/i.test(chamber) ? 'House' : chamber,
    district,
    party: str(pick(r, ['party', 'PARTY'])),
    email: str(pick(r, ['email', 'EMAIL'])),
    phone: str(pick(r, ['phone', 'office_phone', 'capitol_phone', 'PHONE'])),
    link: id ? `https://www.kslegislature.gov/li/${biennium}/members/${id}/` : '',
  };
}

module.exports = { legislator, lastVersion, fileUrl, pick, str, newestBiennium, rows, billNo, bill, billsFile };
