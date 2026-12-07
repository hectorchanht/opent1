// OpenT1 seam tests — `node test.js`. No dependencies. Exit 1 on any failure.
// Guards the founding guardrails: rumour never wears official's clothes, no invented
// fixtures, times in the fan's timezone, the not-affiliated line, and the shipped data.
'use strict';
const fs = require('fs');
const path = require('path');
const A = require('./alarm.js');

let failed = 0, passed = 0;
function ok(cond, name) {
  if (cond) { passed++; } else { failed++; console.error('FAIL ' + name); }
}

// --- tiny fake DOM, enough for renderInto -------------------------------------
function node(tag) {
  return {
    tag, className: '', attrs: {}, children: [], _text: '', href: '',
    setAttribute(k, v) { this.attrs[k] = v; },
    appendChild(c) { this.children.push(c); return c; },
    set textContent(v) { this._text = v; this.children = []; },
    get textContent() { return this._text + this.children.map(c => c.textContent).join(''); }
  };
}
const doc = { createElement: node, createTextNode: t => ({ textContent: t, children: [] }) };
function all(n, pred, out = []) { if (pred(n)) out.push(n); (n.children || []).forEach(c => all(c, pred, out)); return out; }

const good = { topic: 't1', label: 'official', date: '2026-01-10', title: { en: 'x', zh: '乙' }, source: 'https://t1.gg/news/1' };

// --- truth labels -------------------------------------------------------------
ok(A.isOfficialSource('https://t1.gg/news'), 't1.gg is official');
ok(A.isOfficialSource('https://www.lolesports.com/schedule'), 'www.lolesports.com is official');
ok(A.isOfficialSource('https://x.com/T1LoL/status/1'), 'T1 X account is official');
ok(!A.isOfficialSource('https://x.com/someleaker/status/1'), 'random X account is not official');
ok(!A.isOfficialSource('https://t1.gg.evil.example/news'), 'look-alike host is not official');
ok(!A.isOfficialSource('https://faket1.gg/'), 'suffix look-alike is not official');
ok(!A.isOfficialSource('http://t1.gg/'), 'plain http is not official');
ok(!A.isOfficialSource('javascript:alert(1)'), 'javascript: is not a source');
ok(A.itemProblems(good).length === 0, 'well-formed official item passes');
ok(A.itemProblems(Object.assign({}, good, { source: 'https://reddit.com/r/SKTT1/x' })).length > 0,
  'official label with a non-official source is rejected');
ok(A.itemProblems(Object.assign({}, good, { label: 'rumour', source: 'https://reddit.com/r/SKTT1/x' })).length === 0,
  'rumour from a fan source is allowed (as rumour)');
ok(A.itemProblems(Object.assign({}, good, { label: 'confirmed' })).length > 0, 'unknown label rejected');
ok(A.itemProblems(Object.assign({}, good, { label: 'toString' })).length > 0, 'prototype key is not a label');
ok(A.itemProblems(Object.assign({}, good, { topic: 'geng' })).length > 0, 'other teams rejected — only T1/Faker');
ok(A.itemProblems(Object.assign({}, good, { title: { en: 'x' } })).length > 0, 'missing zh title rejected');

// Rendered: a rumour must never carry official styling; a fake-official item must not show at all.
{
  const feed = node('div'), fix = node('div');
  A.renderInto(doc, feed, fix, { items: [
    good,
    { topic: 'faker', label: 'rumour', date: '2026-01-11', title: { en: 'r', zh: '傳' }, source: 'https://reddit.com/r/SKTT1/x' },
    { topic: 't1', label: 'official', date: '2026-01-12', title: { en: 'FAKE', zh: '假' }, source: 'https://leaks.example/x' }
  ] }, 'UTC');
  const items = all(feed, n => n.attrs && n.attrs['data-label']);
  ok(items.length === 2, 'fake-official item is dropped, not shown');
  const rumour = items.find(n => n.attrs['data-label'] === 'rumour');
  ok(rumour && !/official/.test(rumour.className) && all(rumour, n => /lbl-official/.test(n.className || '')).length === 0,
    'rumour carries no official styling anywhere');
  ok(!/FAKE/.test(feed.textContent), 'fake official text never reaches the page');
  ok(items[0].attrs['data-label'] === 'rumour', 'feed is newest first');
}

// --- fixtures: never invented -------------------------------------------------
{
  const feed = node('div'), fix = node('div');
  A.renderInto(doc, feed, fix, { items: [], fixtures: [] }, 'UTC');
  ok(/準備中/.test(fix.textContent) && /in preparation/.test(fix.textContent), 'no fixtures → says 準備中 / in preparation');
  ok(/靜默/.test(feed.textContent), 'no items → silence message');
}
ok(A.fixtureProblems({ start: '2027-01-15T08:00:00Z', opponent: 'Gen.G', event: 'LCK', source: 'https://lolesports.com/schedule' }).length === 0,
  'officially sourced fixture accepted');
ok(A.fixtureProblems({ start: '2027-01-15T08:00:00Z', opponent: 'Gen.G', event: 'LCK', source: 'https://liquipedia.net/x' }).length > 0,
  'fixture without an official source rejected');
ok(A.fixtureProblems({ start: '2027-01-15T08:00:00', opponent: 'Gen.G', event: 'LCK', source: 'https://lolesports.com/' }).length > 0,
  'fixture without a timezone rejected (cannot convert honestly)');
{
  const feed = node('div'), fix = node('div');
  A.renderInto(doc, feed, fix, { fixtures: [{ start: '2027-01-15T08:00:00Z', opponent: 'Gen.G', event: 'LCK', source: 'https://blog.example/' }] }, 'UTC');
  ok(/準備中/.test(fix.textContent), 'unsourced fixture is not shown');
}

