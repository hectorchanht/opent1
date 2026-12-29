# Ten known bugs were recorded only as test output

Severity: medium. Source: `.planning/audits/drift-2026-12-29.md` D9, checked at `6946153`.

## Evidence
`node test.js` prints 10 KNOWN BUG lines and exits 0. The oldest date from `2652b8a` (2026-12-07), and `.planning/todos/pending/` was empty until this audit. Four coverage runs found bugs and none was fixed: the known() helper (`test.js:149`) keeps CI green, so nothing asks for a fix. Three are covered by the Official label todo and one by the opt-out todo. The other six: impossible dates pass (`alarm.js:66`; `2026-02-30`, `2026-04-31`, and a fixture on 2026-02-31 that would show as 3 March), a title of only spaces passes (`alarm.js:79`), a failed load leaves old fixtures on screen (`alarm.js:221`), and `<html lang>` stays `en` in 繁中 mode (`index.html:131`), which misleads screen readers and the analytics `lang` field.

## Do
Fix the six. From now on, a new known() line needs a todo in the same commit.
