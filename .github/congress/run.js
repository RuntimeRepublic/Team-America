'use strict';
// Daily: pull each watched office's sponsored and cosponsored bills from api.congress.gov.
// The key comes only from the CONGRESS_API_KEY secret and is sent as a header, never in a URL or a file.
const fs = require('node:fs');
const path = require('node:path');
const logic = require('./logic.js');

const KEY = process.env.CONGRESS_API_KEY || '';
const ROOT = process.env.GITHUB_WORKSPACE || path.resolve(__dirname, '..', '..');
const DAYS = 7;
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });

async function get(p) {
  const url = `https://api.congress.gov/v3/${p}${p.includes('?') ? '&' : '?'}format=json`;
  for (let i = 0; i < 3; i++) {
    const r = await fetch(url, { headers: { 'X-Api-Key': KEY, Accept: 'application/json' } });
    if (r.ok) return r.json();
    if (r.status === 404) return null;
    if (r.status < 500 && r.status !== 429) throw new Error(`Congress.gov API ${r.status} for ${p.split('?')[0]}`);
    await new Promise((res) => setTimeout(res, 5000 * (i + 1)));
  }
  throw new Error(`Congress.gov API kept failing for ${p.split('?')[0]}`);
}

function sameExceptChecked(file, obj) {
  try { const old = JSON.parse(fs.readFileSync(file, 'utf8')); delete old.checked; return JSON.stringify(old) === JSON.stringify(obj); } catch { return false; }
}

function write(name, obj) {
  const file = path.join(ROOT, 'data', 'congress', name);
  if (sameExceptChecked(file, obj)) { console.log(`${name}: no change`); return; }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ ...obj, checked: new Date().toISOString() }, null, 2) + '\n');
  console.log(`${name}: updated`);
}

async function hr25() {
  // H.R. 25 is refiled each Congress; read the newest one that exists.
  for (const c of [120, 119]) {
    const b = await get(`bill/${c}/hr/25`);
    if (!b || !b.bill) continue;
    const a = await get(`bill/${c}/hr/25/actions?limit=10`);
    const cos = await get(`bill/${c}/hr/25/cosponsors?limit=250`);
    return {
      format: 'congress-bill/1', bill: 'H.R. 25', congress: c,
      title: b.bill.title || '', introduced: b.bill.introducedDate || '',
      sponsor: ((b.bill.sponsors || [])[0] || {}).fullName || '',
      cosponsors: (cos && cos.pagination && cos.pagination.count) || 0,
      sponsor_bioguide: ((b.bill.sponsors || [])[0] || {}).bioguideId || '',
      cosponsor_list: logic.cosponsorList((cos && cos.cosponsors) || []),
      latest_action_date: (b.bill.latestAction || {}).actionDate || '',
      latest_action: (b.bill.latestAction || {}).text || '',
      actions: ((a && a.actions) || []).map((x) => ({ date: x.actionDate, text: String(x.text || '').slice(0, 300) })),
      link: logic.webUrl(c, 'HR', 25),
    };
  }
  return { format: 'congress-bill/1', bill: 'H.R. 25', congress: 120, note: 'Not filed in the 120th Congress yet.' };
}

(async () => {
  if (!KEY) { console.error('CONGRESS_API_KEY secret is missing.'); process.exit(1); }
  const officials = JSON.parse(fs.readFileSync(path.join(ROOT, 'letters', 'officials.json'), 'utf8')).officials;
  const list = logic.watched(officials);
  console.log(`Watching ${list.length} offices with a bioguide id; window ${logic.daysAgo(today, DAYS)} to ${today}.`);
  for (const o of list) {
    const s = await get(`member/${o.bioguide}/sponsored-legislation?limit=100`);
    const c = await get(`member/${o.bioguide}/cosponsored-legislation?limit=100`);
    if (!s && !c) { console.error(`${o.id}: bioguide ${o.bioguide} not found`); process.exitCode = 1; continue; }
    write(`${o.id}.json`, logic.officeFile(o, today, DAYS, (s && s.sponsoredLegislation) || [], (c && c.cosponsoredLegislation) || []));
  }
  write('hr-25.json', await hr25());
})().catch((e) => { console.error(e.message); process.exit(1); });
