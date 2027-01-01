'use strict';
// Office updates: a team member files an "Office update" issue (one field for one seat, with an official source).
// A different team member checks it and comments /verify. The bot then opens a pull request changing
// letters/officials.json, and the Human Engineer merges it. Pages on BlueprintLiberty.com update after merge.

const OFFICIALS_PATH = 'letters/officials.json';

const FIELDS = {
  'Official portrait': 'photo',
  'Official website': 'website',
  'Press release page': 'press',
  'Office phone': 'phones',
  'Committees (one per line, replaces the list)': 'committees',
  'Bioguide ID': 'bioguide',
  'Candidate for this seat': 'candidates',
  'Watch log event': 'watch',
  'FEC page': 'fec'
};

function normalize(t) { return (t || '').replace(/\r\n/g, '\n'); }

function field(body, label) {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = normalize(body).match(new RegExp(`^### ${escaped}[ \\t]*\\n+([\\s\\S]*?)(?=\\n### |\\n---\\n|(?![\\s\\S]))`, 'm'));
  if (!m) return '';
  const v = m[1].trim();
  return v === '_No response_' ? '' : v;
}

function hostOf(url) {
  try { const u = new URL(url); return u.protocol === 'https:' ? u.hostname.toLowerCase() : ''; } catch (e) { return ''; }
}
function onHost(url, hosts) {
  const h = hostOf(url);
  return !!h && hosts.some((ok) => h === ok || h.endsWith('.' + ok));
}
const OFFICIAL = ['house.gov', 'senate.gov', 'congress.gov'];

function validDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function parseUpdate(body) {
  const label = field(body, 'What to update');
  return {
    seat: field(body, 'Seat ID').toLowerCase(),
    label,
    key: FIELDS[label] || '',
    value: field(body, 'New value'),
    date: field(body, 'Date (candidates and events)'),
    source: field(body, 'Official source link'),
    callsign: field(body, 'Your call sign'),
    team: field(body, 'Your team'),
    githubLogin: (normalize(body).match(/^GitHub login: ([A-Za-z0-9-]{1,39})$/m) || [])[1] || '' // set when filed from BlueprintLiberty.com
  };
}

// Problems that stop an update from being verified. Empty list = OK.
function problems(u, officials) {
  const p = [];
  if (!/^[a-z]{2}-(\d{2}|al|sen-c[123])$/.test(u.seat)) p.push('Seat ID must look like ks-04, wy-al or ks-sen-c2.');
  else if (!(officials || []).some((o) => (o.id || '').toLowerCase() === u.seat)) p.push(`Seat ${u.seat} is not in ${OFFICIALS_PATH} yet. Ask the Human Engineer to add the seat first.`);
  if (!u.key) p.push('Pick what to update from the list.');
  if (!u.value) p.push('New value is missing.');
  if (!hostOf(u.source)) p.push('Official source link must be an https link.');
  if (!/^[A-Za-z0-9]{3,20}$/.test(u.callsign || '')) p.push('Your call sign: 3 to 20 letters and numbers. It is how we credit you.');
  if ((u.team || '').length > 60) p.push('Your team: 60 characters at most.');
  const v = u.value;
  switch (u.key) {
    case 'photo':
      if (!onHost(v, ['bioguide.congress.gov', 'house.gov', 'senate.gov']) || !/\.(jpe?g|png)$/i.test(new URL(v.startsWith('http') ? v : 'https://x/').pathname)) p.push('Portrait must be an https .jpg or .png link on bioguide.congress.gov, house.gov or senate.gov.');
      break;
    case 'website': case 'press':
      if (!onHost(v, ['house.gov', 'senate.gov'])) p.push('Website and press page must be https links on house.gov or senate.gov.');
      break;
    case 'phones':
      if (!/^[^:]{2,30}:\s*\(\d{3}\) \d{3}-\d{4}$/.test(v)) p.push('Phone must look like "Washington: (202) 225-0000".');
      break;
    case 'bioguide':
      if (!/^[A-Z]\d{6}$/.test(v)) p.push('Bioguide ID looks like E000298 (one capital letter, six digits).');
      break;
    case 'fec':
      if (!onHost(v, ['fec.gov'])) p.push('FEC page must be an https link on fec.gov.');
      break;
    case 'candidates':
      if (v.split('|').map((s) => s.trim()).filter(Boolean).length < 3) p.push('Candidate value must be "Name | Party | Status" (Status: Filed, Exploring, or Announced).');
      if (!validDate(u.date)) p.push('Candidates need the date they said it (YYYY-MM-DD).');
      break;
    case 'watch':
      if (!validDate(u.date)) p.push('Events need a date (YYYY-MM-DD).');
      break;
    default:
  }
  // Where the source must be official (everything but candidates, who may be sourced from FEC, their own statement or news).
  if (u.key && u.key !== 'candidates' && u.source && !onHost(u.source, OFFICIAL.concat(['fec.gov', 'bioguide.congress.gov']))) {
    p.push('Source must be an official site: house.gov, senate.gov, congress.gov (or fec.gov for the FEC page).');
  }
  return p;
}

