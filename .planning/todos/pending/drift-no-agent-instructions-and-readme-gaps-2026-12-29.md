# No CLAUDE.md, and the README leaves out rules that CI enforces

Severity: medium. Source: `.planning/audits/drift-2026-12-29.md` D10, checked at `6946153`.

## Evidence
There is no CLAUDE.md or AGENTS.md. `README.en.md:8-12` lists four files and leaves out: the publish allowlist (`_routes.json`, `functions/_middleware.js`; a new site file answers 404 in production until it is listed), the generated header and footer (`dawn-chrome.json`, then `sync`), the pre-rendered feed in `index.html:109` that must be edited together with `alarm.json` (`test.js:236`), and the smoke workflow. "Adding to the feed" (`README.en.md:23-26`) skips the pre-render step, so following it exactly makes `node test.js` fail.

## Do
Add a short CLAUDE.md with these four rules, and add the pre-render step to both READMEs.
