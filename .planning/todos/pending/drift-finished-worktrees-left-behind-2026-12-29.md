# Seven finished worktrees and their branches are still on disk

Severity: low. Source: `.planning/audits/drift-2026-12-29.md` D14, checked at `6946153`.

## Evidence
`git worktree list` shows `chip-padding` and six `coverage-burn-*` worktrees. All are clean and `git cherry main <branch>` finds nothing missing from `main`. The remote branches `dawn-chrome`, `worktree-coverage-burn-2026-12-21` and `worktree-coverage-burn-2026-12-28` are also still there.

## Do
Check that no session uses them, then remove the worktrees and branches.
