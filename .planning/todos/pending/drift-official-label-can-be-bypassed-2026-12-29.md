# The Official label can be reached from a source that is not official

Severity: high. Source: `.planning/audits/drift-2026-12-29.md` D2, checked at `6946153`.

## Evidence
`README.en.md:14-18` lists this under "Rules the tests enforce", and `alarm.js:5` says anything else claiming official is dropped. Run on 2026-12-29: `itemProblems` returns no problem for `label: ["official"]` with source `https://leaks.example/x` (`alarm.js:77` coerces the array, `alarm.js:82` compares with `===`), and `isOfficialSource('https://x.com/t1lol/../leaker/status/1')` is true (`alarm.js:62` reads the raw path; a browser opens the leaker's account). Both have been KNOWN BUG lines in `test.js:642` and `test.js:648` since `89b3fd0` (2026-12-21). The feed is edited by hand, so it takes a bad entry to trigger, but this label is the product's main promise.

## Do
Require `typeof item.label === 'string'`. Parse sources with `new URL()` so dot segments are resolved before the account check. Then turn the known() lines into ok().
