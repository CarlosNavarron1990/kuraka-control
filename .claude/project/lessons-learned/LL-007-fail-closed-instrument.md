---
id: LL-007
title: A shape-enumerating instrument is blind to what it did not enumerate — fail closed, declare scope
applies_to: [backend-developer, frontend-developer, test-engineer, code-reviewer, architect-reviewer]
source: RETRO-REQ-20260903-S7b
severity: HIGH
---

# LL-007 — The silent instrument: `clean` because it did not look

**Incident (S7b, Fase 5 F#1):** the orphan-negative detector built in Story C
recognized `expect(spy).not.toHaveBeenCalled`. A negative written as
`expect(spy.mock.calls.filter(...)).toHaveLength(0)` was invisible to it —
exit 0 on a file WITH an orphan, reproduced. Its docstring claimed a positive
control by pointing at a test that has no spy. Two stories earlier the same
detector had caught a real orphan the agent introduced (`fs.stat`, Story A) —
it worked exactly as far as its enumerated shapes reached, and not one line
further.

**Rule:** any instrument that classifies lines by enumerated shapes (assertion
forms, allowed tokens) treats an unrecognized shape on a tracked target as a
FINDING (`UNCLASSIFIED`, non-zero exit — the detector uses 3), declares in its
docstring what it does not look at with today's count (here: `vi.fn` /
`vi.stubGlobal` mocks, 26/35 files), and pastes its calibration run (planted
shape → HIT, tree → count) instead of pointing at a test.

**How to apply:** author → run the census over the whole tree before shipping
the instrument; reviewer §13 → paste the `UNCLASSIFIED` count for the diff's
tests; orchestrator → an instrument run with no targets is exit 2, never
`clean`. Convention: `instrument-calibration.md` check 6.
