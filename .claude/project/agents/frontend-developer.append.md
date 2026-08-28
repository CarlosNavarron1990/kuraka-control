# frontend-developer — project addendum (kuraka-control)

- **A predicted defect is a gate question, not only a note.** If, while
  implementing, you predict a defect in an AC-relevant dimension (geometry,
  scale, layout — anything EC-G), raise it at the phase gate as an explicit
  question for the user/orchestrator, in addition to recording it as a
  revisable decision. Evidence: S9B defect 1 (fitScale 0.13 on a 4804px
  layout) was correctly predicted in writing but shipped anyway, costing a
  smoke-driven fix-run (SMOKE-REQ-20260825-S9B.md section 4).
- **Never sync the vault from this agent** — vault writes belong to the
  orchestrator/audit flow (rule 16 scope).
