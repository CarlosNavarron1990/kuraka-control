---
id: LL-003
title: Derived artifact loses source requirements — derivation coverage is mandatory
severity: HIGH
applies_to: [orchestrator, po-analyst, story-refiner, architect-reviewer, final-auditor]
source: RETRO-REQ-20260825-S9B
---

# LL-003 — A derived artifact silently loses requirements of its source

**Incident (S9B root cause):** `INPUT-S9-ayllu-map.md:50` omitted 2 of the 7
elements `ROADMAP §A7` asked for, and never encoded the prototype's region
hierarchy. The orchestrator took the INPUT as the complete source; **every gate
validated against the INPUT, none against its origin** — so the loss was
structurally invisible. Cost: one full extra cycle (S9B) + a 110,664-token
discarded analysis (checkpoint `causa_raiz_registrada`).

**Why it is a NEW class:** in the CAL family (LL-002) an instrument exists and
is miscalibrated. Here **no instrument exists** — nothing checks that a
derivation conserves its source's requirements.

**The mechanical fix (not prose):** every derived artifact ships a coverage
table (one row per enumerable source item, disposition
`INCLUIDO | EXCLUIDO(decision citada) | DIFERIDO(FU-id)`), the orchestrator
runs the row-count == item-count check at 0 tokens with the SOURCE open, and
GATE0 opens the source at least once per cycle. Full rule:
`conventions/derivation-coverage.md`; framework twin: rules/19 **R-DERIVA**.
