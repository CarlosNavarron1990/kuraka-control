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

**Inverted trap (false positive):** a negative-AC grep also reads comments.
Never name a forbidden symbol in prose/comments of the file it is banned from;
re-run the grep after any comment edit (S9 trap 6, self-caught in Phase 4b).

## EC-M — mutation spot-check (orchestrator, Phase 6, 0 tokens)

For the top-risk ACs the plan NAMES its mutation targets: disable the
guard/extraction at a stated `file:line`, the suite MUST go red, restore
byte-identical (`git diff` empty), re-run green. This is the procedure that
proved S9's fifth trap (19/20 green with the feature dead).
