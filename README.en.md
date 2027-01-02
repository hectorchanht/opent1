# opent1

**[繁體中文](README.md) | [English](README.en.md)**

OpenT1 — the T1 Alarm. Live at https://opent1.dawnstudio.app/
A fan product; not affiliated with T1 Entertainment & Sports.

## Files
- `index.html` — the page (EN / 繁中).
- `alarm.js` — Alarm core: reads `alarm.json`, filters it, renders it. No build, no dependencies.
- `alarm.json` — the feed. `items` (news / milestones) and `fixtures` (matches).
- `test.js` — `node test.js`. Run it before every push to `main`: the push is the deploy, and CI runs beside it, so a red run does not hold it back. The board's ship gate (`tools/scope-gate/scope.js ship` in agent-board) runs it first and refuses a red one.

## Rules the tests enforce
- Only T1 and Faker (`topic` is `t1` or `faker`).
- Every item has one truth label: `official` / `rumour` / `unverified` (官方 / 傳聞 / 未證實).
- `official` only when `source` is an official T1 or Riot host or account (see `OFFICIAL_HOSTS` in `alarm.js`).
  An item claiming official from any other source is dropped, never shown.
- Fixtures are never invented: each needs an official `source` and a `start` with a timezone.
  With no fixtures the page says 準備中 / in preparation.
- Times are shown in the viewer's own timezone.

## Adding to the feed
Item: `{ "id", "topic": "t1"|"faker", "label", "date": "YYYY-MM-DD" or ISO time with zone, "title": { "en", "zh" }, "source": "https://..." }`
Fixture: `{ "start": "2027-01-15T08:00:00Z", "opponent", "event", "source": "https://lolesports.com/...", "result": "2-1" (optional) }`
Set `updated` to the day you checked the sources, then `node test.js`, commit, push to `main` (that deploys). Seven days after `updated` the page tells visitors the feed is old.

## Forum (應援區)
OpenT1 runs no forum of its own. The 應援區 is the room `opent1` on OpenQ, Dawn's shared forum
(https://openq.dawnstudio.app/opent1 — one Dawn account, sign-in optional; OpenQ's rules apply).
Each officially sourced fixture links a match-day thread `opent1-YYYYMMDD-<opponent>` (date in UTC, so
every timezone lands in one room). Forum posts are fan talk and never carry a truth label.
`FORUM_ORIGIN` / `FORUM_ROOM` in `alarm.js` are the one place these live; `test.js` pins them.
