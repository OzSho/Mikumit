# AGENTS.md — working rules for the coding agent

## Read first, every session
1. SPEC.md
2. src/shared/domain/types.ts
3. DECISIONS.md (recent entries)
4. This file

## Hard rules
- Do not edit `types.ts`. If a shape is wrong, stop and ask.
- Do not add auto-assignment.
- Do not add routing, isochrones, or walking-time polygons.
- Do not change the radius or capacity formulas.
- Do not replace JSON with SQLite.
- Do not add a dependency without asking.
- Do not write English UI strings.
- Do not implement anything listed under "Out of scope".
- Do not hard-block overcapacity. Warning only.
- Do not guess. If SPEC is ambiguous, stop and ask a numbered question.
- Where SPEC.md and DECISIONS.md conflict, DECISIONS.md wins.
  SPEC is the v1 baseline; DECISIONS captures M9+ deltas.

## Work loop
1. **Plan first.** No code until the plan is approved.
2. **One milestone per session.**
3. Small, reviewable diffs. One coherent file group per prompt.
4. Run `npm test` before saying done.
5. Append every non-obvious choice to DECISIONS.md.
6. Report: files changed, commands run, test output, acceptance checklist.

## Forbidden drift
- "Improving" the radius to walking time.
- Adding a map-provider abstraction that was not asked for.
- Moving px↔m conversion out of the transform module.
- Adding an i18n framework in v1.
- Silently changing seed numbers in SPEC.md.
- Re-introducing auto-assign "as an option".

## Verification
- Every milestone ends with the acceptance checklist from SPEC.md.
- Paste actual command output, not a summary.
