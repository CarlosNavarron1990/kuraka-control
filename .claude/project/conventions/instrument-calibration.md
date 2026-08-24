# Instrument calibration — the CAL pair (kuraka-control)

**Scope:** every AD-HOC verification whose output becomes a claim — an
orchestrator outline/gate verdict, a frozen grep AC in a freeze, a review
grep, a diagnostic command. Automated tests have their own discipline
(`test-evidence-chain.md`, the EC stamp); this convention covers everything
that is NOT a test but still produces a verdict.

Born from five incidents in one cycle (REQ-20260824-INT), on top of S9's six
vacuous-green traps — same family, different instrument class:

1. `git merge-tree` + `grep "^<<<<<<<"` → "0 conflictos reales" announced to
   the user; legacy merge-tree emits `+<<<<<<<`, so the pattern could never
   match. Real count: 8 hunks (DIGEST-INT §B).
2. ESLint measured at `exit=2` on both configs, nearly ruled "broken config";
   it was `ERR_MODULE_NOT_FOUND` from the measuring environment itself.
3. S9's frozen grep I-7 (`env.vaultRoot` ≤ 2 hits) was a DEAD GATE in the
   union tree: 16 legitimate hits from the remote `?? env.vaultRoot` idiom.
4. Phase 3, while fixing that dead gate, froze another: its own U-2 returns
   3 doc-comment hits and can never pass (e207fe5).
5. Phase 5 caught U-2 — by re-running it, not by reading it.

## The rule

A command's verdict is EVIDENCE only when the instrument is **calibrated** —
shown able to BOTH fire and stay silent. Record the calibration as a CAL pair
next to the verdict:

```
[CAL hit:  <cmd + output where the instrument FIRES — planted violation or known-positive>
     miss: <cmd + output on the clean/current target — the expected quiet state>]
```

Mechanical checks (each maps to an incident above):

1. **Zero-match / absence claim** → positive control (rules/19 R-CONTROL):
   the same pattern run where it MUST match, pasted.
2. **Exit-code verdict** → provenance: a nonzero exit requires pasting the
   first line of stderr. `ERR_MODULE_NOT_FOUND`, `ENOENT`, exit 127,
   "command not found" = **INSTRUMENT-BROKEN**, never RED (and never GREEN).
3. **Authored-for-later commands** (frozen grep ACs, gate commands) →
   calibrated at authoring time: run against a planted violation (must HIT)
   and against the tree they will gate (must show the clean state). **Re-run
   the calibration whenever the gated tree diverges from the authoring tree**
   (a merge, a large diff): I-7 was true in the S9 tree and false in the
   union tree.
4. **Output-format assumption** → verify the format before trusting the
   pattern (`merge-tree` legacy prefixes markers with `+`).

A verdict line without its CAL pair is not evidence. In a freeze or a review
report, a grep AC shipped without both runs pasted is a **finding** — the
code-reviewer verifies the pair as a table check (`review-checks` §10), the
same way EC stamps are verified: the table, not intentions.
