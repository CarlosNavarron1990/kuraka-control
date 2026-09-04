# Test Evidence Chain — the EC stamp (mandatory for negative / security / parity ACs)

Source: RETRO-REQ-20260823-S9 §4.1. That cycle caught SIX vacuous-green traps —
five would have shipped a green suite that verified nothing; the fifth was
proven by mutation (extraction disabled → 19/20 tests still green). All six
severed one link of the same chain:

```
STIMULUS → REACH → EXECUTE → OBSERVE → JUDGE
```

## The rule (mechanical, not prose)

Every **negative**, **security**, or **parity** AC row in a test plan carries a
five-cell **EC stamp**. Each cell names a concrete mechanism or `N/A + reason`.
A missing or hand-waved cell is a Phase 3 finding — the reviewer verifies a
TABLE, not intentions.

| Cell | Question it answers | Canonical mechanism |
|------|--------------------|---------------------|
| **EC-R** (Reach) | Does the stimulus arrive UNMODIFIED at the SUT boundary? | Raw `node:http` for path/encoding vectors (`fetch` normalizes `..` client-side); an entry counter otherwise |
| **EC-X** (eXclusive execution) | Can ONLY the target path produce the observable? | Fixture where the redundant/reciprocal path cannot fire (S9 trap 5: reciprocal markers deduped into the same edge) |
| **EC-O** (Observe) | Is the instrument provably attached to the executed path? | Positive control: spy `toHaveBeenCalledTimes(>=1)` on the legit path; negative-AC greps hit a planted token. `vi.spyOn` does NOT intercept a NAMED import — pin the namespace-import form |
| **EC-I** (Independent oracle) | Is the expected value computed WITHOUT the code under test? | Parity/reference sides never reuse the production function they test (S9 trap 4: `dedupeEdges` on both sides) |
| **EC-N** (Non-vacuous) | Does the assertion FAIL on empty/degenerate input? | Subset assertions pair with a cardinality check (S9 trap 2: edge-subset passes on the empty set) |
| **EC-L** (Literal from freeze) | Is the user-visible string the test asserts the FROZEN one? | The literal is copied from the freeze (`§6` copy table) and the test cites its line (`// EC-L freeze §6:501`). A literal taken from the implementation is not evidence: S7b F#2 froze `title` = "cita el ciclo <cycle> (archivado)" (Spanish), the component shipped English in `title` + Spanish in an `aria-label` on a role-less `<span>` — and the test asserted the English. The test fixed the deviation. Fixing it surfaced two more English-only tooltips in the same file |

**Inverted trap (false positive):** a negative-AC grep also reads comments.
Never name a forbidden symbol in prose/comments of the file it is banned from;
re-run the grep after any comment edit (S9 trap 6, self-caught in Phase 4b).

## EC-M — mutation spot-check (orchestrator, Phase 6, 0 tokens)

For the top-risk ACs the plan NAMES its mutation targets: disable the
guard/extraction at a stated `file:line`, the suite MUST go red, restore
byte-identical (`git diff` empty), re-run green. This is the procedure that
proved S9's fifth trap (19/20 green with the feature dead).

## EC-V — live-boundary non-vacuity (smoke, Phase 6.8)

Fixture-bound suites cannot see contract drift against the LIVING vault:
INT-2 (main screen renders 0 of 32 projects — `projectRegistry.ts:53` expects
flat `projects/*.md`, the vault migrated to `projects/<slug>/registry.md`) was
invisible to all 706 green tests and surfaced only in the smoke. Second
consecutive cycle in which 6.8 caught a suite-invisible defect (S9: SMOKE-1).

Rule: the smoke checklist carries one EC-V row per screen — the screen shows
>= 1 REAL record from the live vault, or the emptiness is itself explained.
This is EC-N applied at the system boundary: an unexplained empty state on a
resource the vault demonstrably populates is a FINDING even when every gate
is green.

## EC-G — geometry invariants are unobservable in jsdom (test plan, Phase 2.5 + smoke, Phase 6.8)

jsdom has no layout engine. Any AC whose truth depends on a layout metric —
pixel sizes, aspect ratios, computed scales/transforms, grid occupancy,
viewport containment — is **stamped `EC-G` at test-planning time** and is NOT
claimable by a unit/integration test (a green suite is vacuous for it).

Every `EC-G` AC carries a **mandatory 6.8 measurement row**: a NUMBER read
from the real DOM (`getBoundingClientRect`, the applied `transform` matrix,
grid column occupancy arithmetic) compared against the expected value — never
a visual impression.

Evidence (4 consecutive cycles of 6.8 catching what the suite could not; 3 of
them geometry): S9 SMOKE-1 (framing), INT-2 (live-boundary, the EC-V class),
S9B defects 1-3 (fitScale 0.13 on a 4804px layout; an empty grid column with a
backdrop 288px wider than its content; a transient 0.646 scale latched where
0.447 was correct) — the suite was green in every case
(SMOKE-REQ-20260825-S9B.md section 4).

## EC-T — a negative spy assertion needs a positive twin on the SAME target (Phase 4/6 author · Phase 5 review)

`expect(spy).not.toHaveBeenCalled()` proves nothing on its own: it also passes
when the spy is bound to an object the module under test never touches. S7
(REQ-20260901-S7, Fase 5 F#2): `boundedRead.ts` imported `* as fsp`, its test
spied on the DEFAULT export — different objects, the spy never saw a call, and
the central SEC-3 invariant ("throw BEFORE readFile") was green with ANY
implementation. Reproduced at 0 tokens: `import * as ns from "node:fs"` keeps
the original `readFileSync` after `fs.readFileSync = spy` (node, S7 Phase 7).

**Rule (mechanical):** for every `vi.spyOn(obj, "method")` that is asserted with
`not.toHaveBeenCalled*`, the same file carries at least one
`expect(<spy on obj.method>).toHaveBeenCalled*()` on a path that MUST call it.
The twin is the calibration: it is the only assertion that fails when the
binding drifts (S7 re-calibration: binding broken → exactly 1 test red, the
twin; the negative stayed green).

**Instrument:** `python3 .claude/project/scripts/orphan-negatives.py <test files>`
— exit 1 lists every `ORPHAN <file> target=<obj.method>`. Calibrated 2026-09-02:
planted (twin removed from `boundedRead.test.ts`) → 2 ORPHAN hits; clean S7 tree
→ 2 REAL orphans still open (`boundedRead.test.ts` `fs.readFileSync` sync path,
`backend/tests/ayllu-routes.test.ts:168`), registered as FU-S7-3 for S7b.
Run it over the diff's test files at Phase 5 (`review-checks` §13) and before
any Phase 4/6 green; an orphan is an IMPORTANT finding, not a note.
