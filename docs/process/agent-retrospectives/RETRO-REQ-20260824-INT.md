# Final Audit — REQ-20260824-INT-s1-s9

**Cycle:** REQ-20260824-INT-s1-s9 — integrate `origin/feat/s1-registry-projects` (S1–S5c, 39 commits) with `feat/s12-design-system` (S12 + S9, 7 commits) into one product on `feat/integration-s1-s9`
**Mode:** Reduced integration pipeline (1+2 combined per T3 · 3 · 4 · 5 · 6 · 6.8), user-approved
**Date:** 2026-08-24
**Pipeline as run:** 1+2 → 3 (T0 hard stop, re-cut = the freeze) → 4 → **6.8 (early, user-requested — process deviation, §4.6)** → 5 → 6 → 7
**Outcome:** Shipped in 2 commits — `6f4ba83` (merge, **two parents verified**: `b6047d4` + `c242d25`) and `e207fe5` (cycle artifacts; **zero source files** — `git diff --name-only 6f4ba83..e207fe5` shows only `docs/` + `.claude/project/`). **706 tests (583 backend + 123 frontend) from a 53 + 28 baseline.** All 6 gates exit 0 with `grep -ci failed` = 0 in both logs (T7). Smoke PASS: full menu, "Agentes" → `/ayllu` inside the shell, Triage with 6 real findings. One MEDIUM pre-existing finding (INT-2, §4.5).

---

## 0) Prior-Retro Application Check (RUN FIRST)

