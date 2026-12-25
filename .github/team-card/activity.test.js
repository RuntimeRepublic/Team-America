'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const A = require('./activity.js');

const frank = { name: 'FAIRTaxFrank.md', text: '# FAIRTaxFrank\nRole: Member\nJoined: 2026-11-20\n\n- [x] 1. Read what Team America is\n- [x] 2. Signed in to GitHub\n- [ ] 8. Master plan started\n' };
const james = { name: 'jhodges07.md', text: '# jhodges07\n\nRole: admin\nJoined: 2026-11-15\n' };

test('onboarding: counts steps and finds the next one', () => {
  assert.deepEqual(A.onboardingOf(frank), { login: 'FAIRTaxFrank', role: 'member', joined: '2026-11-20', done: 2, total: 3, next: 'Master plan started' });
  assert.equal(A.onboardingOf(james).total, 0);
});

test('activity: joins, opened and closed issues, newest first; PRs and old items left out', () => {
  const issues = [
    { title: 'Card A', html_url: 'u/39', state: 'open', labels: [{ name: 'action-card' }], user: { login: 'jhodges07' }, created_at: '2026-12-24T01:00:00Z' },
    { title: 'Vote', html_url: 'u/42', state: 'closed', labels: ['action-vote'], user: { login: 'jhodges07' }, created_at: '2026-12-20T01:00:00Z', closed_at: '2026-12-23T01:00:00Z' },
    { title: 'PR', html_url: 'u/44', state: 'open', pull_request: {}, user: { login: 'x' }, created_at: '2026-12-24T01:00:00Z' },
    { title: 'Old', html_url: 'u/1', state: 'open', labels: [], user: { login: 'x' }, created_at: '2025-01-01T01:00:00Z' }
  ];
  const a = A.buildActivity({ memberFiles: [frank, james, { name: 'README.md', text: '' }], issues, today: '2026-12-24' });
  assert.equal(a.onboarding.length, 2);
  assert.deepEqual(a.events.map((e) => e.text), ['Action card opened', 'Weekly vote closed', 'Weekly vote opened', 'Joined the team', 'Joined the team']);
  assert.equal(a.events[1].login, null);
  assert.deepEqual(a.counts, { 'action-card': 1, 'action-vote': 2, joined: 2 });
  assert.ok(!JSON.stringify(a).includes('PR'));
});
