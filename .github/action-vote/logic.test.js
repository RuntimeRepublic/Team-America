'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const V = require('./logic.js');

test('closing Friday', () => {
  assert.equal(V.closingFriday('2026-12-26', 9), '2027-01-01'); // Saturday
  assert.equal(V.closingFriday('2027-01-01', 17), '2027-01-01'); // Friday before 6 PM
  assert.equal(V.closingFriday('2027-01-01', 18), '2027-01-08'); // Friday at 6 PM
});

test('closed at Friday 6 PM Central', () => {
  assert.equal(V.isClosed('2027-01-01', new Date('2027-01-01T23:59:00Z')), false); // 5:59 PM CST
  assert.equal(V.isClosed('2027-01-01', new Date('2027-01-02T00:00:00Z')), true); // 6:00 PM CST
});

test('title round trip', () => {
  assert.equal(V.closeDateFromTitle(V.title('2027-01-01')), '2027-01-01');
});

test('proposals', () => {
  assert.deepEqual(V.parseProposal('Action: Write Rep. X\r\nLink: https://congress.gov/x'), { action: 'Write Rep. X', link: 'https://congress.gov/x' });
  assert.equal(V.parseProposal('I like the first one'), null);
  assert.equal(V.parseProposal('Thoughts? Action: sneaky'), null);
});

test('tally: active members only, one vote each, top 3, tie flagged', () => {
  const active = (l) => ['amy', 'bob', 'cal', 'dee'].includes(l.toLowerCase());
  const p = [
    { id: 1, body: 'Action: A', voters: ['amy', 'bob', 'cal'] },
    { id: 2, body: 'Action: B', voters: ['amy', 'Amy', 'zed'] },
    { id: 3, body: 'Action: C', voters: ['bob', 'cal'] },
    { id: 4, body: 'Action: D', voters: ['dee'] },
    { id: 5, body: 'nice', voters: ['amy', 'bob', 'cal', 'dee'] },
    { id: 6, body: 'Action: E', voters: ['zed'] }
  ];
  const r = V.tally(p, active);
  assert.deepEqual(r.moves.map((m) => [m.action, m.votes, m.tie]), [['A', 3, false], ['C', 2, false], ['B', 1, true], ['D', 1, true]]);
  assert.equal(r.tie, true);
  const r2 = V.tally(p.slice(0, 3), active);
  assert.equal(r2.tie, false);
  assert.equal(r2.moves.length, 3);
});
