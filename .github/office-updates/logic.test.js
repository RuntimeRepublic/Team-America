'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const L = require('./logic.js');

const data = { format: 'officials/2', officials: [{ id: 'ks-04', name: 'Ron Estes', phones: [], committees: [], candidates: [], watch: [] }] };
function body(o) {
  const f = Object.assign({ 'Seat ID': 'ks-04', 'What to update': 'Official portrait', 'New value': 'https://bioguide.congress.gov/photo/abc.jpg', 'Date (candidates and events)': '_No response_', 'Official source link': 'https://bioguide.congress.gov/search/bio/E000298', 'Your call sign': 'Longbow' }, o);
  return Object.keys(f).map((k) => `### ${k}\r\n\r\n${f[k]}`).join('\r\n\r\n');
}
const u = (o) => L.parseUpdate(body(o));

test('portrait update passes and applies', () => {
  assert.deepEqual(L.problems(u(), data.officials), []);
  const d = L.apply(data, u(), '2027-01-01');
  assert.equal(d.officials[0].photo, 'https://bioguide.congress.gov/photo/abc.jpg');
  assert.equal(d.officials[0].checked, '2027-01-01');
  assert.equal(data.officials[0].photo, undefined); // input unchanged
});
test('portrait must be an image on an official host', () => {
  assert.ok(L.problems(u({ 'New value': 'https://example.com/a.jpg' }), data.officials).length);
  assert.ok(L.problems(u({ 'New value': 'https://bioguide.congress.gov/search' }), data.officials).length);
  assert.ok(L.problems(u({ 'New value': 'http://bioguide.congress.gov/photo/a.jpg' }), data.officials).length);
});
test('unknown or bad seat is refused', () => {
  assert.ok(L.problems(u({ 'Seat ID': 'ks-03' }), data.officials)[0].includes('not in'));
  assert.ok(L.problems(u({ 'Seat ID': 'KS 4' }), data.officials)[0].includes('Seat ID'));
});
test('source must be official except for candidates', () => {
  assert.ok(L.problems(u({ 'Official source link': 'https://news.example.com/x' }), data.officials).length);
  const c = u({ 'What to update': 'Candidate for this seat', 'New value': 'Pat Doe | Sample Party | Exploring', 'Date (candidates and events)': '2026-12-01', 'Official source link': 'https://news.example.com/pat' });
  assert.deepEqual(L.problems(c, data.officials), []);
  assert.equal(L.apply(data, c, '2027-01-01').officials[0].candidates[0].status, 'Exploring');
});
test('candidate needs three parts and a date', () => {
  assert.ok(L.problems(u({ 'What to update': 'Candidate for this seat', 'New value': 'Pat Doe', 'Official source link': 'https://x.com/a' }), data.officials).length >= 2);
});
test('phone, committees, watch apply', () => {
  const ph = u({ 'What to update': 'Office phone', 'New value': 'Wichita: (316) 262-8992', 'Official source link': 'https://estes.house.gov/contact' });
  assert.deepEqual(L.problems(ph, data.officials), []);
  assert.deepEqual(L.apply(data, ph, 'x').officials[0].phones, [{ label: 'Wichita', number: '(316) 262-8992' }]);
  const cm = u({ 'What to update': 'Committees (one per line, replaces the list)', 'New value': '- Ways and Means\n- Budget', 'Official source link': 'https://estes.house.gov/biography/committees.htm' });
  assert.deepEqual(L.apply(data, cm, 'x').officials[0].committees, ['Ways and Means', 'Budget']);
  const w = u({ 'What to update': 'Watch log event', 'New value': 'Town hall, Wichita', 'Date (candidates and events)': '2027-01-10', 'Official source link': 'https://estes.house.gov/events' });
  assert.deepEqual(L.problems(w, data.officials), []);
  assert.equal(L.apply(data, w, 'x').officials[0].watch[0].what, 'Town hall, Wichita');
});
test('bad phone and bioguide are refused', () => {
  assert.ok(L.problems(u({ 'What to update': 'Office phone', 'New value': '555-1234', 'Official source link': 'https://estes.house.gov/' }), data.officials).length);
  assert.ok(L.problems(u({ 'What to update': 'Bioguide ID', 'New value': 'e298', 'Official source link': 'https://bioguide.congress.gov/x' }), data.officials).length);
});
test('verify needs a different member', () => {
  assert.equal(L.canVerify({ commenter: 'a', author: 'A', isMember: true }).ok, false);
  assert.equal(L.canVerify({ commenter: 'b', author: 'a', isMember: false }).ok, false);
  assert.equal(L.canVerify({ commenter: 'b', author: 'a', isMember: true }).ok, true);
});

test('portrait credit: the finder and team are recorded', () => {
  const data = { officials: [{ id: 'ks-sen-c3', phones: [] }] };
  const body = ['### Seat ID', 'ks-sen-c3', '### What to update', 'Official portrait', '### New value', 'https://bioguide.congress.gov/photo/abc.jpg', '### Official source link', 'https://bioguide.congress.gov/search/bio/M000934', '### Your call sign', 'Longbow', '### Your team', '_No response_'].join('\n\n');
  const u = L.parseUpdate(body);
  assert.deepEqual(L.problems(u, data.officials), []);
  assert.deepEqual(L.apply(data, u, '2027-01-01').officials[0].photo_by, { member: 'Longbow', team: 'Team America', date: '2027-01-01', verified_by: null, checked_by: null });
  assert.ok(L.problems(Object.assign({}, u, { callsign: '' }), data.officials).some((x) => /call sign/.test(x)));
});

test('portrait filed from the site: the filer cannot verify it, and the checker is credited', () => {
  const b = body({ 'Your team': 'Team America' }) + '\r\n\r\n---\r\nFiled on BlueprintLiberty.com for Longbow.\r\nGitHub login: jhodges07';
  const uu = L.parseUpdate(b);
  assert.equal(uu.githubLogin, 'jhodges07');
  assert.equal(L.canVerify({ commenter: 'jhodges07', author: 'site-bot', filedFor: uu.githubLogin, isMember: true }).ok, false);
  assert.equal(L.canVerify({ commenter: 'FAIRTaxFrank', author: 'site-bot', filedFor: uu.githubLogin, isMember: true }).ok, true);
  assert.equal(L.apply(data, uu, '2027-01-02', 'FAIRTaxFrank').officials[0].photo_by.verified_by, 'FAIRTaxFrank');
});

test('site verification: only the site app, with a call sign', () => {
  const t = '/verify\n\nVerified on BlueprintLiberty.com by NewGuy.\nGitHub login: none';
  assert.deepEqual(L.siteVerify('blueprint-liberty-bot[bot]', t), { callsign: 'NewGuy', login: '' });
  assert.equal(L.siteVerify('someone', t), null);
  assert.equal(L.siteVerify('blueprint-liberty-bot[bot]', 'hello'), null);
  assert.equal(L.apply(data, u(), '2027-01-02', '', 'NewGuy').officials[0].photo_by.checked_by, 'NewGuy');
});
