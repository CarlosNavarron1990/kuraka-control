---
id: LL-004
title: Structural precedence — choose signatures that cannot receive the wrong input
severity: PATTERN (positive)
applies_to: [architect-reviewer, backend-developer, po-analyst]
source: RETRO-REQ-20260825-S9B
---

# LL-004 — Structural precedence beats rule ordering (positive pattern)

**Incident it prevented:** the `jira-ticket-sync` class — an agent body
declares `**Phase:** 0` but the agent is on-demand; any classifier that READS
the body marker must then encode a precedence RULE ("tables win over markers"),
and rules get reordered, forgotten, or bypassed.

**The pattern (S9B D2):** instead of programming the precedence, choose a
signature that **cannot receive the wrong datum**:
`classifyAgents(kurakaRaw, agentIds)` takes no bodies, so `**Phase:**` cannot
enter the classification path — the bug is impossible **by construction**, not
corrected (commit `b1ad81b` body, "Precedencia ESTRUCTURAL"). Same family as
S9B D1's closed-enum-at-the-output with a TOTAL classification function (the
`AgentKey` lesson inverted), and as "parse, don't validate".

**When to reach for it:** any time a design needs a precedence/priority rule
between two data sources, first ask whether the lower-precedence source can be
excluded from the signature entirely. A rule needs enforcement forever; a
signature enforces itself.

**Verified generalizable this cycle:** the upstream-fix corollary — the
`pattern-detector` gap is fixed by adding it to the VAULT's table (FU-S9B-1),
and the app reclassifies it with zero code: fix the source, not the wiring.
