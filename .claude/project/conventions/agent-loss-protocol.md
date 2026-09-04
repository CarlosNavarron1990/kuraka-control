# Agent-loss protocol — an abnormal agent end makes the working tree UNTRUSTED

**Class it closes:** an agent invocation ends without a usable final report —
API error (S9B fix-run 1, tokens unrecorded) or output truncation (S9C 4b:
332,182 tokens, 117 tool uses, report cut before the summary). The work may be
complete, partial, or half-edited; the report cannot tell you which.

Two incidents in two consecutive cycles. S9C was recovered with ZERO rework;
this convention makes that recovery the mechanical default instead of a good
session.

## The protocol (orchestrator, before any fix-run or re-invocation)

1. **A missing/truncated report is evidence of NOTHING** (R-CUERPO: a report
   is not the body). Never treat absence of a report as absence of work, and
   never re-invoke blind — a re-run over a half-edited tree compounds the damage.
   The last message cuts BOTH ways: it can also **understate / SUBESTIMAR**
   what landed (S7b Story D, cut by a 429: "now I add the route" — the route
   was already at `projectAgents.ts:47`, live 200 / 25 177 B). Trusting it would
   have duplicated the route. The tree is the only state, in both directions.
2. **Verify the tree from zero, deterministically (0 tokens):**
   - `git status --porcelain` + `git diff --stat <baseline>` → touched set
     **vs the freeze's authorized set** (extra file ⇒ BLOCKER, T9);
   - NUL byte-count on every touched file, with positive control;
   - re-run ALL frozen instruments (freeze §Instrumentos) EXACTLY as frozen;
   - every gate unpiped, asserting its own exit code (T7);
   - LOC caps over the authorized set.
3. **Only then classify:** complete → proceed; partial → delta fix-run per T10
   listing ONLY the missing ACs; corrupted → revert the touched set, re-invoke
   fresh.
4. **Precondition (this is the real lesson of S9C):** the protocol is only
   executable because the freeze is a VERIFICATION CONTRACT — authorized file
   set with caps (§6), instruments with exact commands (§7), invariant→test
   table (§8). A freeze lacking these cannot survive a mid-edit cut. Treat
   their presence as a Phase 3 exit criterion, not a nicety.

**Evidence:** S9C 4b truncated at the end — orchestrator verified files, LOC,
caps, NUL, gates and DOM from zero (commit c08dd95 body); everything complete,
zero rework. S9B fix-run 1 (API loss) was re-launched without this inventory.
