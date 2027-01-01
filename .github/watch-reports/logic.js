'use strict';
// Watch reports: a member's robot checks one office a day and files a "Watch report" issue (on GitHub, or from
// BlueprintLiberty.com, which files the same issue for members without GitHub). A different member checks the links
// and comments /verify. The bot then opens a pull request that adds the items to that week's report file
// (watch/reports/<Monday>-<duty id>.json, watch-report/1) and, the first time, creates the member's office duty
// (watch/duties/<duty id>.json, watch-duty/1, scope "office"). The Human Engineer merges it.
// Standard: Team-Registry watch/SPEC.md. Coverage (5 for a member of Congress, 10 for the White House) is counted
// on the Office Holder page from active duties with a report in the last 7 days.

const TEAM = 'team-america';
const GOAL = 'H.R. 25 (FairTax) passed by 2028-04-15';
const SIGNALS = ['progress', 'setback', 'watch', 'action'];
const AIS = { claude: 'claude', chatgpt: 'chatgpt', grok: 'grok', gemini: 'gemini', copilot: 'copilot', other: 'other' };
const OFFICE = /^(us-president|[a-z]{2}-(\d{2}|al|sen-c[123]))$/;
const CALLSIGN = /^[A-Za-z0-9]{3,20}$/;
const PERSONAL = [/[^@\s/]+@[^@\s]+\.[a-z]{2,}/i, /\(?\b\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/, /\b\d{2,6}\s+[NSEW]?\.?\s*[A-Za-z]+\s+(st|street|ave|avenue|rd|road|dr|drive|ct|court|ln|lane|blvd)\b/i];

function normalize(t) { return (t || '').replace(/\r\n/g, '\n'); }
function field(body, label) {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = normalize(body).match(new RegExp(`^### ${escaped}[ \\t]*\\n+([\\s\\S]*?)(?=\\n### |\\n---\\n|(?![\\s\\S]))`, 'm'));
  if (!m) return '';
  const v = m[1].trim();
  return v === '_No response_' ? '' : v;
}
function validDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
function monday(s) {
  const d = new Date(`${s}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
function gov(url) {
  try { const u = new URL(url); return u.protocol === 'https:' && /(^|\.)gov$/i.test(u.hostname); } catch (e) { return false; }
}

function parseReport(body) {
  const items = field(body, 'Items').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const p = l.split('|').map((s) => s.trim());
    return { date: p[0] || '', what: p[1] || '', source: p[2] || '', signal: (p[3] || '').toLowerCase(), unverified: /^unverified$/i.test(p[4] || '') };
  });
  return {
    office: field(body, 'Office ID').toLowerCase(),
    date: field(body, 'Report date'),
    callsign: field(body, 'Your call sign'),
    ai: AIS[field(body, 'Your AI').toLowerCase()] || 'other',
    cadence: /^daily$/i.test(field(body, 'How often your robot runs')) ? 'daily' : 'weekly', // the member's choice (James, 2027-01-01)
    items,
    summary: field(body, 'Summary'),
    githubLogin: (normalize(body).match(/^GitHub login: ([A-Za-z0-9-]{1,39})$/m) || [])[1] || ''
  };
}

function problems(r, officials) {
  const p = [];
  if (!OFFICE.test(r.office)) p.push('Office ID must look like ks-04, wy-al, ks-sen-c2 or us-president.');
  else if (r.office !== 'us-president' && !(officials || []).some((o) => (o.id || '').toLowerCase() === r.office)) p.push(`Office ${r.office} has no Office Holder page yet. Ask the Human Engineer to add the seat first.`);
  if (!validDate(r.date)) p.push('Report date must be YYYY-MM-DD.');
  if (!CALLSIGN.test(r.callsign)) p.push('Call sign: 3 to 20 letters and numbers.');
  if (!r.summary || r.summary.length > 200) p.push('Summary is required, 200 characters at most.');
  r.items.forEach((it, i) => {
    const n = `Item ${i + 1}`;
    if (!validDate(it.date)) p.push(`${n}: date YYYY-MM-DD first.`);
    if (!it.what || it.what.length > 240) p.push(`${n}: what happened, 240 characters at most.`);
    if (!gov(it.source)) p.push(`${n}: the link must be an official https .gov page.`);
    if (!SIGNALS.includes(it.signal)) p.push(`${n}: signal must be one of ${SIGNALS.join(', ')}.`);
  });
  const text = JSON.stringify([r.summary, r.items.map((i) => i.what)]);
  if (PERSONAL.some((re) => re.test(text))) p.push('It looks like it contains an email, phone number or street address. Remove personal data.');
  return p;
}

function dutyId(r) { return `${TEAM}-${r.office}-${r.callsign.toLowerCase()}`; }
function reportPath(r) { return `watch/reports/${monday(r.date)}-${dutyId(r)}.json`; }
function dutyPath(r) { return `watch/duties/${dutyId(r)}.json`; }

function newDuty(r, sources) {
  return {
    format: 'watch-duty/1', id: dutyId(r), team: TEAM, goal: GOAL, scope: 'office', target: { office: r.office },
    watches: r.office === 'us-president' ? 'US-president' : (/-sen-/.test(r.office) ? 'US-senate' : 'US-house'),
    status: 'active', human: r.callsign, backup: null, ai: { type: r.ai, mode: 'manual' }, cadence: r.cadence || 'weekly',
    sources: sources && sources.length ? sources : ['https://www.congress.gov/'], report_to: 'watch/reports/', newsletter: 'on-board', voted: null
  };
}

// The week's report with this day's items added (a new object). The summary becomes the latest day's line.
function merge(existing, r, aiName) {
  const rep = existing ? JSON.parse(JSON.stringify(existing)) : { format: 'watch-report/1', duty: dutyId(r), week: monday(r.date), by: '', items: [], summary: '', checked_by: null };
  rep.by = `${r.callsign} (AI: ${aiName})`;
  const seen = new Set(rep.items.map((i) => i.date + '|' + i.source + '|' + i.what));
  for (const it of r.items) {
    const k = it.date + '|' + it.source + '|' + it.what;
    if (!seen.has(k)) { rep.items.push(it); seen.add(k); }
  }
  rep.items.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  rep.summary = `${r.date}: ${r.summary}`.slice(0, 200);
  rep.last_day = r.date;
  return rep;
}

function canVerify({ commenter, author, filedFor, isMember }) {
  if (!commenter || !isMember) return { ok: false, why: 'Only team members can verify a watch report.' };
  if (commenter.toLowerCase() === (author || '').toLowerCase() || (filedFor && commenter.toLowerCase() === filedFor.toLowerCase())) return { ok: false, why: 'A different team member must verify. This is your report.' };
  return { ok: true };
}

module.exports = { TEAM, canVerify, dutyId, dutyPath, field, merge, monday, newDuty, parseReport, problems, reportPath };
