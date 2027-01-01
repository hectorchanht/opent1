# All six Official items cite only the lolesports.com front page

Severity: medium. Source: `.planning/audits/drift-2026-12-29.md` D7, checked at `6946153`.

## Evidence
`alarm.json:16`, `:27`, `:38`, `:49`, `:60` and `:71` are all `https://lolesports.com/`. A fan who follows the source link finds no statement of the result. The check looks only at the host (`alarm.js:58-61`), so a bare front page passes as proof.

## Do
Link each item to the official page for that final. Consider rejecting an official source that has no path.
