# The inlined Dawn Analytics module is v1.3.0; the shared one is v1.5.0

Severity: medium. Source: `.planning/audits/drift-2026-12-29.md` D5, checked at `6946153`.

## Evidence
`index.html:241` has `$lib_version: '1.3.0'`. `node scripts/check-inline.mjs index.html` in dawn-analytics exits 1 ("stale or edited copy"). v1.5.0 (`8b90cfc`, 2026-12-13) renamed the `session_end` field to the standard's `duration_s`; this site still sends `duration_bucket` (`index.html:409`), so queries on `duration_s` miss it. `test.js:548` and `test.js:750` pin the old field. No CI step here compares the copy, unlike the shared header and footer.

## Do
Re-inline the canonical file unchanged, update the two tests, and run the canonical inline check in CI the way `dawn-chrome` is checked.

## Done 2027-01-01
Fixed; see `test.js`, `.github/workflows/test.yml` and both READMEs in the same commit.
