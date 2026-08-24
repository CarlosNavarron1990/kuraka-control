---
id: LL-001
title: A green test proves nothing unless its evidence chain is intact
applies_to: [test-engineer, code-reviewer, architect-reviewer, backend-developer, frontend-developer]
source: RETRO-REQ-20260823-S9
severity: HIGH
---

# LL-001 — Broken evidence chain (vacuous green)

Six traps in one cycle (REQ-20260823-S9), each severing one link of
STIMULUS → REACH → EXECUTE → OBSERVE → JUDGE: a spy that never attached (named
import), a subset assertion true on the empty set, a stimulus normalized away
client-side (`fetch` rewrites `..`), an oracle computed by the code under test,
a redundant path reproducing the observable (proven by mutation: 19/20 green
with the feature dead), and the inverse — a negative-AC grep tripped by a
comment.

**Rule:** apply the mechanical EC stamp in
`conventions/test-evidence-chain.md` to every negative/security/parity AC.
Prose warnings about "test quality" do not hold (8 cycles of evidence, rules/17
T0 history); the table check does.
