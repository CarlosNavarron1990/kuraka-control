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
5. **Token-forbidding grep** (a CAL that fires on a NAME: `readFile`,
   `highWaterMark`, `slice(`) → the CAL pair has THREE runs, not two:
   planted CALL hits · planted COMMENT/docstring containing the token does
   NOT hit · clean tree quiet. Achieve it by anchoring to call syntax
   (`\breadFile\(`) or by filtering comment lines
   (`| grep -vE '^\s*(//|\*|/\*)'`). The author re-runs the CAL AFTER
   writing docstrings, before reporting green. Third occurrence of the
   author's own comment tripping the author's own instrument in S7 alone:
   `highWaterMark` in `boundedRead.ts`'s docstring (CAL-3), `readFile` in
   `registryPathProbe.ts`'s (CAL-4), the stale comment `aylluRepository.ts:4-5`
   — all three caught only by re-executing the grep instead of assuming
   green. Three occurrences = mechanism, not a warning (LL-001 comment trap).

A verdict line without its CAL pair is not evidence. In a freeze or a review
report, a grep AC shipped without both runs pasted is a **finding** — the
code-reviewer verifies the pair as a table check (`review-checks` §10), the
same way EC stamps are verified: the table, not intentions.

## Live-data literals in frozen instruments (REQ-20260831-S6)

A numeric literal sourced from live data (a vault count, a row total, a
fixture cardinality) that enters a frozen AC or instrument is a claim BY THE
FREEZER — "reenvío = afirmación" (rules/19) applies to numbers exactly as to
behavior claims. Forwarding a figure from a self-report, digest or REQ into a
freeze without reproducing it produced S6's I-11: `689` (real: `700`) frozen
as the instrument's literal, so the instrument APPROVED the only violation it
existed to detect (A/B proved it: old pattern → exit 1 on a planted
`toBe(700)` — demonstrated false negative, not argued).

Rules, mechanical:

1. **Reproduce at freeze time.** Every live-data literal in an AC ships the
   pasted command (and output) the FREEZER ran — not the artifact it was
   copied from. No command ⇒ the literal cannot be frozen.
2. **CAL against the CURRENT truth.** The planted-violation half of the CAL
   pair must plant the current true value, and an A/B run with the STALE
   literal must FAIL to fire. An instrument calibrated against an outdated
   literal is calibrated to approve the violation.
3. **Prefer computing over freezing.** Where possible, rewrite the instrument
   as a pipeline that derives the expected value at check time from the
   source (ENMIENDA-4's two-stage shape: literals → assertion-line filter) —
   a point-in-time literal in a freeze starts decaying the moment live data
   changes.

**Digest figures are live-data literals too (REQ-20260901-S7).** A number the
orchestrator measured for the T1 digest is a claim of the orchestrator
(reenvío = afirmación): it carries its command + timestamp, and the store it
came from MUTATES during the cycle (`kuraka-backup.py` clears a platform's
`overrides/` when nothing diverges; `projects/` is gitignored, so no prior
state can be reconstructed). S7 digest: `skills 104` (real 86), `petsuite
bi-platform` (real mono) — the po-analyst re-measured, which is the exact
spend T1 exists to avoid. Rule: only STRUCTURAL facts enter a digest as
givens; every live count enters as `[MEDIDO <cmd> <ts> — re-medir al usar]`.

## Shape census — an instrument that recognizes shapes fails CLOSED (REQ-20260903-S7b)

**Check 6.** An instrument that classifies source lines by enumerated shapes
(a regex per assertion form, a list of allowed tokens) is blind to every shape
it did not enumerate — and blindness reads as `clean`. S7b F#1: the orphan
detector born in Story C saw `not.toHaveBeenCalled`; a negative written as
`expect(spy.mock.calls.filter(...)).toHaveLength(0)` walked past it — exit 0 on
a file WITH an orphan, reproduced — and the docstring's "positive control: see
test X" cited a test with no spy at all. The rule the cycle imposed on everyone,
broken inside the instrument that imposes it.

Mechanical requirements for any shape-classifying instrument in this project:

1. **Unknown shape on a known target ⇒ finding, never silence.** Every line
   that references a tracked target (a spy variable, a frozen token) and matches
   NO recognized shape is printed as `UNCLASSIFIED <file:line> <shape>` and the
   run exits non-zero (the detector uses exit 3). Adding shapes one by one is
   whack-a-mole; failing closed is the systemic fix.
2. **Declared scope.** The docstring states what the instrument does NOT look
   at, with today's count (detector: `vi.spyOn` only — 26/35 mock-using test
   files use `vi.fn`/`vi.stubGlobal` and are outside; FU-S7b-2).
3. **Census at authoring and at every review §13:** run the instrument over
   the whole tree, paste the `UNCLASSIFIED` count. Today: 0 on the 9 `vi.spyOn`
   files. A non-zero count is classified (new shape → recognized as neg/pos, or
   an explicit "not an assertion on the target") before the gate is trusted.
4. **The calibration comment is a pasted command, not a pointer.** "Positive
   control: see test X" is a claim about X (R-CUERPO); paste the planted-shape
   run and its exit code instead.

## Input-size scaling — "safe by construction" is a claim PER THREAT CLASS (REQ-20260903-S7b)

**Check 7.** A new parser/renderer over third-party content (markdown from
registered projects' files, diffs of vault overrides) is measured for
**cost**, not only for injection. S7b: react-markdown was verified against 31
hostile payloads (XSS: safe) and `components.img` made network fetches
structurally impossible (network: safe) — and the orchestrator told the user
"safe by construction". The GFM parser is **superlinear**: 16/32/64/128 KiB
tables → 75/203/796/2 549 ms (plain text 6/6/14/33 ms), while `MAX_READ_BYTES`
was 1 MiB = 8× the worst case measured. Nobody would have deduced it reading
the code; only 5.5 measured it.

Mechanical requirements, in the freeze §Instrumentos, for every dependency
that parses content the app does not author:

1. **Four doublings up to the read cap**, adversarial shape vs plain shape,
   wall-clock pasted as a table. "Adversarial" = the grammar's most expensive
   construct (GFM table, nested lists, pathological diff).
2. **Render/parse cap ≤ the largest size measured under the threshold** (this
   project: 100 ms per render). The cap is an **early return BEFORE the parser**
   (`markdown.tsx:66`: 1 075 ms → 0,001 ms), so the parser is unreachable, not
   merely avoided.
3. **The claim names its class.** "Safe by construction" is written as
   `safe(XSS) [VERIFICADO 31 payloads]` · `safe(network) [VERIFICADO components.img]`
   · `safe(cost) [MEDIDO tabla]` — three verdicts, never one word covering
   three measurements. An unmeasured class is `[SIN VERIFICAR]`.
4. **5.5 is not omittable** when the diff adds such a parser (extends LL-019's
   throw/Error criterion; FP-10).