// --- timezone conversion ------------------------------------------------------
{
  const iso = '2027-01-15T08:00:00Z'; // 17:00 in Seoul, 16:00 in Hong Kong, 03:00 in New York
  ok(/17:00/.test(A.formatLocal(iso, 'en', 'Asia/Seoul')), 'Seoul gets 17:00');
  ok(/16:00/.test(A.formatLocal(iso, 'en', 'Asia/Hong_Kong')), 'Hong Kong gets 16:00');
  ok(/03:00/.test(A.formatLocal(iso, 'en', 'America/New_York')), 'New York gets 03:00');
  const feed = node('div'), fix = node('div');
  A.renderInto(doc, feed, fix, { fixtures: [{ start: iso, opponent: 'Gen.G', event: 'LCK', source: 'https://lolesports.com/' }] }, 'Asia/Seoul');
  ok(/17:00/.test(fix.textContent) && /T1 vs Gen\.G/.test(fix.textContent), 'rendered fixture uses the fan timezone');
}

// --- shipped data -------------------------------------------------------------
const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'alarm.json'), 'utf8'));
ok(Array.isArray(data.items) && Array.isArray(data.fixtures), 'alarm.json has items and fixtures arrays');
ok(A.validDate(data.updated), 'alarm.json has an updated date');
data.items.forEach((it, i) => ok(A.itemProblems(it).length === 0, 'alarm.json item ' + i + ' valid: ' + A.itemProblems(it).join('; ')));
data.fixtures.forEach((f, i) => ok(A.fixtureProblems(f).length === 0, 'alarm.json fixture ' + i + ' valid: ' + A.fixtureProblems(f).join('; ')));
ok(A.prepare(data).items.length === data.items.length, 'every shipped item survives the filter (none silently dropped)');
const worlds = data.items.filter(it => /^worlds-/.test(it.id)).map(it => it.id.slice(7)).sort().join(',');
ok(worlds === '2013,2015,2016,2023,2024,2025', 'six Worlds titles exactly as the anchor facts: ' + worlds);


// --- forum (應援區): a bridge to OpenQ rooms, never a second source of truth ----
{
  // Reserved by OpenQ (src/libs/url.js RESERVED_SEGMENTS): a room with one of these names is unreachable.
  const RESERVED = ['settings', 'auth', 'api', 'u', '404', 'index'];
  ok(A.FORUM_ORIGIN === 'https://openq.dawnstudio.app', 'forum lives on the shared Dawn OpenQ host');
  ok(A.forumUrl() === 'https://openq.dawnstudio.app/opent1', 'main room is /opent1');
  ok(!RESERVED.includes(A.FORUM_ROOM) && /^[a-z0-9-]+$/.test(A.FORUM_ROOM), 'main room name is a valid OpenQ room');
  const fx = { start: '2027-01-15T23:30:00-05:00', opponent: 'Gen.G', event: 'LCK', source: 'https://lolesports.com/' };
  ok(A.matchRoom(fx) === 'opent1-20270116-geng', 'match room is dated in UTC: ' + A.matchRoom(fx));
  ok(A.matchRoom(Object.assign({}, fx, { start: '2027-01-16T04:30:00Z' })) === A.matchRoom(fx),
    'same match from any timezone → same room');
  ok(A.matchRoom({ start: 'nope', opponent: 'x' }) === '' && A.matchRoom({ start: fx.start, opponent: '!!' }) === '',
    'no room for a broken fixture');
  const feed = node('div'), fix = node('div');
  A.renderInto(doc, feed, fix, { fixtures: [fx] }, 'UTC');
  const th = all(fix, n => /\bthread\b/.test(n.className || ''));
  ok(th.length === 1 && th[0].href === 'https://openq.dawnstudio.app/opent1-20270116-geng', 'sourced fixture links its match thread');
  ok(/Match thread/.test(fix.textContent) && /賽日討論/.test(fix.textContent), 'match thread link is EN + 繁中');
  const fix2 = node('div');
  A.renderInto(doc, node('div'), fix2, { fixtures: [Object.assign({}, fx, { source: 'https://blog.example/' })] }, 'UTC');
  ok(all(fix2, n => /\bthread\b/.test(n.className || '')).length === 0, 'unsourced fixture gets no thread (no invented match)');
}

// --- page ---------------------------------------------------------------------
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
ok(/Not affiliated with T1 Entertainment/.test(html), 'page states it is not affiliated (EN)');
ok(/與 T1 Entertainment &amp; Sports 無關|與 T1 Entertainment & Sports 無關/.test(html), 'page states it is not affiliated (ZH)');
ok(/<script src="\/alarm\.js"/.test(html), 'page loads alarm.js');
ok(/id="alarmFeed"/.test(html) && /id="alarmFixtures"/.test(html), 'page has feed and fixture mounts');
{
  const m = /<section id="forum">([\s\S]*?)<\/section>/.exec(html);
  const f = m ? m[1] : '';
  ok(!!m, 'page has the forum section');
  ok(f.includes('href="' + A.forumUrl() + '"'), 'forum button points at the same room alarm.js uses');
  ok(/never official news/.test(f) && /永遠唔係官方消息/.test(f), 'forum says posts are never official (EN + 繁中)');
  ok(!/lbl-official/.test(f), 'forum section wears no Official label styling');
  ok(!/Coming next|準備中/.test(f), 'forum section no longer claims to be unopened');
}
ok(!/No trackers/.test(html) || !/posthog/i.test(html), 'no "No trackers" claim while analytics is on the page');

console.log((failed ? 'FAILED' : 'ok') + ' — ' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
