# Stale notes and repeated code in the tests

Severity: low. Source: `.planning/audits/drift-2026-12-29.md` D12, checked at `6946153`.

## Evidence
`test.js:368-369` describes a `session_end` bug that module v1.2.0 fixed (`7c6cdf3`); its known() at `:373` now counts as a pass. The unique-id check exists twice (`test.js:557`, `:630`), as does the non-Latin opponent check (`:206`, `:605`). The fake browser is written three times (`:322`, `:455`, `:702`) and the boot harness twice (`:246`, `:658`); the duplicate sweep misses them because they fall under its 70-token limit. `.smoke/RESULTS.md:3` is a 2026-12-10 snapshot (4698 characters; now 4995).

## Do
Keep one fake browser with options and one boot harness, remove the repeated checks and the old comment, and drop or date the results file.
