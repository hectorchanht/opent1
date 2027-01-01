# The forum the page calls open has no host, and anyone can claim it

Severity: high. Source: `.planning/audits/drift-2026-12-29.md` D1, checked at `6946153`.

## Evidence
`index.html:112` says the 應援區 is "Open now" and `README.en.md:29` says it is the room `opent1` on OpenQ. Opened in a real browser on 2026-12-29 (22 s wait), https://openq.dawnstudio.app/opent1 shows "'opent1' has no host yet. Whoever starts it becomes the host" and "No questions yet". The first visitor to press "Open queue" gets the host controls of the room OpenT1 sends its fans to. The same URL answers HTTP 404 while showing the app, so link checkers and crawlers see a dead link; no test here opens it (`test.js` pins only the URL text). Match-day rooms (`alarm.js:40`) will have the same gap.

## Do
Open the room as Dawn with "Never expires" and store the host key. Decide who hosts match-day rooms before the first fixture is loaded. The 404 status for room URLs belongs to the openq repo.

## Result 2026-12-31
Dawn opened the room `opent1` with "Never expires". A fresh browser reads the host back from the relay: no "has no host yet" prompt, header shows "never expires". The host key is kept outside the repo, in the Dawn Mac's owner-only OpenQ key file.

Still open: who hosts match-day rooms, to settle before the first fixture is loaded (`alarm.js`). The 404 status of room URLs belongs to the openq repo.
