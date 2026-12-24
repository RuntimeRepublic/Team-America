'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const L = require('./logic.js');

function body(o) {
  const f = Object.assign({
    Official: 'SAMPLE Rep. A', Office: 'U.S. House', 'District or state': 'XX-1',
    Action: 'House - signed a discharge petition', Bill: 'H.R. 25', 'Date of action': '2027-02-01',
    Link: 'https://clerk.house.gov/DischargePetition/2027020101',
    'Where found': 'Official record (Clerk, senate.gov, Congress.gov, Congressional Record, GovInfo)',
    'Opened by': 'Team member'
  }, o);
  return Object.keys(f).map((k) => `### ${k}\r\n\r\n${f[k]}`).join('\r\n\r\n');
}

test('parses a card', () => {
  const c = L.parseCard(body());
  assert.equal(c.action, 'discharge-sign');
  assert.equal(c.effect, 'onboard');
  assert.equal(c.sample, true);
  assert.equal(c.office, 'house');
  assert.equal(c.lead, false);
});

test('record links and leads', () => {
  assert.equal(L.isRecordLink('https://clerk.house.gov/Votes/2027123'), true);
  assert.equal(L.isRecordLink('https://www.congress.gov/bill/120th-congress/house-bill/25'), true);
  assert.equal(L.isRecordLink('https://estes.house.gov/news/x'), false);
  assert.equal(L.isRecordLink('http://clerk.house.gov/x'), false);
  assert.deepEqual(L.problems(L.parseCard(body({ Link: 'https://estes.house.gov/news/x' })), '2027-02-02').length, 1);
  const lead = L.parseCard(body({ Link: 'https://estes.house.gov/news/x', 'Where found': 'Lead only (newsletter or press release on the official\'s site)' }));
  assert.deepEqual(L.problems(lead, '2027-02-02'), []);
  assert.equal(L.problems(L.parseCard(body({ Link: 'https://example.com/x', 'Where found': 'Lead only (newsletter or press release on the official\'s site)' })), '2027-02-02').length, 1);
});

test('dates', () => {
  assert.equal(L.validDate('2027-02-30'), false);
  assert.equal(L.addDays('2027-02-25', 7), '2027-03-04');
  assert.equal(L.problems(L.parseCard(body({ 'Date of action': '2027-03-01' })), '2027-02-02')[0], 'Date is in the future.');
});

test('a different team member must verify', () => {
  assert.equal(L.canVerify({ commenter: 'bob', author: 'amy', isMember: true }).ok, true);
  assert.equal(L.canVerify({ commenter: 'Amy', author: 'amy', isMember: true }).ok, false);
  assert.equal(L.canVerify({ commenter: 'bob', author: 'amy', isMember: false }).ok, false);
});

test('build: verified, 7 days, removal ends it, opposition, claims, samples kept apart', () => {
  const cards = [
    { number: 1, verified: true, body: body() },
    { number: 2, verified: false, body: body({ Official: 'SAMPLE Rep. B', 'District or state': 'XX-2' }) },
    { number: 3, verified: true, body: body({ Official: 'SAMPLE Rep. C', 'Date of action': '2027-01-20' }) },
    { number: 4, verified: true, body: body({ Official: 'SAMPLE Rep. D' }) },
    { number: 5, verified: true, body: body({ Official: 'SAMPLE Rep. D', Action: 'House - removed name from a discharge petition', 'Date of action': '2027-02-03' }) },
    { number: 6, verified: true, body: body({ Official: 'SAMPLE Sen. E', Office: 'U.S. Senate', 'District or state': 'XX', Action: 'Senate - objected to a unanimous consent request for a vote', Link: 'https://www.congress.gov/congressional-record/x' }) },
    { number: 7, verified: false, body: body({ Official: 'SAMPLE Rep. F', Link: 'https://f.house.gov/press', 'Where found': 'Lead only (newsletter or press release on the official\'s site)' }) },
    { number: 8, verified: true, body: body({ Official: 'Rep. Real', 'District or state': 'YY-1' }) }
  ];
  const out = L.build(cards, '2027-02-04');
  const s = out.sample;
  assert.deepEqual(s.on_board.map((e) => e.official), ['SAMPLE Rep. A']);
  assert.equal(s.on_board[0].until, '2027-02-08');
  assert.equal(s.counts.house.on_board, 1);
  assert.equal(s.counts.house.in_the_way, 434);
  assert.deepEqual(s.recorded_opposition.map((e) => e.official), ['SAMPLE Sen. E']);
  assert.deepEqual(s.claimed_not_in_record.map((e) => e.official), ['SAMPLE Rep. F']);
  assert.deepEqual(out.real.on_board.map((e) => e.official), ['Rep. Real']);
  assert.equal(out.real.counts.senate.in_the_way, 100);
});
