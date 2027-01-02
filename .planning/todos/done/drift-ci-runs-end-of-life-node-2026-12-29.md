# The test workflow runs Node 20, which is past end of life

Severity: low. Source: `.planning/audits/drift-2026-12-29.md` D11, checked at `6946153`.

## Evidence
`.github/workflows/test.yml:10` has `node-version: 20` (support ended April 2026). `.github/workflows/dawn-publish.yml:18` uses 24. `test.yml` also has no `permissions:` block; the other two workflows limit theirs to read.

## Do
Use Node 24 and add `permissions: contents: read`.

## Done 2027-01-01
Fixed; see `test.js`, `.github/workflows/test.yml` and both READMEs in the same commit.
