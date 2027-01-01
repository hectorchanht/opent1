# The public page has no sitemap or structured data

Severity: low. Source: `.planning/audits/drift-2026-12-29.md` D13, checked at `6946153`.

## Evidence
There is no `sitemap.xml` (live: 404) and `index.html` has no JSON-LD, which the Dawn consistency template v1 asks of every public page. Title, description, canonical and social preview are present. The live `robots.txt` is not a file in this repo.

## Do
Add both. `sitemap.xml` must also go into the `_routes.json` allowlist (run the dawn-publish `sync`).
