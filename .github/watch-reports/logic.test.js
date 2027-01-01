'use strict';
const test = require('node:test');
const assert = require('node:assert');
const L = require('./logic.js');

const body = [
  '### Office ID', '', 'KS-04', '', '### Report date', '', '2027-01-06', '', '### Your call sign', '', 'Longbow', '',
  '### Your AI', '', 'Claude', '', '### Items', '',
  '2027-01-05 | Rep. Estes posted a statement on the House rules package | https://estes.house.gov/media/press-releases | watch', '',
  '### Summary', '', 'One statement, no votes on H.R. 25.'
].join('\n');
const officials = [{ id: 'ks-04' }];

test('a good report parses and passes', () => {
  const r = L.parseReport(body);
  assert.strictEqual(r.office, 'ks-04');
  assert.strictEqual(r.items.length, 1);
  assert.deepStrictEqual(L.problems(r, officials), []);
});
test('a quiet day with no items passes', () => {
  const r = L.parseReport(body.replace(/### Items[\s\S]*?### Summary/, '### Items\n\n_No response_\n\n### Summary'));
  assert.strictEqual(r.items.length, 0);
  assert.deepStrictEqual(L.problems(r, officials), []);
});
test('non-.gov links, bad signals and personal data are refused', () => {
  const r = L.parseReport(body.replace('https://estes.house.gov/media/press-releases | watch', 'https://example.com/x | maybe'));
  const p = L.problems(r, officials);
  assert.ok(p.some((x) => x.includes('.gov')));
  assert.ok(p.some((x) => x.includes('signal')));
  const r2 = L.parseReport(body.replace('One statement', 'Call me at (316) 555-1212'));
  assert.ok(L.problems(r2, officials).some((x) => x.includes('personal')));
});
test('an office without a page is refused, the White House is allowed', () => {
  assert.ok(L.problems(L.parseReport(body.replace('KS-04', 'ks-03')), officials).some((x) => x.includes('no Office Holder page')));
  assert.deepStrictEqual(L.problems(L.parseReport(body.replace('KS-04', 'us-president')), officials), []);
});
test('paths use the Monday of the week and one duty per member per office', () => {
  const r = L.parseReport(body);
  assert.strictEqual(L.monday('2027-01-06'), '2027-01-04');
  assert.strictEqual(L.reportPath(r), 'watch/reports/2027-01-04-team-america-ks-04-longbow.json');
  assert.strictEqual(L.dutyPath(r), 'watch/duties/team-america-ks-04-longbow.json');
  const d = L.newDuty(r, ['https://estes.house.gov/media/press-releases']);
  assert.strictEqual(d.scope, 'office');
  assert.strictEqual(d.watches, 'US-house');
});
test('merging adds new items once and keeps the week', () => {
  const r = L.parseReport(body);
  const a = L.merge(null, r, 'Claude');
  const b = L.merge(a, r, 'Claude');
  assert.strictEqual(b.items.length, 1);
  assert.strictEqual(b.week, '2027-01-04');
  assert.strictEqual(b.checked_by, null);
});
test('you cannot verify your own report, even one filed from the website', () => {
  assert.ok(!L.canVerify({ commenter: 'jhodges07', author: 'jhodges07', isMember: true }).ok);
  assert.ok(!L.canVerify({ commenter: 'jhodges07', author: 'blueprint-bot[bot]', filedFor: 'jhodges07', isMember: true }).ok);
  assert.ok(L.canVerify({ commenter: 'FAIRTaxFrank', author: 'blueprint-bot[bot]', filedFor: 'jhodges07', isMember: true }).ok);
  assert.ok(!L.canVerify({ commenter: 'stranger', author: 'x', isMember: false }).ok);
});

test('robot cadence: the member picks weekly or daily (weekly when not given)', () => {
  const base = ['### Office ID', 'ks-04', '### Report date', '2027-01-04', '### Your call sign', 'Longbow', '### Your AI', 'Claude', '### Items', '_No response_', '### Summary', 'No change.'];
  assert.equal(L.parseReport(base.join('\n\n')).cadence, 'weekly');
  const d = L.parseReport(base.concat(['### How often your robot runs', 'Daily']).join('\n\n'));
  assert.equal(d.cadence, 'daily');
  assert.equal(L.newDuty(d, []).cadence, 'daily');
});

test('site-filed report: the footer after --- is not part of the Summary', () => {
  const b = ['### Office ID', 'ks-sen-c3', '### Report date', '2027-01-01', '### Your call sign', 'Longbow', '### Your AI', 'Claude', '### Items', '_No response_', '### Summary', 'No FairTax change.'].join('\n\n') + '\n\n---\nFiled on BlueprintLiberty.com for Longbow.\nGitHub login: jhodges07\nA **different** team member: open each link, then comment `/verify`.';
  const r = L.parseReport(b);
  assert.equal(r.summary, 'No FairTax change.');
  assert.equal(r.githubLogin, 'jhodges07');
});
