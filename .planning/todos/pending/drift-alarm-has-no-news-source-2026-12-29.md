# The page promises news the moment it lands; nothing feeds it

Severity: high. Source: `.planning/audits/drift-2026-12-29.md` D3, checked at `6946153`.

## Evidence
`index.html:8`, `:99` and `:102` promise "Official announcements the moment they land". The repo has no fetcher and no scheduled feed job; `alarm.json` changes only by hand and has been committed once (`c5b4760`, 2026-11-30). `alarm.json:3` is still `2026-11-30`, the newest of its 6 items is dated 2025-11-09, and `fixtures` is empty. If the feed were empty the page would say "nothing new from T1. That is the product working" (`alarm.js:174`), which cannot be told apart from nobody having looked.

## Do
Wire an official source (already roadmap item 3), or say on the page that the feed is updated by hand. Add a check that goes red when `updated` is older than an agreed number of days.

## Progress 2027-01-01
The page now says how old the feed is once `updated` is more than 7 days back, and an empty old feed is no longer called silence (`alarm.js`, `staleText`). Still open: an official source that feeds `alarm.json` by itself.
