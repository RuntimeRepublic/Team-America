'use strict';

// Builds data/activity.json for the website's national team registry (TA-CWC-012).
// Holds GitHub usernames (already public in this repo) and public issue titles and links.
// It never holds call signs: the website turns usernames into call signs, and shows them
// only to signed-in members.

const OUT_PATH = 'data/activity.json';
const DAYS = 90;
const MAX_EVENTS = 40;

const TYPES = [
  ['onboarding', 'Onboarding'],
  ['action-card', 'Action card'],
  ['letter-card', 'Letter card'],
  ['action-vote', 'Weekly vote'],
  ['news', 'Team news']
];

function labelNames(issue) {
  return (issue.labels || []).map((x) => (typeof x === 'string' ? x : x.name));
}

function typeOf(issue) {
  const names = labelNames(issue);
  for (const [label, text] of TYPES) if (names.includes(label)) return { type: label, text };
  return { type: 'other', text: 'Team issue' };
}

function onboardingOf(file) {
  const steps = [];
  const re = /^\s*-\s*\[( |x|X)\]\s*(?:\d+\.\s*)?(.+?)\s*$/gm;
  let m;
  while ((m = re.exec(file.text || ''))) steps.push({ done: m[1].toLowerCase() === 'x', step: m[2] });
  const login = file.name.replace(/\.md$/i, '');
  const joined = (/^Joined:\s*(\d{4}-\d{2}-\d{2})/im.exec(file.text || '') || [])[1] || null;
  const role = ((/^Role:\s*(.+)$/im.exec(file.text || '') || [])[1] || 'member').trim().toLowerCase();
  const done = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);
  return { login, role, joined, done, total: steps.length, next: next ? next.step : null };
}

function buildActivity({ memberFiles, issues, today, team = 'team-america' }) {
  const people = memberFiles.filter((f) => /\.md$/i.test(f.name) && !/^readme\.md$/i.test(f.name));
  const onboarding = people.map(onboardingOf).sort((a, b) => a.login.localeCompare(b.login));
  const cutoff = new Date(Date.parse(today + 'T00:00:00Z') - DAYS * 86400000).toISOString().slice(0, 10);
  const events = [];
  for (const p of onboarding) {
    if (p.joined && p.joined >= cutoff) events.push({ date: p.joined, login: p.login, type: 'joined', text: 'Joined the team', title: '', url: null });
  }
  for (const i of issues) {
    if (i.pull_request) continue;
    const t = typeOf(i);
    const login = i.user && i.user.login ? i.user.login : null;
    const opened = (i.created_at || '').slice(0, 10);
    if (opened && opened >= cutoff) events.push({ date: opened, login, type: t.type, text: t.text + ' opened', title: i.title || '', url: i.html_url || null });
    const closed = (i.closed_at || '').slice(0, 10);
    if (i.state === 'closed' && closed && closed >= cutoff) events.push({ date: closed, login: null, type: t.type, text: t.text + ' closed', title: i.title || '', url: i.html_url || null });
  }
  events.sort((a, b) => (b.date === a.date ? String(b.url).localeCompare(String(a.url)) : b.date.localeCompare(a.date)));
  const counts = {};
  for (const e of events) counts[e.type] = (counts[e.type] || 0) + 1;
  return {
    format: 'activity/1',
    team,
    days: DAYS,
    onboarding,
    counts,
    events: events.slice(0, MAX_EVENTS),
    updated: today,
    rule: 'GitHub usernames and public issue links only; no call signs, names or personal data. Built automatically; do not edit by hand.'
  };
}

module.exports = { OUT_PATH, DAYS, MAX_EVENTS, buildActivity, onboardingOf, typeOf };
