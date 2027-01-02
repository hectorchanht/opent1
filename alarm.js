/* OpenT1 Alarm core — renders alarm.json into the page.
 * Rules (from the founding brief; test.js fails if any breaks):
 *  - Only T1 / Faker. Nothing else is shown.
 *  - Every item wears exactly one truth label: official / rumour / unverified.
 *  - "official" is allowed only when the source is an official T1 or Riot host or account.
 *    Anything else claiming official is dropped (rumour never wears official's clothes).
 *  - Fixtures are never invented: a fixture without an official source is dropped,
 *    and with no fixtures the section says "in preparation".
 *  - Times are shown in the fan's own timezone.
 *  - An old feed never passes for a quiet one: past STALE_DAYS the page says how old it is.
 * Plain script, no build, no dependencies. Exposes window.OpenT1Alarm and module.exports for tests.
 */
(function (root) {
  'use strict';

  var LABELS = {
    official:   { en: 'Official',   zh: '官方',   cls: 'lbl-official' },
    rumour:     { en: 'Rumour',     zh: '傳聞',   cls: 'lbl-rumour' },
    unverified: { en: 'Unverified', zh: '未證實', cls: 'lbl-unverified' }
  };

  // Hosts whose posts count as official. Subdomains count too.
  var OFFICIAL_HOSTS = ['t1.gg', 'lolesports.com', 'leagueoflegends.com', 'riotgames.com'];
  // Official social accounts (host + first path segment, lower case).
  var OFFICIAL_ACCOUNTS = ['x.com/t1lol', 'twitter.com/t1lol', 'x.com/faker', 'twitter.com/faker',
    'x.com/lck', 'twitter.com/lck', 'x.com/lolesports', 'twitter.com/lolesports',
    'youtube.com/@sktt1', 'youtube.com/@t1_faker', 'instagram.com/t1lol', 'instagram.com/faker'];

  var TOPICS = ['t1', 'faker'];

  // The Forum (應援區) runs on OpenQ — Dawn's shared forum layer (one Dawn account,
  // sign-in optional). OpenT1 does not run its own forum: it bridges to rooms there.
  // Rooms are one URL segment; OpenQ strips spaces and refuses reserved names.
  var FORUM_ORIGIN = 'https://openq.dawnstudio.app';
  var FORUM_ROOM = 'opent1';

  function forumUrl(room) { return FORUM_ORIGIN + '/' + encodeURIComponent(room || FORUM_ROOM); }

  // Match-day thread for a fixture: opent1-YYYYMMDD-<opponent>, dated in UTC so every
  // fan in every timezone lands in the same room.
  function matchRoom(f) {
    var d = new Date(f && f.start);
    if (isNaN(d.getTime())) return '';
    var opp = String(f.opponent || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
    if (!opp) return '';
    return FORUM_ROOM + '-' + d.toISOString().slice(0, 10).replace(/-/g, '') + '-' + opp;
  }

  function parseUrl(u) {
    if (typeof u !== 'string') return null;
    var m = /^https:\/\/([a-z0-9.-]+)(\/[^?#]*)?(?:[?#].*)?$/i.exec(u);
    if (!m) return null;
    return { host: m[1].toLowerCase().replace(/^www\./, ''), path: (m[2] || '/').toLowerCase() };
  }

  function isOfficialSource(u) {
    var p = parseUrl(u);
    if (!p) return false;
    for (var i = 0; i < OFFICIAL_HOSTS.length; i++) {
      var h = OFFICIAL_HOSTS[i];
      if (p.host === h || p.host.slice(-(h.length + 1)) === '.' + h) return true;
    }
    var seg = p.path.split('/')[1] || '';
    return OFFICIAL_ACCOUNTS.indexOf(p.host + '/' + seg) !== -1;
  }

  function validDate(s) {
    return typeof s === 'string' &&
      /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2}))?$/.test(s) &&
      !isNaN(Date.parse(s));
  }

  // Problems with one feed item; empty list = item may be shown.
  function itemProblems(item) {
    var p = [];
    if (!item || typeof item !== 'object') return ['not an object'];
    if (TOPICS.indexOf(item.topic) === -1) p.push('topic must be t1 or faker');
    if (!LABELS.hasOwnProperty(item.label)) p.push('label must be official, rumour or unverified');
    if (!validDate(item.date)) p.push('date must be ISO 8601');
    if (!item.title || typeof item.title.en !== 'string' || typeof item.title.zh !== 'string' ||
        !item.title.en || !item.title.zh) p.push('title needs en and zh');
    if (!parseUrl(item.source)) p.push('source must be an https URL');
    if (item.label === 'official' && !isOfficialSource(item.source)) p.push('official label needs an official source');
    return p;
  }

  function fixtureProblems(f) {
    var p = [];
    if (!f || typeof f !== 'object') return ['not an object'];
    if (!validDate(f.start) || !/T.*(Z|[+-]\d{2}:\d{2})$/.test(f.start)) p.push('start must be an ISO time with a zone');
    if (!f.opponent || typeof f.opponent !== 'string') p.push('opponent required');
    if (!f.event || typeof f.event !== 'string') p.push('event required');
    if (!isOfficialSource(f.source)) p.push('fixture needs an official source');
    if (f.result != null && !/^\d+-\d+$/.test(String(f.result))) p.push('result must look like 2-1');
    return p;
  }

  // scripts/feed.mjs moves `updated` only when it really read the official source, so an old feed means
  // the source could not be read, not that nothing happened.
  var STALE_DAYS = 2;
  function feedAgeDays(updated, now) {
    return validDate(updated) ? Math.max(0, Math.floor((now - Date.parse(updated)) / 86400000)) : null;
  }
  function isStale(updated, now) {
    var age = feedAgeDays(updated, now);
    return age === null || age > STALE_DAYS;
  }
  // The warning in both languages, or null while the feed is fresh.
  function staleText(updated, now) {
    if (!isStale(updated, now)) return null;
    var age = feedAgeDays(updated, now);
    return age === null
      ? { en: 'We do not know when this feed was last checked, so newer news may be missing.', zh: '未能確定資料最後於何時核對，或有較新消息未收錄。' }
      : { en: 'The official source was last read ' + age + ' days ago, so newer news may be missing.', zh: '最後讀取官方來源於 ' + age + ' 日前，或有較新消息未收錄。' };
  }

  // Format an absolute time in a given IANA timezone (default: the viewer's own).
  function formatLocal(iso, lang, tz) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var opts = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
      hour12: false, timeZoneName: 'short' };
    if (tz) opts.timeZone = tz;
    try { return new Intl.DateTimeFormat(lang === 'zh' ? 'zh-Hant' : 'en-GB', opts).format(d); }
    catch (e) { return d.toISOString(); }
  }

  function viewerZone() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; }
  }

  // Pure: turn raw feed data into only what is safe to show.
  function prepare(data) {
    data = data || {};
    var items = (Array.isArray(data.items) ? data.items : [])
      .filter(function (it) { return itemProblems(it).length === 0; })
      .sort(function (a, b) { return Date.parse(b.date) - Date.parse(a.date); });
    var fixtures = (Array.isArray(data.fixtures) ? data.fixtures : [])
      .filter(function (f) { return fixtureProblems(f).length === 0; })
      .sort(function (a, b) { return Date.parse(a.start) - Date.parse(b.start); });
    return { items: items, fixtures: fixtures };
  }

  // DOM helpers — textContent only; feed text is never parsed as HTML.
  function el(doc, tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function bi(doc, tag, cls, en, zh) {
    var w = el(doc, tag, cls);
    var a = el(doc, 'span', null, en); a.setAttribute('data-en', '');
    var b = el(doc, 'span', null, zh); b.setAttribute('data-zh', '');
    w.appendChild(a); w.appendChild(b);
    return w;
  }
  function link(doc, href, text) {
    var a = el(doc, 'a', 'src', text);
    a.href = href; a.rel = 'noopener'; a.target = '_blank';
    return a;
  }

  function renderInto(doc, feedEl, fixEl, data, tz, now) {
    var v = prepare(data);
    feedEl.textContent = '';
    fixEl.textContent = '';

    if (!v.fixtures.length) {
      fixEl.appendChild(bi(doc, 'p', 'pending',
        'Fixtures — in preparation. Nothing is shown until an official schedule is loaded; we never guess.',
        '賽程 — 準備中。未有官方賽程之前一律唔顯示；我哋從不估。'));
    } else {
      var ul = el(doc, 'ul', 'fixtures');
      v.fixtures.forEach(function (f) {
        var li = el(doc, 'li', 'fixture');
        li.appendChild(el(doc, 'span', 'fx-time', formatLocal(f.start, 'en', tz)));
        li.appendChild(el(doc, 'span', 'fx-vs', 'T1 vs ' + f.opponent + (f.result ? ' · ' + f.result : '')));
        li.appendChild(el(doc, 'span', 'fx-event', f.event));
        li.appendChild(link(doc, f.source, parseUrl(f.source).host));
        var room = matchRoom(f);
        if (room) {
          var t = bi(doc, 'a', 'src thread', 'Match thread', '賽日討論');
          t.href = forumUrl(room); t.rel = 'noopener'; t.target = '_blank';
          li.appendChild(t);
        }
        ul.appendChild(li);
      });
      fixEl.appendChild(ul);
    }

    if (!v.items.length) {
      if (isStale(data && data.updated, now == null ? Date.now() : now)) {
        feedEl.appendChild(bi(doc, 'p', 'pending',
          'No news in the feed. It has not been checked lately, so this does not mean nothing happened.',
          '暫無消息。資料近日未經核對，不代表沒有新消息。'));
        return v;
      }
      feedEl.appendChild(bi(doc, 'p', 'pending',
        'Silence — nothing new from T1. That is the product working.',
        '靜默 — T1 暫時冇新嘢。靜默就係產品運作緊。'));
      return v;
    }
    var list = el(doc, 'ol', 'feed');
    v.items.forEach(function (it) {
      var L = LABELS[it.label];
      var li = el(doc, 'li', 'item ' + L.cls);
      li.setAttribute('data-label', it.label);
      li.appendChild(bi(doc, 'span', 'chip ' + L.cls, L.en, L.zh));
      if (it.topic === 'faker') li.appendChild(el(doc, 'span', 'chip topic-faker', 'Faker'));
      li.appendChild(bi(doc, 'p', 'title', it.title.en, it.title.zh));
      var meta = el(doc, 'p', 'meta');
      meta.appendChild(el(doc, 'time', null, it.date.length > 10 ? formatLocal(it.date, 'en', tz) : it.date));
      meta.appendChild(doc.createTextNode(' · '));
      meta.appendChild(link(doc, it.source, parseUrl(it.source).host));
      li.appendChild(meta);
      list.appendChild(li);
    });
    feedEl.appendChild(list);
    return v;
  }

  var api = {
    LABELS: LABELS, OFFICIAL_HOSTS: OFFICIAL_HOSTS, isOfficialSource: isOfficialSource,
    itemProblems: itemProblems, fixtureProblems: fixtureProblems, validDate: validDate,
    formatLocal: formatLocal, STALE_DAYS: STALE_DAYS, isStale: isStale, staleText: staleText, prepare: prepare, renderInto: renderInto, viewerZone: viewerZone,
    FORUM_ORIGIN: FORUM_ORIGIN, FORUM_ROOM: FORUM_ROOM, forumUrl: forumUrl, matchRoom: matchRoom
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.OpenT1Alarm = api;

  // Browser boot.
  if (typeof document !== 'undefined' && typeof fetch !== 'undefined' && document.getElementById) {
    var boot = function () {
      var feedEl = document.getElementById('alarmFeed'), fixEl = document.getElementById('alarmFixtures');
      if (!feedEl || !fixEl) return;
      var tzEl = document.getElementById('alarmTz');
      if (tzEl) tzEl.textContent = viewerZone() || 'UTC';
      fetch('/alarm.json', { cache: 'no-cache' }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(function (data) {
        renderInto(document, feedEl, fixEl, data);
        var up = document.getElementById('alarmUpdated');
        if (up && validDate(data.updated)) up.textContent = data.updated;
        var old = document.getElementById('alarmStale'), warn = staleText(data.updated, Date.now());
        if (old) {
          old.textContent = '';
          if (warn) old.appendChild(bi(document, 'span', null, warn.en, warn.zh));
        }
        document.body.setAttribute('data-alarm', 'ready');
      }).catch(function () {
        feedEl.textContent = '';
        feedEl.appendChild(bi(document, 'p', 'pending err',
          'The alarm feed could not load. Nothing is shown rather than something wrong.',
          '警報資料載入失敗。寧可唔顯示，都唔顯示錯嘢。'));
        document.body.setAttribute('data-alarm', 'error');
      });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  }
})(typeof window !== 'undefined' ? window : this);