Reconciled from my `patch-ledger` agent memory (last reconciled at S9's close), each row's evidence command re-run this audit — not re-derived from the prior RETRO.

| Prior patch (file · change) | Applied? | Evidence (re-run this audit) |
|-----------------------------|:--------:|------------------------------|
| S12-A no-vault-sync guard (6 append files) | **YES (holding)** | `grep -c "Never sync the vault"` → `1` in all six |
| S9 AP-4 EC-stamp convention | **YES** | `test -f test-evidence-chain.md` + `grep -c "EC-M"` → `1` |
| S9 AP-5 post-mount checklist | **YES** | `grep -c "Post-mount checklist" final-auditor.append.md` → `1` |
| S9 AP-6 react profile (`<Link>` idiom) | **YES** | `grep -c "<Link" .claude/stack-profiles/react.md` → `1` |
| S9 AP-1/2/3 rules/17 (T1.1(f), T8 size, T4.1) | **YES, both copies** | `grep -c "T4.1"` → `1` mounted **and** vault |
| S9 AP-7 control-byte rule | **YES** | `grep -c "ontrol bytes" typescript.md` → `2`; python NUL byte-count over `.claude/project/**` → `0` (positive control fired) |
| S9 AP-8 LL-001 + INDEX row | **YES** | `grep -c "LL-001" INDEX.md` → `1` |
| **Pre-cycle `chown` gate (S9 §7, "blocking")** | **NO — cycle ran anyway** | `stat -f '%Su' node_modules …` → **`root`** on all four trees. Consequence realized: the smoke needed the PF-1 `cacheDir` workaround **again** (5th manifestation, smoke §4) and `npm run build` stayed blocked (PF-3, smoke §6) |
| SEC-3 size bound on doc reads | **NO (no S1/S2-registered-project reads happened; still a hard prerequisite)** | `grep -n 'MAX_.*SIZE' aylluRepository.ts` → no size bound (the `statSync` at :34 is the vaultRoot check, not a cap) |
| detect-patterns run (recommended at S9 close, 10 retros) | **NO** | `RECURRING-ISSUES.md` header still "Pass 1", `grep -c 'S9\|20260823'` → `0` — covers 5 retros; **6 newer retros exist** |

**Framework debts (counters for `/kuraka-harvest` — NOT appliable from this consumer project):**

- `OPEN FRAMEWORK DEBT` **FD-16** — vault `rules/16` namespaced/non-destructive rewrite. **Proposed in 3 retros: S12, S9, INT** (re-verified: vault `rules/16:61,68` still `rsync -a --delete` into shared paths; mounted copy identical). Past must-apply for two cycles. Mitigating fence still holding: zero subagent vault writes again this cycle (this RETRO written in-repo; the only vault writes are §6's rule-16-mandated mirror edits).
- `OPEN FRAMEWORK DEBT` **FD-ARKI** — arki seeds ESLint v9 flat config. **Proposed in 3 retros: S12, S9, INT** (`grep -ci 'eslint.config' <vault>/agents/arki.md` → `0`).
- `OPEN FRAMEWORK DEBT` **FP-1** — `gate_integrity.py` statement-boundary + quote-aware pipe scan. **Proposed in 2 retros: S9, INT** (`grep -c statement <vault>/hooks/gate_integrity.py` → `0`). At the ≥2 gate as of this retro.
- `OPEN FRAMEWORK DEBT` **FP-2** — split 3.9 into 3.9-early + 3.9-delta. **Proposed in 2 retros: S9, INT** (`grep -c '3.9-early'` → `0` in `skills/kuraka.md` and `kuraka-policies.md`). This cycle adds evidence: the un-enforced "blocking" chown gate (row above) is exactly what a mandatory 3.9-early environment check would have caught before Phase 1 — a retro guardrail written in prose did not hold, again.

Gate satisfied: every un-applied **project-layer** item is either applied (none were pending) or carries an explicit status above with the user-facing escalation in §7 (the `chown` needs `sudo` — a user action, not an agent apply). Framework items carry incremented counters. Ledger memory updated at close.

---

## 1) Summary

- **Total iterations:** **low.** Zero user-correction loops on the deliverable. One orchestrator self-correction loop *before Phase 1* (the "0 conflictos" false premise, §4.1 case 1 — corrected publicly in DIGEST-INT §B after the user had already approved the pipeline on it).
- **Main causes of rework:** (a) the false-premise outline correction; (b) a `git stash` mid-merge that destroyed `MERGE_HEAD` (caught by orchestrator verification, §4.3); (c) two more raw-NUL incidents (4th overall, §4.2) — both self-caught in-phase; (d) normal review surface (2 notable MINORs, no fix-run needed — APPROVED_WITH_MINOR).
- **Estimated preventable iterations:** **~0.5 loop** — the outline correction. R-CONTROL existed and was violated by its own framework's orchestrator; §6 ships the mechanical form (CAL pair) because the prose form demonstrably did not hold.
- **Headline:** the **uncalibrated-instrument family hit five times in one cycle** (§4.1) — including a false premise the user approved a pipeline on, and a freeze that fixed one dead gate while writing another. This is S9's vacuous-green family aimed at ad-hoc instruments instead of tests. §6 ships the CAL pair as a table check (LL-002).
- **Budget:** 563,308 tokens across 4 billed runs + 2 orchestrator phases at 0. One T0 **hard stop** correctly operated at Phase 3 (2.07×) — and §5.1 rules that this overrun *bought* Phase 4's in-band run.

---

## 2) Timeline of Rework

Root causes cite the checkpoint (`REQ-20260824-INT-s1-s9-state.json`), DIGEST-INT §B, the smoke doc, or a commit body. Commit-body verification lines are **orchestrator reproductions**, not agent self-reports (both bodies say so explicitly).

| Phase | Issue | Root Cause | Preventable? | Fix |
|-------|-------|-----------|--------------|-----|
| 0 (outline) | "0 conflictos reales" announced; user approved the pipeline on it. Real: 8 hunks in 5 files | `grep "^<<<<<<<"` over legacy `merge-tree` output which emits `+<<<<<<<` — a zero-match verdict with no positive control, R-CONTROL violated by the orchestrator itself (DIGEST §B: "el séptimo caso de esta familia") | **Yes** | Corrected in DIGEST §B before Phase 1; the merge was re-simulated by executing it. Mechanical fix: CAL pair (§6 AP-1/AP-5) |
| 0 (outline) | ESLint config measured `exit=2` both sides — near-ruled "broken" | `ERR_MODULE_NOT_FOUND` from the measuring environment, not the config (§4.1 case 2) | Near-miss (self-caught) | Exit-code provenance clause now in rules/19 item 3 (§6 AP-5) |
| 3 | 165,448 tok = 2.07× → **T0 hard stop** | Freeze demanded EXACT final content of 6 conflicted files with no union tree to read — every check needed `git show` per side (checkpoint `budget_note`; 5,013 tok/tool-use over 33 uses = genuine exploration, T10 detector negative) | **By design in hindsight** — §5.1 verdict | The re-cut WAS the freeze (checkpoint `recorte_para_fase_4`): Phase 4 read the freeze alone and ran in band |
| 3 | U-2 frozen as a dead gate (3 doc-comment hits, can never pass) — **while fixing I-7, S9's dead gate** | Authored instrument never calibrated against the tree it gates (§4.1 cases 3–4) | **Yes** | Caught by Phase 5 re-running it (e207fe5). CAL pair calibration-at-authoring now mandatory (§6) |
| 4 | `git stash` during the in-progress merge deleted `MERGE_HEAD` — the merge commit would have had ONE parent | Developer parked WIP with stash, unaware stash mutates merge state; nobody knew this repo is a vault **submodule** (`.git` is a file → `gitdir: ../.git/modules/kuraka-control`, verified this audit) | **Yes** | Orchestrator detected on verification, restored `MERGE_HEAD`; `6f4ba83` has both parents (reproduced: `git rev-list --parents -n 1`). Convention shipped (§6 AP-3) |
| 4 | Raw NUL written into `typescript.md` — **the file that contains the rule banning raw NULs** (4th occurrence overall; architect had reproduced it in the freeze in Phase 3, 3rd) | Not an agent "choosing" a delimiter this time: a `U+0000` in the tool-call JSON decodes to a raw NUL on write (checkpoint `NUL_reproducido`) — the injection point is **below the agent's intention**, so the convention can only detect, never prevent | Partially (detection worked) | Both self-caught and fixed in-phase — AP-7's byte-count habit converted silent→self-caught. Preventive form = a deterministic hook (§6 FP-3, proposed) |
| 6.8 | INT-2: main screen shows **0 of 32 projects** | Pre-existing schema drift, not the merge: `projectRegistry.ts:53` filters flat `projects/*.md`; the vault migrated to `projects/<slug>/registry.md` (32 dirs). Attribution verified: reader unchanged since `be2d476`; the vault evolved after S1 — S9's own Phase-7 `kuraka-backup.py` wrote the new scheme (smoke §5) | No test could catch it — all suites are fixture-bound | Follow-up story (high priority, §7). EC-V smoke rule shipped (§6 AP-4) |

---

## 3) Agent Findings

### orchestrator (Phases 0/6/6.8, 0 subagent tokens)

- **What failed (the cycle's most instructive failure):** violated R-CONTROL in its own outline — a zero-match verdict ("0 conflictos") with no positive control, presented to the user as a decision premise (the T9.1 class: "un usuario que decide sobre una premisa falsa no ha decidido"). Also proposed a wrong review oracle (remote-side equality) that would have flagged all 59 local-only-change files as anomalies — the architect corrected it to "each file equals the side that CHANGED it" (checkpoint `oraculo_corregido`). Credit: both were corrected in the record, publicly, before they could bill anything downstream.
- **What went right (a lot):** re-simulated the merge by executing it when the grep was proven broken; caught the lost `MERGE_HEAD` and restored it (and discovered the submodule fact no agent knew); Phase 6 coverage integrity at 0 tokens (`comm -23` both directions: no test file lost from either branch, 33 files = 9 + 26 − 2 shared); T7 held exactly (gates unpiped, absence-of-"failed" asserted); re-derived the disputed `--ag-` count in both trees (25 now AND at `b6047d4` — the freeze's "24" was imprecise, no introduced defect); NUL byte-counts at 0 over the four trees (commit body).
- **Instruction update:** the CAL pair (§6) — the mechanical form of the discipline the orchestrator already follows for *agents'* claims (T9), now binding for its **own** instruments.

### po-analyst (Phase 1+2 combined per T3 — 85,396 tok, in band)

- **What went right:** 7 tool uses, zero re-derivation — the digest did its job (telemetry `budget_note`). Real analytical catch: the digest §G named TWO divergent untracked files but the prompt only asked to reconcile `typescript.md`; it spotted that `RETRO-REQ-20260625-S5b-2.md` would be orphaned and added AC A7 (checkpoint `catch`). That AC later let the architect determine the local copy was byte-identical to the S5c retro — an erroneous copy, resolved deterministically.
- **What failed:** nothing recorded.
- **Instruction update:** none. Positive reinforcement: reading the digest's inventory against the prompt's ask — not just executing the ask — is the bar.

### architect-reviewer (Phase 3 — 165,448 tok, 2.07×, T0 hard stop)

- **What went right (high value):** **K2 BLOCKER** — the remote `backend/src/index.ts` is a `createApp()` factory with no top-level `listen`, and two test files import it counting on that; keeping the local S9 shape would have shipped a merge that compiles but breaks (checkpoint `K2_BLOCKER`). Caught **I-7** — S9's frozen grep is a dead gate in the union tree (16 legit hits vs the frozen 2-hit cap) — and re-pinned it with a positive control. Corrected the orchestrator's oracle for 59 files. Resolved the S5b-2 retro divergence deterministically (byte-identity). Self-caught its own NUL reproduction while writing the freeze.
- **What failed:** while fixing one dead gate it froze another — its own U-2 returns 3 doc-comment hits and can never pass (e207fe5). Same defect, same phase, same artifact. Also the imprecise "24" `--ag-` count. Both are §4.1's family: content fidelity was excellent (K2/K5 byte-faithful per Phase 5), **instrument** fidelity was the weak edge.
- **Instruction update:** §6 AP-2 — the freeze's grep ACs ship with their CAL pair, and the reviewer verifies the pair as a table. No budget patch: §5.1 rules the overrun was the right trade, and the T0 ladder handled it correctly.

### backend-developer (Phase 4, the merge — 184,957 tok, in band)

- **What went right:** implemented a 64-file, +17,730-line integration from the freeze alone (checkpoint `recorte_para_fase_4`) with **zero unexpected conflicts** (6f4ba83); 706 tests from a 53+28 baseline; INT-1 (AppShell wrap) exactly like the other four pages, with the R9 contradiction (GraphCanvas.test.tsx needs MemoryRouter) surfaced and explicitly authorized rather than silently done; reconciled `typescript.md` with all THREE rules where a naive merge would have lost half (6f4ba83 body).
- **What failed:** `git stash` during the in-progress merge — destroyed `MERGE_HEAD` (§4.3); wrote a raw NUL into `typescript.md`, the file carrying the anti-NUL rule (self-caught, §4.2). The stash (`stash@{0}: int-merge-typescript-md-wip`) is still un-dropped (verified this audit) — carried to §7.
- **Instruction update:** §6 AP-3 (`git-merge-discipline.md`): MERGE_HEAD invariant, two-parent check, submodule fact, stash hygiene.

### code-reviewer (Phase 5 — 127,507 tok, 1.06×)

- **What went right:** APPROVED_WITH_MINOR with the two findings that close this retro's loop: **U-2 is a dead gate** (re-ran it: 3 hits, all doc comments — Phase 3's instrument caught by Phase 5's discipline of running instead of reading), and **`ayllu.ts:4` carries a comment falsified by the merge** ("the only file that reads env.vaultRoot" — true in the isolated S9 tree, false in the union with 9 readers): an R-CUERPO trap aimed at every future reader (e207fe5). Confirmed K2/K5 byte-fidelity to the freeze and A-1 applied at all 3 sites; **proved** (not asserted) the GraphCanvas.test.tsx out-of-scope change inert — PromptViewer tests pass without Router before the merge and with it after. The T8/T9 digest cut the review from 17,730 lines to the 10 hand-edited files.
- **What failed:** nothing material.
- **Instruction update:** §6 AP-2 formalizes both catches as standing checklist rows (§10) so they stop depending on this reviewer having a good day — the same move S9 made with EC-I.

---

## 4) Systemic Issues

### 4.1 (HEADLINE) — Five uncalibrated instruments in one cycle; twelve in two

The five (DIGEST §B, checkpoint `I7_gate_muerto`, e207fe5):

1. **`grep "^<<<<<<<"` over legacy `merge-tree`** (emits `+<<<<<<<`) → "0 conflictos" — a pattern that could never match, feeding a user decision.
2. **ESLint `exit=2`** nearly read as "broken config" — it was the instrument's own `ERR_MODULE_NOT_FOUND`.
3. **I-7** (S9 freeze): a grep whose 2-hit cap was true in the authoring tree and false in the union tree it ended up gating.
4. **U-2** (INT freeze): a grep that can never pass — authored *while correcting case 3*.
5. Case 4 detected only because Phase 5 **ran** the instrument instead of reading it.

Add S9's six vacuous-green traps (LL-001) and the orchestrator's "raw: True" substring false positive: **twelve incidents in two consecutive cycles, one shape** — *a verdict produced by an instrument never shown able to both fire and stay silent*. S9 solved it for tests (EC stamp: a table the reviewer checks). These five are **not tests** — they are ad-hoc verifications in outlines, freezes, and diagnostics, and R-CONTROL's prose form was violated by the framework's own orchestrator *after* the rule existed. Per this project's standing evidence (T0's 8-cycles-of-prose history), the fix must be mechanical:

**The CAL pair (shipped, §6):** every ad-hoc verdict carries `[CAL hit: … miss: …]` — a pasted run where the instrument FIRES (planted violation / known-positive) and a pasted run showing the clean state on the tree it gates; exit-code verdicts carry stderr provenance (`ERR_MODULE_NOT_FOUND`/`ENOENT`/127 = INSTRUMENT-BROKEN, never RED); authored-for-later instruments (frozen grep ACs, gates) are calibrated at authoring **and re-calibrated when the gated tree diverges from the authoring tree** — the exact mechanism of cases 3 and 4. The reviewer verifies the pair as a **table check** (review-checks §10), the freeze cannot ship a grep AC without both runs pasted, and rules/19 R-CONTROL now carries items 3–4 (framework, vault-mirrored). This is T7's "every gate must be provably falsifiable" extended from pipeline gates to every instrument that renders a verdict.

### 4.2 — The NUL byte, fourth occurrence: the rule detects; it cannot prevent

S9: twice (story + production source). This cycle: the architect writing the freeze, and the developer writing `typescript.md` — **the file containing the rule that bans it**. The checkpoint's mechanism note (`NUL_reproducido`) explains the recurrence: a `U+0000` inside the tool-call JSON decodes to a raw NUL at write time. The agent *intends* the escaped form; the transport betrays it. A convention aimed at the agent's intention therefore cannot prevent this class — which is why AP-7 keeps "working" (both incidents were self-caught by its byte-count habit, silent→self-caught is real progress) while the incidents keep happening.

**Fifth occurrence, live, in this document:** the first draft of THIS retro
contained 3 raw NULs — this auditor wrote the escape sequence in the very
paragraphs describing the mechanism, and the tool-call JSON decoded it to the
raw byte on write. Caught by the same AP-7 byte-count habit (0 after fix,
positive control fired), spelled `U+0000` now. An auditor reproducing the
defect while documenting it is the strongest evidence yet that no amount of
awareness prevents this class — only a deterministic guard below the
write path does.

**What would make it preventive:** a deterministic PostToolUse hook on Write|Edit that byte-scans the written file for control bytes and rejects with a "re-write with the escape" message — the exact kuraka pattern of replacing manual discipline with hooks. Proposed as **FP-3** (framework: hooks live in the vault and wire through `settings.json`, which this auditor does not touch — configuration changes are not mine to make from a subagent).

### 4.3 — `git stash` destroyed the merge state; the objective of the cycle was the merge

`MERGE_HEAD` deleted mid-merge; undetected, `6f4ba83` would have had one parent and git would never record `feat/s1-registry-projects` as integrated — silently defeating the cycle's purpose while every test stayed green (no instrument in the pipeline looks at parent count). The orchestrator's verification pass caught it, restored `MERGE_HEAD`, and the commit has its two parents (reproduced this audit: `git rev-list --parents -n 1 6f4ba83` → 2 parents). The investigation also surfaced a load-bearing fact nobody knew: **kuraka-control is a git submodule of the vault** (`.git` is a file: `gitdir: ../.git/modules/kuraka-control` — verified). Shipped as a convention with 0-token orchestrator checks (§6 AP-3): MERGE_HEAD-exists before a merge commit, two-parents after, no stash/checkout/rebase while merging, and the submodule fact.

### 4.4 — A "blocking" retro guardrail did not block

S9 §7 declared the `chown` a **mandatory pre-cycle gate**. This cycle started anyway with all four trees still root-owned (verified §0), and paid twice: the smoke needed the PF-1 `cacheDir` workaround a **fifth** time, and PF-3 kept `npm run build` unexercised (smoke §6). Same lesson as §4.1 at the process level: a guardrail that is prose in a document nobody executes is not a gate. The mechanical home for it is FP-2's **3.9-early** (environment checks before Phase 1, hard-stop on failure) — this cycle is the second evidence entry on that debt's counter. Until harvested: §7 re-states it with its evidence command, and the next cycle's orchestrator must run it *as a command, not read it as advice*.

### 4.5 — INT-2: the second consecutive cycle where 6.8 caught what no suite could

Main screen: 0 of 32 projects. `projectRegistry.ts:53` filters flat `projects/*.md`; the vault migrated to `projects/<slug>/registry.md` — 32 directories, data present, reader one level short (smoke §5, line verified this audit). Every one of the 706 tests is fixture-bound, so the drift is structurally invisible to the suite; only contact with the *living* vault reveals it. Attribution is clean: pre-existing (reader unchanged since `be2d476`; the drift was created by the vault's own evolution — S9's Phase-7 backup wrote the new scheme). S9's SMOKE-1 was the same class (jsdom has no layout engine). Two cycles, two suite-invisible defects, both caught only by 6.8 — the empirical case for the smoke phase, and for **EC-V** (shipped, §6 AP-4): every screen's smoke row asserts ≥ 1 real record from the live vault or explains the emptiness. INT-2 itself: high-priority follow-up story (it is the product's main screen), with its own REQ — it changes the registry read contract (smoke §5's proposed fix).

### 4.6 — Process deviation, recorded: 6.8 ran before 5 and 6

At the user's request (wanting to see the app), the smoke ran right after Phase 4. The order was not respected and is recorded here rather than papered over. Outcome analysis: benign **in this instance, and provably so** — Phase 5 returned APPROVED_WITH_MINOR with no fix-run, and `git diff --name-only 6f4ba83..e207fe5` contains zero source files, so the tree the smoke validated IS the tree that shipped. The general rule stands: an early 6.8 is a **preview**; its verdict transfers to HEAD only via exactly this check (no post-smoke source changes) or a re-run. Had Phase 5 demanded fixes, the smoke would have been stale and needed re-execution.

### 4.7 — Telemetry: no consolidated file this cycle

No `REQ-20260824-INT-s1-s9-telemetry.json` was written (§8 completeness statement). Phases 1+2 and 3 have full entries in the checkpoint; Phases 4 and 5 have totals recorded only in the orchestrator session — this RETRO is now their durable record, a debt by the letter of GATE1. The HOOK-LOG rows (5 invocations, timestamps 17:20–19:04) prove no invocation went unrecorded. Cause: the checkpoint absorbed the telemetry role mid-cycle. Cheap fix for next cycle: keep per-run entries in the checkpoint if preferred, but emit the consolidated JSON at Phase 7 entry so the dashboard aggregator sees the cycle.

---

## 5) Workflow Improvements (Concrete)

### 5.1 — VERDICT on "pay in the freeze to save in the implementation": generalizable, under two conditions — not luck

**The evidence:** Phase 3 spent 165,448 (2.07×, hard stop) producing *exact, pasteable final content* for the 6 conflicted files because no union tree existed to read — every check was a two-sided `git show` (checkpoint `budget_note`). Phase 4 then read **the freeze alone** (checkpoint `recorte_para_fase_4`) and ran **in band at 184,957** over a 64-file, +17,730-line surface with **zero unexpected conflicts** (6f4ba83) and K2/K5 **byte-faithful** to the freeze (e207fe5). The K2 BLOCKER — an auto-merge that compiles but breaks two test files — was caught at the *gated* phase, where the user reviews, instead of surfacing mid-implementation or in Phase 6.

**Why it is a pattern and not luck:** the token transfer is roughly zero-sum (P3 ran ~85–115K over its 50–80K target; P4 would otherwise have paid the same two-sided exploration itself — it is the same reading, done once, by someone), but the **risk transfer is strictly positive**: the two-sided judgment happened where a BLOCKER could still change the plan, and Phase 4 became deterministic execution. The T0 ladder worked as designed — hard stop, cause recorded, and the "re-cut" WAS the freeze.

**The two conditions** (absent either, do not inflate the freeze):
1. The implementation target tree **does not exist yet** at freeze time (merge, scaffold, codegen) — so the two-sided read cost is unavoidable for *someone*, and paying it ungated is the worse position.
2. Resolution requires **semantic judgment between sides** (K2's factory-vs-listen), not mechanical union.

**The limit:** exhaustive content production has its own defect surface — the same Phase 3 shipped U-2 (a dead gate) and the imprecise "24" count. Paying for content bought fidelity of *bodies* while fidelity of *instruments* slipped. The pattern is safe only paired with §4.1's CAL discipline. **Counter-control from S9:** with an existing tree and a narrow read set, Phase 4a ran in band with a structural (non-pasted) freeze — ordinary cycles keep structural freezes. Proposed as **FP-4** (framework, `kuraka-policies.md`): a named "freeze-content mode" for treeless targets, budgeted at up to 2× Phase 3, legitimate only when the checkpoint records the Phase-4 read-set reduction before proceeding.

2. **Adopt the CAL pair everywhere a verdict is rendered** (§4.1): freezes ship grep ACs with both runs pasted; the orchestrator's own outline claims carry it (T9.1); reviewer checks the table (review-checks §10).
3. **Merge-cycle discipline** (§4.3): the three 0-token checks in `git-merge-discipline.md` become standing orchestrator steps whenever MERGE_HEAD exists.
4. **Early smoke = preview** (§4.6): its verdict transfers to HEAD only with the zero-source-diff check or a re-run.
5. **Run `detect-patterns` before the next cycle** — 11 retros exist after this one; RECURRING-ISSUES.md is Pass 1 over 5 retros, 6 retros stale. This was already recommended at S9's close and deferred; the CAL/NUL/EC families now span multiple cycles and are exactly what the pass is for.

---

## 6) Patches Proposed

**Applied during this Phase 7** (AP-*; project files edited directly; the one framework rule mirrored to the vault in the same session per rule 16 — surgical edits only, no `rsync`/`cp`, no `--delete`; verified byte-identical after):

- **AP-1** · Type: project-layer · Target: `.claude/project/conventions/instrument-calibration.md` (new) · Change: the CAL pair — hit-run + miss-run pasted next to every ad-hoc verdict; exit-code provenance; calibration at authoring + re-calibration on tree divergence; output-format verification. Evidence: `grep -c "CAL pair"` → 3.
- **AP-2** · Type: project-layer · Target: `.claude/project/review-checks/code-reviewer.md` · Change: new §10 — reviewer verifies every frozen grep AC's CAL pair (re-running any whose gated tree diverged) and re-verifies cardinality/uniqueness **comments** in merged files against the union tree (`ayllu.ts:4` class). Evidence: `grep -c "^## 10"` → 1.
- **AP-3** · Type: project-layer · Target: `.claude/project/conventions/git-merge-discipline.md` (new) · Change: MERGE_HEAD invariant (no stash/checkout/rebase mid-merge), pre-commit `MERGE_HEAD`-exists + post-commit two-parents checks, the submodule fact (`gitdir:` file), same-cycle stash hygiene. Evidence: `grep -c "MERGE_HEAD"` → 5.
- **AP-4** · Type: project-layer · Target: `.claude/project/conventions/test-evidence-chain.md` · Change: new **EC-V** section — live-boundary non-vacuity: one smoke row per screen asserting ≥ 1 real record from the live vault or an explained emptiness (INT-2's class). Evidence: `grep -c "EC-V"` → 2.
- **AP-5** · Type: **framework** (mirrored) · Target: `.claude/rules/19-evidence.md` **+ vault** `rules/19-evidence.md` · Change: R-CONTROL items **3** (exit-code provenance: instrument-broken ≠ red) and **4** (authored instruments calibrated at authoring, re-calibrated on tree divergence). Evidence: `grep -c "Exit-code provenance"` → 1 in both; `diff -q` → identical.
- **AP-6** · Type: project-layer (LL + INDEX row in the same change block) · Target: `.claude/project/lessons-learned/LL-002-uncalibrated-instrument.md` + `INDEX.md` row · Evidence: `grep -c "LL-002" INDEX.md` → 1. All written files byte-checked: 0 NULs, positive control fired.

**Proposed only** (framework tier — land via `/kuraka-harvest`; counters in my patch-ledger memory):

- **FD-16** · vault `rules/16` namespaced/non-destructive rewrite. *(Proposed in **3** retros: S12, S9, INT — two cycles past must-apply.)*
- **FD-ARKI** · arki seeds ESLint v9 flat config. *(Proposed in **3** retros: S12, S9, INT.)*
- **FP-1** · `hooks/gate_integrity.py` statement-boundary + quote-aware pipe scan. *(Proposed in **2** retros: S9, INT — at the must-apply gate.)*
- **FP-2** · split 3.9 → 3.9-early (env + gate liveness before Phase 1, **hard-stop on environment debt** — this cycle's un-enforced chown gate is the new evidence) + 3.9-delta. *(Proposed in **2** retros: S9, INT — at the must-apply gate.)*
- **FP-3** · **new** · vault `hooks/` control-byte guard: PostToolUse on Write|Edit byte-scans the written file for control bytes (starting with 0x00) and rejects with a "re-write with the escape" message. Rationale: 5 occurrences in 2 cycles — the 5th written by this audit itself into this RETRO's first draft (§4.2) — and §4.2's mechanism (JSON `U+0000` transport decode) makes prose structurally non-preventive — this is precisely the manual-discipline→hook class. *(Proposed in 1 retro. Not applied here: hooks wire through `settings.json`, configuration this auditor does not modify.)*
- **FP-4** · **new** · `kuraka-policies.md`: named "freeze-content mode" for treeless targets per §5.1's verdict — Phase 3 budget up to 2×, legitimate only with the Phase-4 read-set reduction recorded in the checkpoint before proceeding. *(Proposed in 1 retro.)*

---

## 7) Next-Requirement Guardrails

- **Mandatory pre-cycle check (now with its command — run it, don't read it):** `stat -f '%Su' node_modules backend/node_modules frontend/node_modules packages/contracts/dist` must print `xmn` ×4. Today it prints `root` ×4 (§0). Requires the user's `sudo chown -R xmn:staff …` — then `npm run build` exit 0 once. Until then PF-1 keeps taxing every smoke (5 manifestations) and PF-3 keeps `make build` unverifiable.
- **Mandatory merge-cycle checks:** the three `git-merge-discipline.md` commands (MERGE_HEAD-exists pre-commit, two-parents post-commit, no stash mid-merge). Drop `stash@{0}` (`int-merge-typescript-md-wip`) after `git stash show -p stash@{0}` confirms full representation — still present as of this audit.
- **Mandatory freeze checks:** every grep AC ships its CAL pair (AP-1/AP-2); any frozen instrument whose gated tree diverges is re-calibrated, not trusted.
- **Mandatory smoke checks:** EC-V row per screen (AP-4).
- **Open follow-ups:** **INT-2** (registry schema drift — HIGH, the main screen; own REQ: read contract change to `projects/*/registry.md`); **FU-8a** (`/ayllu` layout under the shell — sidebar narrows the canvas, compounding SMOKE-1 — plus unifying `activePath`); **3 MINOR from Phase 5** (incl. the `ayllu.ts:4` false comment and the U-2 dead gate, e207fe5); **SMOKE-1** (initial graph framing, carried from S9); **SEC-3** (size bound on doc reads — hard prerequisite before endpoints read registered-project files; still absent, §0); **PF-1/PF-3** (the chown, above); FU-1..FU-4 carried from RETRO-S9 §7.
- **Run `detect-patterns`** before opening the next REQ (see closing note).

---

## 8) Token & Latency Telemetry

**Telemetry completeness check:** **NOT complete — three debts, each justified:**
1. No consolidated `{REQ}-telemetry.json` — per-run entries for Phases 1+2 and 3 live in the checkpoint (full: tokens, tool uses, duration, budget notes, orchestrator-verified value); justification: the checkpoint absorbed the telemetry role for this reduced pipeline; the dashboard aggregator will flag the missing file until the next cycle emits one (§4.7).
2. Phases 4 and 5 carry `total_tokens` (orchestrator session record, now durable here) but no `tool_uses`/`duration_ms`; justification: recorded from the session at Phase 7 rather than per-invocation; HOOK-LOG bounds their wall-clock (P4 started 18:11:14, P5 18:58:19, P7 19:04:28).
3. Phases 6 and 6.8 are orchestrator-deterministic at 0 tokens with no duration — the standing S12 limitation, justified as in S9 §8.
No invocation went unrecorded: HOOK-LOG.jsonl holds exactly 5 rows for this session (po-analyst 17:20, architect 17:29, backend-developer 18:11, code-reviewer 18:58, final-auditor 19:04).

Ranked by `total_tokens` descending:

| Phase | Agent | Tokens | Tool uses | Duration | Produced | Notes |
|-------|-------|-------:|----------:|---------:|----------|-------|
| 4 | backend-developer | 184,957 | n/d | n/d (≤47 min wall) | merge `6f4ba83`: 6 conflicts + INT-1 + 706 tests | **In band** reading the freeze alone — §5.1's proof side |
| 3 | architect-reviewer | 165,448 | 33 | 11.9 min | SCHEMA-FROZEN + K2 BLOCKER + I-7 catch | **2.07× → T0 HARD STOP** (operated correctly); 5,013 tok/use = genuine two-sided exploration, T10 negative; re-cut = the freeze itself |
| 5 | code-reviewer | 127,507 | n/d | n/d (≤6 min wall) | APPROVED_WITH_MINOR; U-2 + `ayllu.ts:4` catches | 1.06× — T8/T9 digest cut 17,730 lines to 10 hand-edited files |
| 1+2 | po-analyst | 85,396 | 7 | 4.1 min | REQ (339 lines) + embedded stories, GATE0 PASS | In band (60–100K); A7 catch; digest working (12.2K tok/use, low use count) |
| 6 | orchestrator | 0 | — | n/a | coverage integrity: 33 test files, `comm -23` ×2, zero lost | Deterministic |
| 6.8 | orchestrator | 0 | — | n/a | Smoke PASS + INT-2 | Deterministic; **ran early** (§4.6), verdict transferred to HEAD via zero-source-diff proof |

**Totals:** **563,308** tokens across **4** billed runs (+2 orchestrator phases at 0) — for a 64-file, +17,730-line integration. Reference: S9's single feature cycle cost 1,857,626 across 15 runs; the reduced pipeline + freeze-content mode did real work here.

**Observations:**

- One exceedance (Phase 3), one hard stop, cause recorded **before** the next invocation, and the re-cut materially delivered (Phase 4 in band). This is T0 operating as an action for the second consecutive cycle.
- Tokens-per-tool-use again discriminated correctly: 5,013 (P3, exploration) vs 12,199 (P1+2, digest-fed synthesis — high but with 7 uses, the *intended* shape) — no re-paste signature anywhere.
- The two 0-token orchestrator phases again produced outsized value: the coverage integrity proof and the INT-2 discovery.

**Optimization backlog (carry into next cycle):**
- [ ] Emit the consolidated telemetry JSON at Phase 7 entry (§4.7).
- [ ] The chown gate — retires PF-1 (5 manifestations) and PF-3.
- [ ] INT-2 story (also kills the "empty main screen" tax on every future smoke).
- [ ] FP-1 hook precision (must-apply counter reached).

---

## What Went Well

- **The verification culture caught what the pipeline could not see:** the lost MERGE_HEAD (no gate looks at parent count), the false "0 conflictos" premise (corrected in public before Phase 1), the K2 compile-but-broken auto-merge, the U-2 dead gate (by running it), and INT-2 (by touching the living vault). Commit bodies explicitly separate orchestrator-reproduced facts from agent reports — rule 19 as practiced, not cited.
- **The freeze-content bet paid** (§5.1): zero unexpected conflicts, byte-faithful K2/K5, in-band Phase 4 over a 17,730-line surface.
- **Both NUL incidents self-caught in-phase** — S9's AP-7 converted the failure mode from silent to self-detected; FP-3 proposes converting it from detected to impossible.
- **Healthy gate use:** INT-1 escalated to the user at the Phase 3 gate with both positions argued (checkpoint `escalated_to_user`) instead of silently expanded or silently dropped — and the R9 test-file contradiction was authorized explicitly in the commit body.
- **706 tests, no test file lost from either branch** — proven by `comm -23` in both directions, not asserted.

---

## Confidence: HIGH

Every claim cites the checkpoint (including its `budget_note`/`oraculo_corregido`/`NUL_reproducido` fields), DIGEST-INT §B, the smoke doc, a commit body's orchestrator-verified list, or a command run during this audit (§0's evidence column; the two-parent, submodule, stash, owner, INT-2-line, and diff-scope checks were all reproduced here). No agent self-report is restated as fact. Soft spots, marked: (a) Phase 4/5 `tool_uses`/durations are unrecorded (telemetry debt 2); (b) §5.1's zero-sum token claim is an estimate over one cycle plus S9's control group — the risk-transfer half of the verdict is the evidenced half; (c) the third Phase-5 MINOR is counted from the user's cycle record but not itemized in any artifact this audit read.

---

> Per the Patch-A hard guard: this RETRO was written **in-repo only**; the only
> vault writes this audit performed are AP-5's rule-19 mirror **edits**
> (same-session rule-16 mirroring — python exact-string replacement, no
> `rsync`/`cp`, no `--delete`, verified byte-identical after). The cycle-state
> backup (`kuraka-backup.py`) is the **orchestrator's** closing step, not this
> agent's.
