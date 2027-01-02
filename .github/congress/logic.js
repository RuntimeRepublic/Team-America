'use strict';
// Congress.gov API daily feed (2027-01-01). Pure helpers; run.js does the network calls.
// Congress.gov blocks AI crawlers on its web pages, so member robots read these files instead.

const WEB_TYPE = {
  HR: 'house-bill', S: 'senate-bill',
  HRES: 'house-resolution', SRES: 'senate-resolution',
  HJRES: 'house-joint-resolution', SJRES: 'senate-joint-resolution',
  HCONRES: 'house-concurrent-resolution', SCONRES: 'senate-concurrent-resolution',
};
const SHORT = { HR: 'H.R.', S: 'S.', HRES: 'H.Res.', SRES: 'S.Res.', HJRES: 'H.J.Res.', SJRES: 'S.J.Res.', HCONRES: 'H.Con.Res.', SCONRES: 'S.Con.Res.' };

function ordinal(n) {
  const v = n % 100;
  if (v >= 11 && v <= 13) return n + 'th';
  return n + ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th');
}

/** Public congress.gov page for a bill (what a member opens to check it). */
function webUrl(congress, type, number) {
  const t = WEB_TYPE[String(type || '').toUpperCase()];
  if (!t || !congress || !number) return '';
  return `https://www.congress.gov/bill/${ordinal(Number(congress))}-congress/${t}/${number}`;
}

function label(type, number) {
  const t = String(type || '').toUpperCase();
  return `${SHORT[t] || t} ${number}`;
}

function daysAgo(today, days) {
  const d = new Date(today + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

/**
 * Keep bills introduced, or with a latest action, on or after the window start.
 * Each item: { bill, title, introduced, latest_action_date, latest_action, why, link }.
 */
function recent(list, today, days) {
  const from = daysAgo(today, days);
  const out = [];
  for (const b of list || []) {
    if (!b || !b.number || !b.type) continue; // amendments have no bill type
    const intro = b.introducedDate || '';
    const la = (b.latestAction && b.latestAction.actionDate) || '';
    const newIntro = intro >= from;
    const newAction = la >= from;
    if (!newIntro && !newAction) continue;
    out.push({
      bill: label(b.type, b.number),
      title: String(b.title || '').slice(0, 300),
      introduced: intro,
      latest_action_date: la,
      latest_action: String((b.latestAction && b.latestAction.text) || '').slice(0, 300),
      why: newIntro ? 'introduced' : 'new action',
      link: webUrl(b.congress, b.type, b.number),
    });
  }
  out.sort((a, b) => (b.latest_action_date || b.introduced).localeCompare(a.latest_action_date || a.introduced));
  return out;
}

/** The file written to data/congress/<office-id>.json. checked is left out of the compare so a quiet day makes no commit. */
function officeFile(office, today, days, sponsored, cosponsored) {
  return {
    format: 'congress/1',
    office: office.id,
    name: `${office.title || ''} ${office.name || ''}`.trim(),
    bioguide: office.bioguide,
    window_from: daysAgo(today, days),
    window_to: today,
    sponsored: recent(sponsored, today, days),
    cosponsored: recent(cosponsored, today, days),
    source: `https://www.congress.gov/member/${office.bioguide}`,
    note: 'From the official Congress.gov API (Library of Congress). Open each link before you report it.',
  };
}

/** Only offices with a bioguide id can be read from the API. */
function watched(officials) {
  return (officials || []).filter((o) => o && o.id && /^[A-Z]\d{6}$/.test(String(o.bioguide || '')));
}

/** H.R. 25 cosponsors, newest first: who, where, when they signed on, and whether they withdrew. */
function cosponsorList(list) {
  return (list || []).filter((x) => x && x.bioguideId).map((x) => ({
    name: String(x.fullName || `${x.firstName || ''} ${x.lastName || ''}`).trim(),
    bioguide: x.bioguideId,
    party: x.party || '',
    state: x.state || '',
    district: x.district == null ? '' : String(x.district),
    date: x.sponsorshipDate || '',
    withdrawn: x.sponsorshipWithdrawnDate || '',
  })).sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name));
}

module.exports = { cosponsorList, ordinal, webUrl, label, daysAgo, recent, officeFile, watched, WEB_TYPE };
