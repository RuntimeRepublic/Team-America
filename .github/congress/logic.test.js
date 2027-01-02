'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const c = require('./logic.js');

test('ordinal and web links', () => {
  assert.equal(c.ordinal(119), '119th');
  assert.equal(c.ordinal(121), '121st');
  assert.equal(c.ordinal(112), '112th');
  assert.equal(c.webUrl(120, 'hr', 25), 'https://www.congress.gov/bill/120th-congress/house-bill/25');
  assert.equal(c.webUrl(119, 'SJRES', 4), 'https://www.congress.gov/bill/119th-congress/senate-joint-resolution/4');
  assert.equal(c.webUrl(119, 'XYZ', 4), '');
});

test('recent keeps new bills and new actions in the window, newest first', () => {
  const list = [
    { congress: 119, type: 'HR', number: '1', title: 'Old', introducedDate: '2026-03-01', latestAction: { actionDate: '2026-04-01', text: 'Referred' } },
    { congress: 119, type: 'HR', number: '2', title: 'New bill', introducedDate: '2026-12-30', latestAction: { actionDate: '2026-12-30', text: 'Introduced' } },
    { congress: 119, type: 'S', number: '3', title: 'Moved', introducedDate: '2026-02-01', latestAction: { actionDate: '2026-12-31', text: 'Passed Senate' } },
    { congress: 119, amendmentNumber: '9', introducedDate: '2026-12-31' },
  ];
  const r = c.recent(list, '2027-01-01', 7);
  assert.deepEqual(r.map((x) => x.bill), ['S. 3', 'H.R. 2']);
  assert.equal(r[0].why, 'new action');
  assert.equal(r[1].why, 'introduced');
  assert.equal(r[1].link, 'https://www.congress.gov/bill/119th-congress/house-bill/2');
});

test('window start is 7 days back', () => {
  assert.equal(c.daysAgo('2027-01-01', 7), '2026-12-25');
});

test('only offices with a bioguide id are watched', () => {
  const w = c.watched([{ id: 'ks-04', bioguide: 'E000298' }, { id: 'x', bioguide: '' }, { id: 'y' }, { id: 'z', bioguide: 'bad' }]);
  assert.deepEqual(w.map((o) => o.id), ['ks-04']);
});

test('office file shape', () => {
  const f = c.officeFile({ id: 'ks-04', title: 'Rep.', name: 'Ron Estes', bioguide: 'E000298' }, '2027-01-01', 7, [], []);
  assert.equal(f.name, 'Rep. Ron Estes');
  assert.equal(f.source, 'https://www.congress.gov/member/E000298');
  assert.equal(f.window_from, '2026-12-25');
  assert.deepEqual(f.sponsored, []);
  assert.equal('checked' in f, false);
});

test('cosponsor list: newest first, keeps withdrawn date', () => {
  const l = c.cosponsorList([
    { bioguideId: 'A000001', fullName: 'Rep. A [R-TX-1]', party: 'R', state: 'TX', district: 1, sponsorshipDate: '2025-02-01' },
    { bioguideId: 'B000002', fullName: 'Rep. B [R-GA-9]', party: 'R', state: 'GA', district: 9, sponsorshipDate: '2025-06-10', sponsorshipWithdrawnDate: '2025-07-01' },
    { fullName: 'no id' },
  ]);
  assert.deepEqual(l.map((x) => x.bioguide), ['B000002', 'A000001']);
  assert.equal(l[0].withdrawn, '2025-07-01');
  assert.equal(l[1].district, '1');
});
