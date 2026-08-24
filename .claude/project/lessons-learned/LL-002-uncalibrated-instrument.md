# LL-002 — The uncalibrated instrument

**Source:** RETRO-REQ-20260824-INT §4.1 · **Date:** 2026-08-24 · **Severity:** HIGH

Five incidents in one cycle, one shape: a command produced a VERDICT without
ever being shown able to both fire and stay silent.

1. `grep "^<<<<<<<"` over legacy `git merge-tree` output (which prefixes
   markers with `+`) → "0 conflictos reales" announced to the user; real
   count 8 hunks (DIGEST-INT §B).
2. ESLint `exit=2` nearly ruled "broken config"; it was the measuring
   environment's own `ERR_MODULE_NOT_FOUND`.
3. S9's frozen grep I-7 — a dead gate in the union tree (16 legit hits vs a
   frozen 2-hit cap).
4. Phase 3 froze U-2 (3 doc-comment hits, can never pass) WHILE fixing I-7.
5. Phase 5 caught U-2 by re-running it.

S9's six vacuous-green traps are the same family for TESTS (LL-001). This is
the family for AD-HOC instruments: orchestrator verdicts, frozen grep ACs,
review greps, diagnostics.

**Fix shipped (mechanical, not prose):** the CAL pair —
`conventions/instrument-calibration.md` (hit-run + miss-run pasted next to
every verdict; exit-code provenance; re-calibration on tree divergence) +
`rules/19` R-CONTROL items 3–4 (framework, vault-mirrored) +
`review-checks/code-reviewer.md` §10 (the reviewer verifies the pair as a
table check).
