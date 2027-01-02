'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const L = require('./ks-logic.js');

test('newest biennium', () => {
  assert.equal(L.newestBiennium({ results: [{ slug: 'b2023_24' }, { slug: 'b2027_28' }, { slug: 'b2025_26' }] }), 'b2027_28');
  assert.equal(L.newestBiennium(['b2025_26']), 'b2025_26');
  assert.equal(L.newestBiennium(null), 'b2025_26');
});

test('legacy v13 shape is read', () => {
  const b = L.bill({ BILLNO: 'SB 1', SHORTTITLE: 'Tax relief', SPONSOR_NAMES: ['Committee on Taxation'], HISTORY: [
    { session_date: '2027-01-14', chamber: 'Senate', status: 'Introduced' },
    { session_date: '2027-01-20', chamber: 'Senate', status: 'Hearing: Tuesday' },
  ] }, 'b2027_28');
  assert.equal(b.bill, 'SB1');
  assert.equal(b.title, 'Tax relief');
  assert.equal(b.sponsors, 'Committee on Taxation');
  assert.equal(b.last_action_date, '2027-01-20');
  assert.equal(b.status, 'Hearing: Tuesday');
  assert.equal(b.link, 'https://www.kslegislature.gov/li/b2027_28/measures/sb1/');
});

test('new shape, paging rows, duplicates dropped', () => {
  assert.equal(L.rows({ results: [1, 2] }).length, 2);
  assert.equal(L.rows({ content: [1] }).length, 1);
  const f = L.billsFile('b2027_28', [L.bill({ bill_no: 'HB2002', short_title: 'B' }, 'b2027_28'), L.bill({ bill_no: 'HB2002', short_title: 'B2' }, 'b2027_28'), L.bill({ bill_no: 'HB2001', short_title: 'A' }, 'b2027_28')]);
  assert.deepEqual(f.bills.map((b) => b.bill), ['HB2001', 'HB2002']);
  assert.equal(f.count, 2);
});

test('text and fiscal note links from the newest version', () => {
  const b = L.bill({ BILLNO: 'HB2001', measure_state: 'dead', versions: [
    { document: '/api/v1/files/?apn=b2025_26/a.pdf', associated_documents: { fiscal_note: '/api/v1/files/?apn=b2025_26/f1.pdf' } },
    { document: '/api/v1/files/?apn=b2025_26/year2/ready_for_publication/hb_2005/hb2005_00_0000.pdf', associated_documents: {} },
  ] }, 'b2025_26');
  assert.equal(b.text_url, 'https://www.kslegislature.gov/b2025_26/documents/view-leg/?apn=b2025_26/year2/ready_for_publication/hb_2005/hb2005_00_0000.pdf');
  assert.equal(b.fiscal_note_url, '');
  assert.equal(b.state, 'dead');
});

test('legislator: legacy and new shapes', () => {
  const a = L.legislator({ KPID: 'rep_proctor_pat_1', FULLNAME: 'Pat Proctor', PARTY: 'Republican', DISTRICT: '41' }, 'b2025_26');
  assert.equal(a.chamber, 'House');
  assert.equal(a.last, 'Proctor');
  assert.equal(a.district, '41');
  assert.equal(a.link, 'https://www.kslegislature.gov/li/b2025_26/members/rep_proctor_pat_1/');
  const b = L.legislator({ kpid: 'sen_x_1', last_name: 'Smith', full_name: 'Jo Smith', chamber: 'Senate', district: 'District 27' }, 'b2025_26');
  assert.equal(b.chamber, 'Senate');
  assert.equal(b.district, '27');
});
