// Official feed: reads T1's results and fixtures from Riot's own schedule page and writes alarm.json.
//   node scripts/feed.mjs            read the source, write alarm.json and the same render into index.html
//   node scripts/feed.mjs --dry      read and check only, write nothing
//   node scripts/feed.mjs age <url>  exit 1 when the alarm.json at <url> has gone stale
// Every run reads the whole truth again. If the page cannot be read or has changed shape, the run exits 1 and
// writes nothing, so `updated` only ever means "the official source was read on this day".
//
// Why this source: lolesports.com is Riot's own site, its robots.txt allows every agent, and it needs no key.
// Not YouTube's RSS: youtube.com/robots.txt disallows /feeds/videos.xml, and it answered 503 on 2027-01-02.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import A from '../alarm.js';

export const SOURCE = 'https://lolesports.com/en-US/leagues/lck';
export const TEAM_ID = '98767991853197861'; // T1 (LCK). T1 Academy has its own id.
export const LCK_ID = '98767991310872058';
export const KEEP_RESULTS = 20;
const UA = 'opent1-feed/1 (+https://opent1.dawnstudio.app/)';
const DAY = 86400000;
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const need = (cond, why) => { if (!cond) throw new Error('official source: ' + why); };

// The page carries its data as `(window[Symbol.for("ApolloSSRDataTransport")] ??= []).push({...})`:
// JSON, except that a missing value is written as a bare `undefined`.
export function readEvents(html) {
  const queries = [], lists = [];
  for (const [, js] of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)) {
    if (!js.includes('"ApolloSSRDataTransport"')) continue;
    const body = js.slice(js.indexOf('.push(') + 6, js.lastIndexOf(')'));
    const data = JSON.parse(body.replace(/"(?:[^"\\]|\\.)*"|\bundefined\b/g, t => (t === 'undefined' ? 'null' : t)));
    for (const e of data.events || []) {
      if (e.type === 'started' && /^query homeEvents\b/.test(e.options.query)) queries.push(e.options.variables);
    }
    for (const r of Object.values(data.rehydrate || {})) {
      const events = r.data && r.data.esports && r.data.esports.events;
      if (Array.isArray(events)) { need(r.dataState === 'complete', 'a match list is incomplete'); lists.push(events); }
    }
  }
  // Both lists must be there: an empty list of coming matches is an answer, a missing one is not.
  for (const state of ['completed', 'unstarted']) {
    need(queries.some(q => (q.eventState || []).includes(state) && (q.leagues || []).includes(LCK_ID)), 'no LCK list of ' + state + ' matches');
  }
  need(lists.length >= queries.length, 'a match list is missing');
  const all = lists.flat();
  need(all.some(e => e.state === 'completed'), 'not one completed match');
  return all;
}

// One T1 match, or null for a match of other teams.
function t1Match(e) {
  const teams = e.matchTeams || [];
  const us = teams.find(t => t.teamId === TEAM_ID), them = teams.find(t => t.teamId !== TEAM_ID);
  if (!us) return null;
  need(teams.length === 2 && them && them.name && e.id && e.league && e.league.name, 'a T1 match has an unknown shape');
  const season = (e.tournament && e.tournament.name) || '';
  const event = [season.includes(e.league.name) ? season : (e.league.name + ' ' + season).trim(), e.blockName].filter(Boolean).join(' · ');
  return { id: 'match-' + e.id, start: e.startTime, state: e.state, opponent: them.name, event, us: us.result, them: them.result };
}

function resultItem(m) {
  const won = { win: ['beat', '擊敗'], loss: ['lost to', '不敵'], tie: ['drew with', '打和'] }[m.us && m.us.outcome];
  need(won && Number.isInteger(m.us.gameWins) && m.them && Number.isInteger(m.them.gameWins), 'T1 v ' + m.opponent + ' is over but has no result');
  const score = m.us.gameWins + '–' + m.them.gameWins;
  return {
    id: m.id, topic: 't1', label: 'official', date: m.start,
    title: { en: `T1 ${won[0]} ${m.opponent} ${score} (${m.event}).`, zh: `T1 ${score} ${won[1]} ${m.opponent}（${m.event}）。` },
    source: SOURCE
  };
}

