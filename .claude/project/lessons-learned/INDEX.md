# Lessons Learned — INDEX (kuraka-control)

No lessons yet (greenfield). Each RETRO that produces a durable, project-scoped
lesson gets an `LL-NNN-<slug>.md` file and a row here.

| ID | Date | Title | Source RETRO | Severity |
|----|------|-------|--------------|----------|
| [LL-001](LL-001-broken-evidence-chain.md) | 2026-08-24 | Broken evidence chain (vacuous green) — EC stamp is mandatory | RETRO-REQ-20260823-S9 | HIGH |
| [LL-002](LL-002-uncalibrated-instrument.md) | 2026-08-24 | Uncalibrated instrument — CAL pair mandatory for ad-hoc verdicts | RETRO-REQ-20260824-INT | HIGH |
| [LL-003](LL-003-derived-artifact-requirement-loss.md) | 2026-08-28 | Derived artifact loses source requirements — derivation coverage table mandatory | RETRO-REQ-20260825-S9B | HIGH |
| [LL-004](LL-004-structural-precedence.md) | 2026-08-28 | Structural precedence — signatures that cannot receive the wrong input (positive pattern) | RETRO-REQ-20260825-S9B | PATTERN |
| [LL-005](LL-005-nominal-included-row.md) | 2026-08-30 | Nominal INCLUIDO — a coverage row the count check passes but that lies; per-row audit mandatory | RETRO-REQ-20260829-S9C | MEDIUM |
| [LL-006](LL-006-orphan-negative-assertion.md) | 2026-09-02 | Orphan negative — `not.toHaveBeenCalled` on a spied target without a positive twin cannot fail on a wrong binding; detector script + review §13 | RETRO-REQ-20260901-S7 | HIGH |
| [LL-007](LL-007-fail-closed-instrument.md) | 2026-09-04 | Silent instrument — a shape-enumerating detector treats unknown shapes as findings (exit 3), declares scope, pastes calibration | RETRO-REQ-20260903-S7b | HIGH |
| [LL-008](LL-008-safety-claim-per-threat-class.md) | 2026-09-04 | "Safe by construction" per threat class — parser scaling table in the freeze; render cap before the parser | RETRO-REQ-20260903-S7b | MEDIUM |

## Seed lessons carried from the framework (context, not incidents)
- **Append-path correctness** — agent overrides must live at
  `.claude/project/agents/<agent>.append.md` (mount-respected), NOT
  `.claude/agents/*.append.md` (mount-excluded). From the sie_v2 triage
  (2026-06-06): patches authored at the wrong path were inert.
