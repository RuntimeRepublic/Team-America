'use strict';

// Action cards: one GitHub issue per action by one official.
// Verified cards are rebuilt into bills/fairtax/onboard.json for the website's two buttons.

const OUT_PATH = 'bills/fairtax/onboard.json';
const SAMPLE_PATH = 'bills/fairtax/onboard.sample.json';
const DAYS_ON_BOARD = 7;
const SEATS = { house: 435, senate: 100 };

// effect: onboard = moves toward a recorded vote; end = ends On board at once;
// oppose = recorded opposition (listed for 7 days, counts as In the way).
const ACTIONS = {
  'House - filed a discharge petition': { code: 'discharge-file', effect: 'onboard' },
  'House - signed a discharge petition': { code: 'discharge-sign', effect: 'onboard' },
  'House - removed name from a discharge petition': { code: 'discharge-remove', effect: 'end' },
  'House - demanded the yeas and nays': { code: 'yeas-nays-demand', effect: 'onboard' },
  'House - stood to support a yeas and nays demand': { code: 'yeas-nays-support', effect: 'onboard' },
  'House - demanded a recorded vote': { code: 'recorded-vote-demand', effect: 'onboard' },
  'House - stood to support a recorded vote demand': { code: 'recorded-vote-support', effect: 'onboard' },
  'House - made a motion that brings the bill to a floor vote': { code: 'floor-motion', effect: 'onboard' },
  'Senate - signed a cloture motion': { code: 'cloture-sign', effect: 'onboard' },
  'Senate - asked for or seconded the yeas and nays': { code: 'yeas-nays', effect: 'onboard' },
  'Senate - moved to proceed to the bill': { code: 'motion-to-proceed', effect: 'onboard' },
  'Senate - used Rule XIV to place the bill on the calendar': { code: 'rule-xiv', effect: 'onboard' },
  'Senate - asked unanimous consent for a vote': { code: 'uc-request', effect: 'onboard' },
  'Senate - objected to a unanimous consent request for a vote': { code: 'uc-objection', effect: 'oppose' }
};

// Hosts that count as the official record. Member pages (estes.house.gov, moran.senate.gov) are leads.
const RECORD_HOSTS = ['clerk.house.gov', 'congress.gov', 'www.congress.gov', 'govinfo.gov', 'www.govinfo.gov', 'senate.gov', 'www.senate.gov'];

function normalize(text) {
  return (text || '').replace(/\r\n/g, '\n');
}

function field(body, label) {
  const text = normalize(body);
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = text.match(new RegExp(`^### ${escaped}[ \\t]*\\n+([\\s\\S]*?)(?=\\n### |(?![\\s\\S]))`, 'm'));
  if (!match) return '';
  const value = match[1].trim();
  return value === '_No response_' ? '' : value;
}

function hostOf(link) {
  try {
    const u = new URL(link);
    if (u.protocol !== 'https:') return '';
    return u.hostname.toLowerCase();
  } catch (e) {
    return '';
  }
}

function isRecordLink(link) {
  return RECORD_HOSTS.includes(hostOf(link));
}

// A lead must come from an official .gov site.
function isGovLink(link) {
  const h = hostOf(link);
  return h === 'house.gov' || h === 'senate.gov' || h.endsWith('.house.gov') || h.endsWith('.senate.gov') || h.endsWith('.gov');
}

function validDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function addDays(s, n) {
  const d = new Date(`${s}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function parseCard(body) {
  const actionText = field(body, 'Action');
  const a = ACTIONS[actionText] || null;
  const official = field(body, 'Official');
  return {
    official,
    sample: /^sample\b/i.test(official),
    office: field(body, 'Office') === 'U.S. Senate' ? 'senate' : 'house',
    district: field(body, 'District or state'),
    actionText,
    action: a ? a.code : '',
    effect: a ? a.effect : '',
    bill: field(body, 'Bill'),
    date: field(body, 'Date of action'),
    link: field(body, 'Link'),
    lead: /^Lead only/.test(field(body, 'Where found')),
    openedBy: field(body, 'Opened by')
  };
}

// Problems that stop a card from being verified. Empty list = OK.
function problems(card, today) {
  const p = [];
  if (!card.official) p.push('Official is missing.');
  if (!card.action) p.push('Action is not one of the listed actions.');
  if (!validDate(card.date)) p.push('Date must be YYYY-MM-DD.');
  else if (today && card.date > today) p.push('Date is in the future.');
  if (card.lead) {
    if (!isGovLink(card.link)) p.push('A lead must link to the official\'s own .gov page.');
  } else if (!isRecordLink(card.link)) {
    p.push('The link is not the official record (clerk.house.gov, senate.gov, congress.gov or govinfo.gov). If it is a newsletter or press release, choose "Lead only".');
  }
  return p;
}

// Who may verify: a team member (members/<login>.md exists) who did not open the card.
function canVerify({ commenter, author, isMember }) {
  if (!commenter || !isMember) return { ok: false, why: 'Only team members can verify a card.' };
  if (commenter.toLowerCase() === (author || '').toLowerCase()) return { ok: false, why: 'A different team member must verify. You opened this card.' };
  return { ok: true };
}

function entry(card, issueNumber) {
  return {
    official: card.official,
    office: card.office,
    district: card.district,
    action: card.action,
    action_text: card.actionText.replace(/^(House|Senate) - /, ''),
    date: card.date,
    until: addDays(card.date, DAYS_ON_BOARD),
    link: card.link,
    card: issueNumber
  };
}

// cards: [{ number, body, verified }] ; today: 'YYYY-MM-DD'
function build(cards, today) {
  const parsed = cards.map((c) => ({ n: c.number, verified: !!c.verified, card: parseCard(c.body) }))
    .filter((x) => problems(x.card, today).length === 0);
  const key = (c) => `${c.office}|${c.official.toLowerCase()}|${c.bill.toLowerCase()}`;

  function section(list) {
    const onBoard = [];
    const opposed = [];
    const claimed = [];
    // latest "end" per official cancels earlier on-board actions
    const ended = {};
    list.filter((x) => x.verified && !x.card.lead && x.card.effect === 'end').forEach((x) => {
      const k = key(x.card);
      if (!ended[k] || x.card.date > ended[k]) ended[k] = x.card.date;
    });
    list.forEach((x) => {
      const c = x.card;
      const until = addDays(c.date, DAYS_ON_BOARD);
      if (until < today) return;
      if (c.lead) { claimed.push(entry(c, x.n)); return; }
      if (!x.verified) return;
      if (c.effect === 'onboard') {
        const e = ended[key(c)];
        if (e && e >= c.date) return;
        onBoard.push(entry(c, x.n));
      } else if (c.effect === 'oppose') {
        opposed.push(entry(c, x.n));
      }
    });
    const byDate = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.official.localeCompare(b.official));
    onBoard.sort(byDate); opposed.sort(byDate); claimed.sort(byDate);
    const count = (office) => new Set(onBoard.filter((e) => e.office === office).map((e) => e.official.toLowerCase())).size;
    const house = count('house');
    const senate = count('senate');
    return {
      counts: {
        house: { on_board: house, in_the_way: SEATS.house - house, seats: SEATS.house },
        senate: { on_board: senate, in_the_way: SEATS.senate - senate, seats: SEATS.senate }
      },
      on_board: onBoard,
      recorded_opposition: opposed,
      claimed_not_in_record: claimed
    };
  }

  const head = {
    format: 'onboard/1',
    bill: 'FairTax',
    updated: today,
    rule: 'On board: a verified action on the official record that moves the bill toward a recorded vote, listed for 7 days. In the way: every other member; doing nothing counts. Claims from newsletters or press releases are leads only. Built automatically from verified Action cards; do not edit by hand.'
  };
  return {
    real: Object.assign({}, head, section(parsed.filter((x) => !x.card.sample))),
    sample: Object.assign({}, head, { note: 'SAMPLE practice cards only. Not real officials.' }, section(parsed.filter((x) => x.card.sample)))
  };
}

module.exports = { ACTIONS, OUT_PATH, SAMPLE_PATH, DAYS_ON_BOARD, RECORD_HOSTS, addDays, build, canVerify, field, isGovLink, isRecordLink, parseCard, problems, validDate };
