'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const T = require('./logic.js');

const files = [
  { name: 'jhodges07.md', text: '# jhodges07\n\nRole: admin\n' },
  { name: 'FAIRTaxFrank.md', text: '# FAIRTaxFrank\nRole: Member\n' },
  { name: 'README.md', text: 'about' }
];

test('seats: counts people, not names, and roles', () => {
  const s = T.seats(files);
  assert.deepEqual(s, { filled: 2, cap: 13, open: 11, roles: { admin: 1, co_lead: 0, member: 1 } });
});

test('build: this week from open issues; closed and PRs ignored', () => {
  const issues = [
    { number: 39, state: 'open', labels: [{ name: 'action-card' }, { name: 'unverified' }], created_at: '2026-12-24T01:00:00Z' },
    { number: 40, state: 'open', labels: ['action-card', 'unverified', 'claimed'], created_at: '2026-12-24T01:00:00Z' },
    { number: 30, state: 'closed', labels: ['action-card', 'unverified'], created_at: '2026-12-20T01:00:00Z' },
    { number: 41, state: 'open', pull_request: {}, labels: ['action-card', 'unverified'], created_at: '2026-12-24T01:00:00Z' },
    { number: 42, state: 'open', labels: ['action-vote'], title: 'This week\'s actions', html_url: 'https://github.com/x/42', created_at: '2026-12-24T02:00:00Z' },
    { number: 12, state: 'closed', labels: ['news'], created_at: '2026-12-19T15:00:00Z' },
    { number: 20, state: 'open', labels: ['letter-card'], created_at: '2026-12-21T15:00:00Z' }
  ];
  const d = T.build({ memberFiles: files, issues, today: '2026-12-25' });
  assert.equal(d.this_week.cards_waiting_second_check, 2);
  assert.equal(d.this_week.letter_cards_open, 1);
  assert.equal(d.this_week.vote.issue, 42);
  assert.equal(d.last_news, '2026-12-19');
  assert.equal(d.seats.filled, 2);
  assert.ok(!JSON.stringify(d).includes('jhodges07'));
  assert.ok(!JSON.stringify(d).includes('FAIRTaxFrank'));
});