// The next alarm.json: entries added by hand stay, the matches come from the source.
export function nextFeed(old, events, now) {
  const matches = events.map(t1Match).filter(Boolean);
  const results = matches.filter(m => m.state === 'completed').map(resultItem);
  const done = new Set(results.map(r => r.id));
  const byHand = old.items.filter(i => !/^match-/.test(i.id));
  const earlier = old.items.filter(i => /^match-/.test(i.id) && !done.has(i.id));
  const items = byHand.concat(results.concat(earlier)
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date) || (a.id < b.id ? -1 : 1)).slice(0, KEEP_RESULTS));

  // No fixture before the opponent is known: "TBD" is not a match, and its thread would be the wrong room.
  const coming = matches.filter(m => m.state !== 'completed' && !/^(TBD|TBA)$/i.test(m.opponent))
    .map(m => ({ id: m.id, start: m.start, opponent: m.opponent, event: m.event, source: SOURCE }));
  // The page lists coming and finished matches, not the one being played: keep that one for a day at most.
  const listed = new Set(matches.map(m => m.id));
  const playing = old.fixtures.filter(f => !listed.has(f.id) && Date.parse(f.start) <= now && now - Date.parse(f.start) < DAY);
  const fixtures = coming.concat(playing).sort((a, b) => Date.parse(a.start) - Date.parse(b.start));

  for (const i of items) need(!A.itemProblems(i).length, i.id + ': ' + A.itemProblems(i).join('; '));
  for (const f of fixtures) need(!A.fixtureProblems(f).length, f.id + ': ' + A.fixtureProblems(f).join('; '));
  return Object.assign({}, old, { updated: new Date(now).toISOString().slice(0, 10), fixtures, items });
}

// index.html ships the feed already rendered, for readers and crawlers without JavaScript: same renderInto, as text.
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function element(tag) {
  const attrs = {}, kids = [];
  return {
    setAttribute(k, v) { attrs[k] = v; },
    appendChild(c) { kids.push(c); return c; },
    set textContent(v) { kids.length = 0; if (v) kids.push({ html: () => esc(v) }); },
    inner: () => kids.map(k => k.html()).join(''),
    html() {
      const all = Object.assign(this.className ? { class: this.className } : {}, attrs);
      for (const k of ['href', 'rel', 'target']) if (this[k]) all[k] = this[k];
      return `<${tag}${Object.entries(all).map(([k, v]) => ` ${k}="${esc(v)}"`).join('')}>${this.inner()}</${tag}>`;
    }
  };
}
export function prerender(page, feed, now) {
  const doc = { createElement: element, createTextNode: t => ({ html: () => esc(t) }) };
  const feedEl = element('div'), fixEl = element('div');
  A.renderInto(doc, feedEl, fixEl, feed, 'UTC', now);
  const put = (html, re, text) => { if (!re.test(html)) throw new Error('index.html: no place for ' + re); return html.replace(re, (_, a, b) => a + text + b); };
  page = put(page, /(<div id="alarmFixtures">)[\s\S]*?(<\/div>)/, fixEl.inner());
  page = put(page, /(<div id="alarmFeed">)[\s\S]*?(<\/div>)/, feedEl.inner());
  return put(page, /(<span id="alarmUpdated">)[^<]*(<\/span>)/, feed.updated);
}

export async function get(url, { tries = 3, wait = 5000 } = {}) {
  for (let n = 1; ; n++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.text();
    } catch (e) {
      if (n >= tries) throw new Error(url + ': ' + e.message);
      await new Promise(done => setTimeout(done, wait * n * (1 + Math.random())));
    }
  }
}

async function main([cmd, url]) {
  const now = Date.now();
  if (cmd === 'age') {
    const { updated } = JSON.parse(await get(url));
    if (A.isStale(updated, now)) throw new Error(`${url} was last read from the official source on ${updated}: see the runs of .github/workflows/feed.yml`);
    return console.log('fresh: ' + updated);
  }
  const file = path.join(ROOT, 'alarm.json'), page = path.join(ROOT, 'index.html');
  const events = readEvents(await get(SOURCE));
  const feed = nextFeed(JSON.parse(fs.readFileSync(file, 'utf8')), events, now);
  const html = prerender(fs.readFileSync(page, 'utf8'), feed, now);
  console.log(`read ${events.length} matches: ${feed.items.filter(i => /^match-/.test(i.id)).length} T1 results and ${feed.fixtures.length} fixtures in the feed`);
  if (cmd === '--dry') return;
  fs.writeFileSync(file, JSON.stringify(feed, null, 2) + '\n');
  fs.writeFileSync(page, html);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch(e => { console.error('::error::' + e.message); process.exit(1); });
}
