---
applies_to: [po-analyst, story-refiner, architect-reviewer, final-auditor]
severity: MEDIUM
---

# LL-005 — The nominal INCLUIDO: a coverage row that passes the count and lies

**Incident (S9C, H5):** the R-DERIVA coverage table (46 rows, no gaps, count
check passed with the source open) carried two rows marked `INCLUIDO` for edge
labels — and zero edges carry a label today (`AylluEdge = {from,to}`, no text;
positive control: `AylluSkillLink.kind` exists). A mechanism with zero live
instances was recorded as an included feature. Without the Phase 3 coverage
AUDIT the smoke would have hunted visible labels and reported a FALSE defect.

**The lesson:** a coverage table has two failure modes and two distinct
instruments. The **count check** catches a MISSING row; only the **coverage
audit** (R-CUERPO applied per row: each data-dependent `INCLUIDO` cites one
live instance) catches a row that LIES about its disposition. Counting rows
never detects a row that lies.

**Fix shipped (RETRO-S9C):** `MECANISMO` added to the closed disposition enum
(mechanism shipped + fixture-tested, zero live instances, downstream
instruments told not to expect live ones) + per-row audit in
`conventions/derivation-coverage.md` and rules/19 R-DERIVA (mirrored).
