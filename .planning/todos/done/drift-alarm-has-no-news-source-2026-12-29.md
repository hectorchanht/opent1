# The page promises news the moment it lands; nothing feeds it

Severity: high. Source: `.planning/audits/drift-2026-12-29.md` D3, checked at `6946153`.

## Evidence
`index.html:8`, `:99` and `:102` promise "Official announcements the moment they land". The repo has no fetcher and no scheduled feed job; `alarm.json` changes only by hand and has been committed once (`c5b4760`, 2026-11-30). `alarm.json:3` is still `2026-11-30`, the newest of its 6 items is dated 2025-11-09, and `fixtures` is empty. If the feed were empty the page would say "nothing new from T1. That is the product working" (`alarm.js:174`), which cannot be told apart from nobody having looked.

## Do
Wire an official source (already roadmap item 3), or say on the page that the feed is updated by hand. Add a check that goes red when `updated` is older than an agreed number of days.

## Progress 2027-01-01
The page now says how old the feed is once `updated` is more than 7 days back, and an empty old feed is no longer called silence (`alarm.js`, `staleText`). Still open: an official source that feeds `alarm.json` by itself.

## Done 2027-01-02
`scripts/feed.mjs` reads T1's results and fixtures from Riot's schedule page every hour (`.github/workflows/feed.yml`) and writes nothing when the page cannot be read: that run is red. `smoke.yml` checks the age of the live feed once a day, apart from the job. YouTube's RSS was checked first and rejected: `youtube.com/robots.txt` disallows `/feeds/videos.xml`, and it answered 503.
Also fixed: the allowlist trusted `youtube.com/@t1lol`, a channel named "SAL" that is not T1's. T1's channels are `@SKTT1` and `@T1_Faker` (verified badge, both link t1.gg; t1.gg embeds videos of `@SKTT1`).
Not covered: T1's announcements that are not matches (roster, statements). t1.gg/news still leads with 2022 stories, and its feed format answers 400.
