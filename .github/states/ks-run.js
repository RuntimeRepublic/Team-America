'use strict';
// Daily: every Kansas bill in the newest biennium, from the official Kansas Legislature API.
// No key needed (30 requests a minute); KS_LEG_API_KEY raises it to 300 if it is ever added as a secret.
const fs = require('node:fs');
const path = require('node:path');
const L = require('./ks-logic.js');

const ROOT = process.env.GITHUB_WORKSPACE || path.resolve(__dirname, '..', '..');
const KEY = process.env.KS_LEG_API_KEY || '';
const BASE = 'https://www.kslegislature.gov/api/v1/';

async function get(p) {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(p.startsWith('http') ? p : BASE + p, { headers: { Accept: 'application/json', ...(KEY ? { Authorization: `Api-Key ${KEY}` } : {}) } });
    if (r.ok) return r.json();
    if (r.status === 404) return null;
    if (r.status === 429 || r.status >= 500) { const wait = Number(r.headers.get('retry-after')) || 10 * (i + 1); await new Promise((res) => setTimeout(res, wait * 1000)); continue; }
    throw new Error(`Kansas API ${r.status} for ${p.split('?')[0]}`);
  }
  throw new Error(`Kansas API kept failing for ${p.split('?')[0]}`);
}

(async () => {
  const bien = L.newestBiennium(await get('biennia/'));
  console.log(`Biennium ${bien}`);
  const all = [];
  let sample = null;
  let url = `bill_status/?biennium=${bien}&limit=1000`;
  for (let page = 0; url && page < 30; page++) {
    const ans = await get(url);
    if (!ans) break;
    const rs = L.rows(ans);
    if (!sample && rs[0]) sample = rs[0];
    for (const r of rs) all.push(L.bill(r, bien));
    url = ans.next || '';
    await new Promise((res) => setTimeout(res, 2500)); // stay well under 30 a minute
  }
  const dir = path.join(ROOT, 'data', 'states', 'ks');
  fs.mkdirSync(dir, { recursive: true });
  const file = L.billsFile(bien, all);
  const out = path.join(dir, 'bills.json');
  let old = null; try { old = JSON.parse(fs.readFileSync(out, 'utf8')); delete old.checked; } catch { /* first run */ }
  if (JSON.stringify(old) !== JSON.stringify(file)) { fs.writeFileSync(out, JSON.stringify({ ...file, checked: new Date().toISOString() }, null, 1) + '\n'); console.log(`bills.json: ${file.count} bills`); }
  else console.log('bills.json: no change');
  if (sample) fs.writeFileSync(path.join(dir, 'sample.json'), JSON.stringify(sample, null, 2) + '\n');

  // Legislators (2027-01-01: every bill sponsor links to a legislator page on BlueprintLiberty.com).
  const people = [];
  let lsample = null;
  let lurl = `legislators/?biennium=${bien}&limit=1000`;
  for (let page = 0; lurl && page < 5; page++) {
    const ans = await get(lurl);
    if (!ans) break;
    const rs = L.rows(ans);
    if (!lsample && rs[0]) lsample = rs[0];
    for (const r of rs) { const p = L.legislator(r, bien); if (p.id && p.name) people.push(p); }
    lurl = ans.next || '';
    await new Promise((res) => setTimeout(res, 2500));
  }
  if (people.length) {
    people.sort((a, b) => a.chamber.localeCompare(b.chamber) || Number(a.district) - Number(b.district));
    const lf = { format: 'ks-legislators/1', biennium: bien, count: people.length, source: 'https://www.kslegislature.gov/api/v1/legislators/ (Kansas Legislature, official)', legislators: people };
    const lout = path.join(dir, 'legislators.json');
    let lold = null; try { lold = JSON.parse(fs.readFileSync(lout, 'utf8')); delete lold.checked; } catch { /* first run */ }
    if (JSON.stringify(lold) !== JSON.stringify(lf)) { fs.writeFileSync(lout, JSON.stringify({ ...lf, checked: new Date().toISOString() }, null, 1) + '\n'); console.log(`legislators.json: ${people.length}`); }
    else console.log('legislators.json: no change');
  }
  if (lsample) fs.writeFileSync(path.join(dir, 'legislator-sample.json'), JSON.stringify(lsample, null, 2) + '\n');
})().catch((e) => { console.error(e.message); process.exit(1); });
