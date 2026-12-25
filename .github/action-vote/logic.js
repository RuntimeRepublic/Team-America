'use strict';

// Weekly "This week's actions" vote: one GitHub issue per week.
// Each proposal is a comment that starts with "Action:". Active members vote with a thumbs-up.
// The vote closes Friday 6 PM Central; the top items go to bills/fairtax/actions.json.

const OUT_PATH = 'bills/fairtax/actions.json';
const LABEL = 'action-vote';
const TOP = 3;

function normalize(text) {
  return (text || '').replace(/\r\n/g, '\n');
}

// Chicago wall-clock parts for a Date.
function chicagoParts(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', hour12: false, weekday: 'short'
  }).formatToParts(now);
  const v = (t) => parts.find((p) => p.type === t).value;
  return { date: `${v('year')}-${v('month')}-${v('day')}`, hour: Number(v('hour')) % 24, weekday: v('weekday') };
}

function addDays(s, n) {
  const d = new Date(`${s}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// The Friday that closes the vote open on this Chicago date (same day if Friday before 6 PM).
function closingFriday(date, hour) {
  const dow = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 Sun .. 5 Fri
  let add = (5 - dow + 7) % 7;
  if (add === 0 && hour >= 18) add = 7;
  return addDays(date, add);
}

function isClosed(closeDate, now = new Date()) {
  const c = chicagoParts(now);
  if (c.date > closeDate) return true;
  return c.date === closeDate && c.hour >= 18;
}

function title(closeDate) {
  return `VOTE: This week's actions (closes Fri ${closeDate}, 6 PM Central)`;
}

function closeDateFromTitle(t) {
  const m = /closes Fri (\d{4}-\d{2}-\d{2})/.exec(t || '');
  return m ? m[1] : '';
}

const ISSUE_BODY = [
  'Vote on what goes in the website\'s **Action** section next week ("Your move this week").',
  '',
  '**Propose** an action: add a comment that starts with `Action:` (one action per comment). Add a line `Link: https://...` if it helps.',
  'Examples: a letter to send, an office to call, a hearing to attend, a card waiting for a second check.',
  '',
  '**Vote:** give a thumbs-up (\uD83D\uDC4D) to each proposal you support. Only **active team members** count, one vote per person per proposal.',
  '',
  'The vote closes **Friday at 6 PM Central**. The top 3 become next week\'s moves. Ties are decided by the team\'s co-leads.',
  '',
  'FairTax only for now. No personal data (see DATA-RULES.md).'
].join('\n');

function parseProposal(body) {
  const text = normalize(body).trim();
  const m = /^action:\s*(.+)$/im.exec(text);
  if (!m || text.toLowerCase().indexOf('action:') !== 0) return null;
  const l = /^link:\s*(https:\/\/\S+)\s*$/im.exec(text);
  const action = m[1].trim().replace(/\s+/g, ' ').slice(0, 280);
  if (!action) return null;
  return { action, link: l ? l[1] : '' };
}

// proposals: [{ id, author, body, voters: [logins] }] ; isActive(login) -> bool
function tally(proposals, isActive) {
  const rows = [];
  proposals.forEach((p) => {
    const parsed = parseProposal(p.body);
    if (!parsed) return;
    const seen = new Set();
    p.voters.forEach((v) => { if (isActive(v)) seen.add(v.toLowerCase()); });
    rows.push({ action: parsed.action, link: parsed.link, votes: seen.size, comment: p.id });
  });
  rows.sort((a, b) => b.votes - a.votes || a.comment - b.comment);
  const withVotes = rows.filter((r) => r.votes > 0);
  if (withVotes.length <= TOP) return { moves: withVotes.map((r) => Object.assign({ tie: false }, r)), tie: false };
  const cut = withVotes[TOP - 1].votes;
  const above = withVotes.filter((r) => r.votes > cut);
  const atCut = withVotes.filter((r) => r.votes === cut);
  const tie = above.length + atCut.length > TOP;
  return {
    moves: above.concat(atCut).map((r) => Object.assign({ tie: tie && r.votes === cut }, r)),
    tie
  };
}

function output({ closeDate, issue, result, today }) {
  return {
    format: 'actions/1',
    bill: 'FairTax',
    week_of: addDays(closeDate, 2),
    vote_closed: `${closeDate} 18:00 America/Chicago`,
    vote_issue: issue,
    updated: today,
    rule: 'Your move this week: the top 3 proposals by active members\' thumbs-up votes in the weekly vote issue. Ties at third place are decided by the team\'s co-leads. Built automatically; do not edit by hand.',
    tie_needs_co_leads: result.tie,
    moves: result.moves
  };
}

function resultComment(result) {
  if (!result.moves.length) return 'The vote is closed. No proposal got a vote from an active member, so next week\'s Action section keeps last week\'s moves.';
  const lines = result.moves.map((m, i) => `${i + 1}. ${m.action} (${m.votes} vote${m.votes === 1 ? '' : 's'})${m.tie ? ' **tie**' : ''}`);
  return ['The vote is closed. Next week\'s moves:', '', ...lines, '', result.tie ? 'There is a tie at third place. Co-leads: please pick, then edit bills/fairtax/actions.json by pull request.' : 'These are now in bills/fairtax/actions.json for the website.'].join('\n');
}

module.exports = { ISSUE_BODY, LABEL, OUT_PATH, TOP, addDays, chicagoParts, closeDateFromTitle, closingFriday, isClosed, output, parseProposal, resultComment, tally, title };