// The officials file with this update applied (a new object; the input is not changed).
function apply(data, u, today, verifier, checkerCs) {
  const d = JSON.parse(JSON.stringify(data));
  const o = d.officials.find((x) => (x.id || '').toLowerCase() === u.seat);
  const v = u.value.trim();
  switch (u.key) {
    case 'phones': {
      const [label, number] = v.split(/:\s*/);
      o.phones = (o.phones || []).filter((p) => p.label !== label).concat([{ label, number }]);
      break;
    }
    case 'committees':
      o.committees = v.split('\n').map((s) => s.replace(/^[-*\s]+/, '').trim()).filter(Boolean);
      break;
    case 'candidates': {
      const [name, party, status] = v.split('|').map((s) => s.trim());
      o.candidates = (o.candidates || []).filter((c) => c.name !== name).concat([{ name, party, status, date: u.date, source: u.source }]);
      break;
    }
    case 'watch':
      o.watch = (o.watch || []).concat([{ date: u.date, what: v, source: u.source }]).sort((a, b) => (a.date < b.date ? -1 : 1));
      break;
    default:
      o[u.key] = v;
  }
  if (u.key === 'photo') o.photo_by = { member: u.callsign, team: (u.team || '').trim() || 'Team America', date: today, verified_by: /^[A-Za-z0-9-]{1,39}$/.test(verifier || '') ? verifier : null, checked_by: /^[A-Za-z0-9]{3,20}$/.test(checkerCs || '') ? checkerCs : null }; // credit the finder (James, 2027-01-01)
  o.checked = today;
  return d;
}

function canVerify({ commenter, author, filedFor, isMember }) {
  if (!commenter || !isMember) return { ok: false, why: 'Only team members can verify an office update.' };
  if (commenter.toLowerCase() === (author || '').toLowerCase() || (filedFor && commenter.toLowerCase() === filedFor.toLowerCase())) return { ok: false, why: 'A different team member must verify. You opened this update.' };
  return { ok: true };
}

// A verification posted by BlueprintLiberty.com's app for a signed-in team member ("Click here to verify").
const SITE_BOT = 'blueprint-liberty-bot[bot]';
function siteVerify(login, text) {
  if ((login || '').toLowerCase() !== SITE_BOT || !/^\/verify\b/i.test(text || '')) return null;
  const cs = (normalize(text).match(/^Verified on BlueprintLiberty\.com by ([A-Za-z0-9]{3,20})\.$/m) || [])[1];
  if (!cs) return null;
  const lg = (normalize(text).match(/^GitHub login: ([A-Za-z0-9-]{1,39})$/m) || [])[1] || '';
  return { callsign: cs, login: lg === 'none' ? '' : lg };
}

module.exports = { siteVerify, SITE_BOT, FIELDS, OFFICIALS_PATH, apply, canVerify, field, onHost, parseUpdate, problems, validDate };
