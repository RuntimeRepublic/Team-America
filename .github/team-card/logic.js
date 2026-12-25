'use strict';

// Builds data/team.json for the website's Teams button (TA-CWC-011).
// Counts only: no usernames, call signs or personal data (DATA-RULES.md).

const OUT_PATH = 'data/team.json';
const SEAT_CAP = 13;

function roleOf(text) {
  const m = /^Role:\s*(.+)$/im.exec(text || '');
  return m ? m[1].trim().toLowerCase() : 'member';
}

function seats(memberFiles) {
  const people = memberFiles.filter((f) => /\.md$/i.test(f.name) && !/^readme\.md$/i.test(f.name));
  const roles = { admin: 0, co_lead: 0, member: 0 };
  for (const f of people) {
    const r = roleOf(f.text).replace(/[\s-]+/g, '_');
    if (r === 'admin') roles.admin += 1;
    else if (r === 'co_lead' || r === 'colead') roles.co_lead += 1;
    else roles.member += 1;
  }
  return { filled: people.length, cap: SEAT_CAP, open: Math.max(0, SEAT_CAP - people.length), roles };
}

function build({ memberFiles, issues, today }) {
  const open = issues.filter((i) => i.state === 'open' && !i.pull_request);
  const has = (i, l) => (i.labels || []).some((x) => (typeof x === 'string' ? x : x.name) === l);
  const vote = open.filter((i) => has(i, 'action-vote')).sort((a, b) => b.number - a.number)[0];
  const news = issues.filter((i) => has(i, 'news') && !i.pull_request).map((i) => i.created_at.slice(0, 10)).sort().pop() || null;
  return {
    format: 'team/1',
    team: 'Team America',
    level: 'federal',
    goal: 'Pass the FairTax (H.R. 25, and its new number in the 120th Congress) by April 15, 2028.',
    deadline: '2028-04-15',
    join: 'By invitation from an active team member.',
    seats: seats(memberFiles),
    this_week: {
      cards_waiting_second_check: open.filter((i) => has(i, 'action-card') && has(i, 'unverified')).length,
      letter_cards_open: open.filter((i) => has(i, 'letter-card')).length,
      vote: vote ? { issue: vote.number, title: vote.title, url: vote.html_url } : null
    },
    last_news: news,
    repo: 'https://github.com/RuntimeRepublic/Team-America',
    updated: today,
    rule: 'Counts only: no usernames, call signs or personal data. Built automatically; do not edit by hand.'
  };
}

module.exports = { OUT_PATH, SEAT_CAP, build, roleOf, seats };
