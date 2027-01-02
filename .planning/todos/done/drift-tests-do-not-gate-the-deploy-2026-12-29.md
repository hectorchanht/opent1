# README says tests must pass before a deploy; nothing enforces it

Severity: medium. Source: `.planning/audits/drift-2026-12-29.md` D4, checked at `6946153`.

## Evidence
`README.en.md:12` and `README.md:12`: "Must pass before any deploy". Cloudflare Pages deploys each push to `main` by itself, `.github/workflows/test.yml` runs beside it, and the GitHub API reports `main` as `protected: false` with no required checks. A red test run would still go live. `README.en.md:26` also lists "deploy" as a step after push, although the push is the deploy.

## Do
Either require the `test` check before `main` moves, or correct both READMEs to say a push to `main` deploys and tests must be run first.

## Done 2027-01-01
Fixed; see `test.js`, `.github/workflows/test.yml` and both READMEs in the same commit.
