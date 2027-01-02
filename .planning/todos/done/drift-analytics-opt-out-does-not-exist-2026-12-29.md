# A comment promises an analytics opt-out that the page does not have

Severity: medium. Source: `.planning/audits/drift-2026-12-29.md` D6, checked at `6946153`.

## Evidence
`index.html:132` says "opt-out in footer/settings" and the module header says the settings toggle must call `DA.setOptOut`. Nothing on the page calls it, so Do Not Track is the only way out for a normal visitor. Recorded as a KNOWN BUG in `test.js:411` since `b4a65e0` (2026-12-08).

## Do
Add the control. The footer is generated from `dawn-chrome.json`, so check whether the shared footer should carry it for every Dawn site.

## Done 2027-01-01
Fixed; see `test.js`, `.github/workflows/test.yml` and both READMEs in the same commit.
