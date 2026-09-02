---
id: LL-006
title: A negative spy assertion is blind without a positive twin on the same target
applies_to: [backend-developer, frontend-developer, test-engineer, code-reviewer, architect-reviewer]
source: RETRO-REQ-20260901-S7
severity: HIGH
---

# LL-006 — The orphan negative: `not.toHaveBeenCalled()` that cannot fail

**Incident (S7, Fase 5 F#2):** `boundedRead.ts` imported `* as fsp`; its test
spied on the default export of `node:fs/promises`. Different objects. The spy
never observed a call, so `expect(spy).not.toHaveBeenCalled()` — the central
SEC-3 invariant (throw BEFORE reading an oversized file) — was green with ANY
implementation. Found by the code-reviewer building a positive control under
vitest (`toHaveBeenCalledTimes(1)` → "got 0 times") instead of arguing it.

**Calibration (orchestrator, reproduced):** binding broken → exactly ONE test
red, the new positive twin; the negative stayed green. The twin is what gives
the negative meaning.

**Rule:** every `vi.spyOn(obj, "m")` asserted negatively has a positive
`toHaveBeenCalled*` twin on the same `obj.m` in the same file. Instrument:
`python3 .claude/project/scripts/orphan-negatives.py <test files>` (exit 1
per orphan; calibrated both ways 2026-09-02). Review: `review-checks` §13.
Convention: `conventions/test-evidence-chain.md` EC-T.

**Open at S7 close (FU-S7-3, S7b):** `boundedRead.test.ts` sync path
(`fs.readFileSync`) and `backend/tests/ayllu-routes.test.ts:168`.
