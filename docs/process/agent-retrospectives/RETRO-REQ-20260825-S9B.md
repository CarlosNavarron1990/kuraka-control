# Final Audit — REQ-20260825-S9B-jerarquia-canvas

**Cycle:** REQ-20260825-S9B — canvas hierarchy derived from the mount (`/ayllu`: 18 raw lanes → 5 titled regions, cycle ordered by phase)
**Mode:** Normal reduced (1+2 combined · 3 · 4a · 4b · 5 · 6.8), user-confirmed 2026-08-25 (checkpoint `pipeline_confirmado`)
**Date:** 2026-08-28
**Pipeline as run:** [1+2 **discarded** by user scope change] → 1+2 → 3 → 4a → 4b → fix-run 1 (lost to API error) → 6.8-driven fix loop → 5 → fix-runs 2–3 → 6.8 PASS → 7
**Outcome:** Shipped in 1 commit (`b1ad81b`, 30 files, +3,001/−187). **755 tests (604 backend + 151 frontend) from 709.** All 6 gates exit 0. Smoke PASS after 3 fix-runs it motivated (SMOKE-REQ-20260825-S9B.md §2), against the real vault in real Chromium: 12 cycle / 3 entry / 7 on-demand / 1 unclassified, applied scale 0.4456 vs 0.447 expected, zero hardwired ids **with positive control**.

---

## 0) Prior-Retro Application Check (RUN FIRST)

Reconciled from my `patch-ledger` agent memory (last reconciled at INT's close); every row's evidence command **re-run this audit**, outputs below — not re-derived from RETRO-INT.

| Prior patch (file · change) | Applied? | Evidence (re-run this audit) |
|-----------------------------|:--------:|------------------------------|
| INT AP-1 CAL-pair convention | **YES — and load-bearing** | `grep -c "CAL pair" instrument-calibration.md` → `3`. Second consecutive cycle in use: Phase 3 calibrated 4 greps with it (checkpoint F4) |
| INT AP-2 review-check §10 | **YES** | `grep -c "^## 10" review-checks/code-reviewer.md` → `1` |
| INT AP-3 git-merge discipline | **YES** | `grep -c "MERGE_HEAD" git-merge-discipline.md` → `5` |
| INT AP-4 EC-V smoke rule | **YES** | `grep -c "EC-V" test-evidence-chain.md` → `2` (pre-edit) |
| INT AP-5 rules/19 items 3–4 (framework, mirrored) | **YES, both copies** | `grep -c "Exit-code provenance"` → `1` mounted **and** vault; `diff -q` → identical |
| INT AP-6 LL-002 + INDEX row | **YES** | `grep -c "LL-002" INDEX.md` → `1` |
| **INT-2** (registry schema drift, HIGH) | **CLOSED** | `grep -n 'registry.md' projectRegistry.ts` → reads `projects/<slug>/registry.md` (`:63`), per-entry fault tolerance (`:78`) |
| **SMOKE-1** (initial graph framing, carried since S9) | **CLOSED by this cycle** | D5 clamp floor `min(MIN_SCALE, fitScale)` + smoke row 6: applied scale `0.4456` vs `0.447` expected, 5 regions `dentro: true` |
| Pre-cycle `chown` gate | **NO — 3rd cycle running root-owned** | `stat -f '%Su'` on the 4 trees → `root` ×4, again |
| stash@{0} `int-merge-typescript-md-wip` drop | **NO** | `git stash list` → still present |
| SEC-3 size bound on doc reads | **NO** | `grep -n 'MAX_.*SIZE' aylluRepository.ts` → no size bound |
| detect-patterns run | **NO — 3rd deferral** | 11 retros on disk (12 with this one); `grep -c 'S9\|INT' RECURRING-ISSUES.md` → `0` (still Pass 1 over 5 retros) |

**Framework debts (counters for `/kuraka-harvest` — NOT appliable from this consumer project; each re-verified this audit):**

- `OPEN FRAMEWORK DEBT` **FD-16** — vault `rules/16` namespaced/non-destructive rewrite. **Proposed in 4 retros: S12, S9, INT, S9B** (`rules/16:61,68` still `rsync -a --delete`). Three cycles past must-apply. Fence held again: this RETRO written in-repo; the only vault writes are §6's rule-16 mirror edits.
- `OPEN FRAMEWORK DEBT` **FD-ARKI** — arki seeds ESLint v9 flat config. **Proposed in 4 retros** (`grep -ci 'eslint.config' arki.md` → `0`).
- `OPEN FRAMEWORK DEBT` **FP-1** — `gate_integrity.py` statement-boundary pipe scan. **Proposed in 3 retros: S9, INT, S9B** (`grep -c statement` → `0`). Past must-apply.
- `OPEN FRAMEWORK DEBT` **FP-2** — 3.9-early/3.9-delta split. **Proposed in 3 retros** (`grep -c '3.9-early' skills/kuraka.md` → `0`). Past must-apply. New evidence: the chown gate failed to block a **third** cycle.
- `OPEN FRAMEWORK DEBT` **FP-3** — control-byte PostToolUse hook. **Proposed in 2 retros: INT, S9B** — **at the must-apply gate** (`ls hooks/` → no control-byte hook). This cycle: 0 new NUL incidents (all §6 writes byte-checked at 0, positive control fired) — detection discipline holding, prevention still absent.
- `OPEN FRAMEWORK DEBT` **FP-4** — "freeze-content mode" in `kuraka-policies.md`. **Proposed in 2 retros: INT, S9B** — at the gate (`grep -c 'freeze-content'` → `0`). §5.1 of this retro adds the budget-model evidence.

Gate satisfied: every prior project-layer patch is applied and verified; the three NO rows are user actions (`sudo chown`, stash drop) or an orchestrator step (detect-patterns — escalated to must-run, closing note) with commands restated in §7. Ledger memory updated at close.

---

## 1) Summary

- **Total iterations:** **medium.** One user scope change that **discarded a full Phase 1+2 analysis** (110,664 tokens), plus 3 smoke-motivated fix-runs (one additionally lost to an API error). Zero corrections against the final deliverable.
- **Main causes:** (a) **the root cause** — `INPUT-S9-ayllu-map.md:50` lost 2 of ROADMAP §A7's 7 elements and the prototype's region hierarchy, every gate validated against the INPUT, and the loss surfaced only when the user re-opened the prototype (§4.1); (b) three geometry defects invisible to jsdom, found only by 6.8 measurement (§4.2); (c) two false premises forwarded/frozen without opening the body (§4.3).
- **Estimated preventable iterations:** **~1.5 loops** — the discarded analysis + the scope-change replan were fully preventable by a derivation check that did not exist (now does: R-DERIVA, §6); the 6.8 fix loop was NOT preventable by any test (jsdom has no layout engine) — its cost is the price of the only instrument that can see geometry, and defect 1 was even predicted in writing by the implementer.
- **Headline:** a **new failure class**, distinct from CAL: not a miscalibrated instrument but a **missing** one — nothing verified that a derived artifact conserved its source's requirements. Cost: one entire cycle (S9B exists because S9 shipped an incomplete derivation as if complete). §6 ships the mechanical form (coverage table + 0-token count check), per this project's standing evidence that prose does not hold.
- **Budget:** 1,156,440 recorded tokens across 8 recorded runs (9 invocations; fix-run 1 unrecorded, API error). Re-derived against the policy bands: **7 of 8 recorded runs over target** (the cycle record said 6 of 9 — the delta is Phase 5 at 1.29× of the 70–120K band). §5.1's verdict: the bands mis-price empirical phases; the only unambiguous waste traces to the derivation gap, not to any overrun.

---

## 2) Timeline of Rework

Root causes cite the checkpoint (`REQ-20260825-S9B-state.json`), the smoke doc, the commit body (`b1ad81b` — its verification list is orchestrator reproductions, stated in-body), or a command run this audit. HOOK-LOG.jsonl bounds the wall-clock (9 agent rows for this cycle: po-analyst 02:24/02:48, architect 02:58, backend-dev 11:27, frontend-dev 11:36/12:00 on 08-25; code-reviewer 22:54, frontend-dev 23:01/23:21 on 08-28).

| Phase | Issue | Root Cause | Preventable? | Fix |
|-------|-------|-----------|--------------|-----|
| 1+2 (first run) | Full analysis (110,664 tok) **discarded** by user scope change: "toggles + arcos + encuadre" → "jerarquía derivada del mount" | `INPUT-S9-ayllu-map.md:50` omitted 2/7 ROADMAP §A7 elements + the region hierarchy; orchestrator took the derived INPUT as the complete source; **all gates validated against the INPUT, none against its origin** (checkpoint `causa_raiz_registrada`) | **Yes** — a coverage-table count check at derivation time costs ~0 and catches exactly this | R-DERIVA + `derivation-coverage.md` (§6 AP-1/AP-4). Salvage was real: D5 (clamp) and the D2 lane analysis survived into the new REQ (checkpoint `budget_note`) |
| 3 | Orchestrator premise **false**: "ayllu-parity.test.ts compara campo a campo" — forwarded from REQ note N2 **without opening the file** | R-CUERPO violated by the forwarder: re-asserting a note as fact. Reality: `agents: Array<{ id: string }>` (claim cited `:76` pre-cycle; **re-verified this audit at `:83`** post-cycle — body confirmed, line drifted) | **Yes** | Caught by architect EXECUTING/reading the test (checkpoint F1); "Reenvío = afirmación" now in R-CUERPO (§6 AP-4) |
| 3 | REQ's "helpers locales en ayllu-map.ts" would break `max_file_loc: 400` (263 + 120–150 estimated) | Placement decided without the arithmetic | Yes (cheap) | Caught pre-freeze (F2): `ayllu-classify.ts` created (5.2K, verified on disk), authorized set amended so Phase 5 wouldn't flag it |
| 4b → 6.8 | Defect 1: 4804px layout, fitScale **0.13**, illegible | Absolute positions for ~30 skill nodes; **predicted by the implementer and left in writing as a revisable decision** (smoke §4) | Partially — the prediction was the correct behavior; jsdom cannot assert it | Fix-run: derived grid → 1696px, 0.38 |
| 6.8 | Defect 2: 14 commands / 8 columns → last column **empty**, backdrop 288px wider than content | Grid arithmetic never measured; suite green (jsdom) | No test could catch it | `columnCount` recomputed after `rows` (fix-run) |
| 6.8 | Defect 3: applied scale **0.646** vs 0.447 correct (44% over) | Snap latched the FIRST measured fitScale, before regions positioned — a transient read as final | No test could catch it; only the DOM `transform` showed it | Re-snap until first real user interaction (fix-run). EC-G now stamps this class at planning time (§6 AP-2) |
| fix loop | Fix-run 1 lost entirely (API error, tokens unrecorded) | Infrastructure, not process | No | Re-launched as fix-run 2 |
| fix loop | Fix-runs 2–3 at 108,762 / 98,947 vs T10's 30–50K re-run target (2.2× / 2.0×) | Geometry fixes need the component + layout context; but no `tool_uses` recorded, so the T10 re-paste detector is **not computable** — telemetry debt (§8) | Partial | Next cycle: record `tool_uses` for fix-runs so the detector can rule |
| 5 | Freeze premise **false**: "readSkillRaw envuelve errores en tipos" — it is bare `fs.readFileSync` (re-verified this audit: `aylluRepository.ts` `readRawFile` is a naked `readFileSync`, raw ENOENT) | The freeze asserted behavior from a name, not the body — R-CUERPO, inside the artifact that gates Phase 4 | **Yes** | Caught in-cycle by an agent reading the body (smoke §5; the cycle record does not name which agent — soft spot, Confidence) |

---

## 3) Agent Findings

### orchestrator (derivation + premise forwarding; also the cycle's best instrument)

- **What failed:** (1) took `INPUT-S9-ayllu-map.md` as the complete source and never checked the derivation against ROADMAP §A7 — the cycle's root cause; (2) forwarded REQ note N2 as fact without opening `ayllu-parity.test.ts` — the **third orchestrator premise refuted in three consecutive cycles** (S9's "raw: True" substring, INT's "0 conflictos", S9B's parity claim). The pattern outlived R-CONTROL items 1–2 and T9.1 because each incident is a *forward*, not an original claim — the existing rules bind claims you originate; nothing bound claims you relay. That hole is now closed mechanically: "Reenvío = afirmación" (§6 AP-4) makes relaying an unmarked claim identical to asserting it.
- **What went right (a lot):** N1 — verified the anti-zustand AC's target itself, found 3 fixture false-positives, and re-aimed the AC at the import (checkpoint, grep outputs pasted); ran the 6.8 measurement loop that caught defects 2–3 (bounds, grid arithmetic, DOM transform — commit body's verified list); the zero-hardwired-ids check **with positive control** (23 ids found in kuraka.md by the same loop); classification verified against the real vault.
- **Instruction update:** R-DERIVA + reenvío rule (§6, applied). Both are framework-tier rules because the failure is the orchestrator's, not any subagent's.

### po-analyst (1+2 discarded 110,664 · 1+2 real 116,292, 1.45×)

- **What failed:** nothing of its own — the discarded run executed the scope it was given; the scope was wrong upstream. The second run's 1.45× stayed below the T0 action band with cause recorded (checkpoint: read the contract, service, and tests to give D1 real `file:line`).
- **What went right:** salvage — the discarded run's MIN_SCALE clamp finding survived as **D5 and closed SMOKE-1**, a two-cycle-old defect (§0); its D2 lane analysis fed the new REQ. Discarded ≠ wasted, and the checkpoint says so explicitly (`budget_note`).
- **Instruction update:** none. The derivation check (AP-1) protects its input, which is what actually failed.

### architect-reviewer (Phase 3 — 123,824, 1.77×, cause recorded per T0)

- **What went right (the cycle's strongest phase):** **executed** the classifier against the real `kuraka.md` before freezing — second consecutive cycle using the CAL pair, second consecutive cycle with **zero dead gates frozen** (vs 2 frozen dead gates in the 2 cycles before it existed). Empiricism found what reasoning could not (checkpoint: "razonando no aparecían"): **F3** — the on-demand table's 3rd column contains CYCLE agents; a row-scoped parser misclassifies them, "solo se salvaba por la precedencia, de casualidad" → froze CELL-SCOPED extraction (orchestrator re-verified at kuraka.md:128-135); **F4** — the B3 AC grepped only 3 ids, a curated map including `test-engineer` would pass → reinforced to all 23, calibrated (clean exit 1; control 10+ matches); **F1** — refuted the orchestrator's parity premise by reading the body; **F2** — the LOC-cap arithmetic.
- **What failed:** froze the `readSkillRaw` error-wrapping claim without opening the body — an R-CUERPO violation inside the freeze, the same edge (instrument/premise fidelity vs content fidelity) as INT's U-2. The CAL pair covers instruments it *writes*; it did not cover behavior claims it *asserts*. §6 AP-3's review row extends the check.
- **Instruction update:** review-checks §11 (§6 AP-3): every behavior claim in a freeze carries its `file:start-end` or the `[SIN VERIFICAR]` mark; the reviewer greps the freeze for unmarked behavior claims.

### backend-developer (4a — 153,902, in band 100–200K)

- **What went right:** D1/D2 implemented as designed — closed enum at the output with a TOTAL classification function (zod can never reject), header-name locators immune to column reorder, and the **structural precedence** signature (`classifyAgents(kurakaRaw, agentIds)` — no bodies in, so `**Phase:**` cannot enter) that makes the jira-ticket-sync bug impossible by construction (commit body). LL-004 records the pattern (§6 AP-5).
- **What failed:** nothing recorded.

### frontend-developer (4b — 289,293, 1.45× of the 200K ceiling · fix-runs 2–3 over T10)

- **What went right:** **predicted defect 1 and left it in writing as a revisable decision** instead of hiding it (smoke §4) — exactly the honest-uncertainty behavior the framework wants; the fix loop then converged in 3 runs with zero regressions (755 tests stayed green through all three).
- **What failed:** the absolute-position layout for ~30 nodes shipped despite its own prediction — a predicted defect could have been a **question at the gate** instead of a post-smoke fix-run. Fix-runs 2–3 doubled T10's re-run target; without `tool_uses` the re-paste detector cannot rule (§8 debt).
- **Instruction update:** one line in its append (§6 AP-6): a defect you predict in an AC-relevant dimension is raised at the phase gate as a question, not only recorded as a note.

### code-reviewer (Phase 5 — 154,756, 1.29× of 70–120K)

- **What went right:** review ran against the union of 4a+4b+fix context and passed a surface where the smoke later confirmed classification, ids, and a11y claims (toggles `aria-pressed`, `role="group"` — smoke rows 3–8 all held).
- **What failed:** nothing material recorded in the cycle record this audit read.

---

## 4) Systemic Issues

### 4.1 (HEADLINE) — The derivation that lost requirements: a MISSING instrument, not a broken one

`INPUT-S9-ayllu-map.md:50` enumerates 7 file-level items — and omitted 2 of the 7 elements ROADMAP §A7 asked for (skills/commands toggles, arced round-trip edges), plus the prototype's region hierarchy (checkpoint `causa_raiz_registrada`; the INPUT's own §3 table re-read this audit). S9 built on it; every S9 gate validated against the INPUT; the loss surfaced only when the **user** re-opened the prototype. Cost: the entire S9B cycle exists to restore what the derivation dropped, plus 110,664 discarded tokens.

This is a **new class**. CAL (LL-002) fixes instruments that exist and lie. Here nothing lied — **nothing existed**: no check that a derived artifact conserves its source. The mechanical form (per this project's 8-cycles-of-prose evidence, and my standing mandate: checkable rules, never prose):

**R-DERIVA (shipped, §6):** every derived artifact ends with a coverage table — one row per enumerable source item, disposition `INCLUIDO(line) | EXCLUIDO(user decision cited) | DIFERIDO(FU-id)`; the orchestrator runs the **row-count == source-item-count** check at 0 tokens **with the source open**; GATE0 opens the source at least once per cycle; structural sources (a prototype's hierarchy) get one explicit `estructura:` row so they cannot be silently absent. No table → the artifact does not enter Phase 1. Framework rule in rules/19 (mirrored); operational format in `conventions/derivation-coverage.md`; LL-003.

### 4.2 — Fourth consecutive 6.8 catch of suite-invisible defects; third that is geometry → EC-G

S9: SMOKE-1 (framing). INT: INT-2 (live boundary). S9B: **three** defects — 4804px/fitScale 0.13, the empty grid column with a 288px-wider backdrop, the latched transient 0.646 scale — with the suite green all three times, because jsdom has no layout engine (smoke §4). Defects 2 and 3 appeared **only by measuring** (grid arithmetic; the DOM `transform`).

Verdict: yes, this earns its own entry in the evidence convention. **EC-G (shipped, §6 AP-2):** any AC whose truth depends on a layout metric is stamped `EC-G` at test-planning time, is NOT claimable by a jsdom test, and carries a mandatory 6.8 measurement row — a number read from the real DOM against an expected value, never a visual impression. This converts 6.8 from "the phase that keeps catching what tests can't" (an observation) into the **designated owner** of a named invariant class (a contract).

### 4.3 — Third orchestrator premise refuted in three cycles: relayed claims were unbound

S9 ("raw: True" substring), INT ("0 conflictos"), S9B (parity "campo a campo") — plus this cycle's freeze claim (`readSkillRaw`) as the agent-side twin. The S9B premise is the purest form: the orchestrator did not even originate it — it **relayed** REQ note N2 as fact. R-CUERPO bound original claims; T9.1 bound AskUserQuestion options; nothing bound the relay. Shipped (§6 AP-4): **"Reenvío = afirmación"** — re-asserting another artifact's claim in a prompt, gate, or freeze makes it YOUR claim: open the body or forward it marked `[SIN VERIFICAR - origen: <artefacto>]`, and a receiving agent treats an unmarked forward as the forwarder's own assertion. This is stronger than the current rule precisely where all three incidents lived.

### 4.4 — What held from previous retros (evidence the loop closes when the fix is mechanical)

- **CAL pair, 2nd cycle:** 4 greps calibrated at freeze time, **0 dead gates frozen** for the second consecutive cycle (checkpoint F4) — vs U-2 and I-7 in the two pre-CAL cycles.
- **NUL:** 0 incidents this cycle (all §6 writes byte-counted at 0 with positive control) after 5 in the previous two — AP-7's detection habit plus awareness; FP-3's hook remains the preventive form and hit its must-apply counter.
- **T7:** 6 gates unpiped, exit 0, 755 tests (commit body).
- **Structural fixes over wired exceptions:** `pattern-detector` correctly falls to "Sin clasificar" — a vault gap, not an app defect; the fix is one row in the vault's table and the app reclassifies with zero code (smoke §6, FU-S9B-1). The system degraded exactly as D2's fragility decision designed: visible, 200-not-500, no silent failure.

---

## 5) Workflow Improvements (Concrete)

### 5.1 — VERDICT on the budget model: the bands mis-price empiricism; the ladder is fine; the real waste was upstream

**Re-derived against the policy bands** (kuraka-policies §Token Budget, read this audit): 7 of 8 recorded runs over target — discarded 1.58×, 1+2 1.45×, 3 1.77×, 4b 1.45× (of the 200K ceiling), 5 1.29×, fix-runs 2.2×/2.0× of T10's target; only 4a in band. Zero runs crossed an "investigate" ceiling; zero hit T0's 2.0× hard stop except the fix-runs against T10's (advisory) target.

**What the overruns bought, per the cycle record:** Phase 3's 1.77× *executed* the classifier and found F3 (cell-scoped — "solo se salvaba por casualidad") and F4 (a 3-id grep that a wrong map would pass), neither reachable by reasoning (checkpoint). Phase 1+2's 1.45× bought D1's real `file:line`. The discarded run's 110K bought D5, which closed a two-cycle-old defect. The 6.8 loop (0 tokens) plus its fix-runs bought the only three defects that mattered. **Every band-flagged empirical act produced a named finding; the only unambiguous losses — the discarded analysis and fix-run 1 — were caused by the derivation gap and an API error, neither by spending.**

**Dictamen:** the model measures *spend against a phase-uniform prior*; it does not measure *what the spend prevented*. Three consecutive cycles have now annotated "CAUSA JUSTIFICADA: empirismo" on the same phases (INT P3 2.07× → §5.1 verdict; S9B P3 1.77×) — when the exception fires every cycle, the band is wrong, not the agent. Keep T0 exactly as is (the ladder acted correctly both cycles it fired). Change the prior: **FP-5 (proposed)** — phases whose freeze/analysis mandate includes *instrument execution* declare it ex-ante in the checkpoint (which instruments will be run against which tree) and take the empirical band (e.g., Phase 3: 50–80K reasoning / up-to-150K declared-empirical, the existing "investigate" ceiling); an overrun **without** the ex-ante declaration stays a plain WARN. That converts three cycles of ex-post justification prose into a declaration the orchestrator can check mechanically. And the largest lever is not a band at all: R-DERIVA protects against the class that actually burned 110K + a full cycle.

### 5.2 — Other concrete improvements

1. **Derivation coverage everywhere an artifact derives from a source** (§4.1) — including REQ → stories, already the everyday case.
2. **EC-G stamping at Phase 2.5** (§4.2) — the test-engineer marks geometry ACs; the smoke inherits a pre-built measurement checklist instead of discovering it.
3. **Predicted defects are gate questions** (§3 frontend-developer): a written prediction of an AC-relevant defect converts to a question at the phase gate.
4. **Record `tool_uses` for fix-runs** so T10's re-paste detector can rule (this cycle: not computable).
5. **Run `detect-patterns` BEFORE the next REQ** — see closing note; 3rd deferral, the families now demonstrably cross cycles (CAL, NUL, vacuous-green, and now derivation-without-verification).

---

## 6) Patches Proposed

**Applied during this Phase 7** (project files edited directly; the framework rule mirrored to the vault in the same session per rule 16 — python exact-string edits, no `rsync`/`cp`, no `--delete`; all written files byte-counted: 0 control bytes, positive control fired):

- **AP-1** · Type: project-layer · Target: `.claude/project/conventions/derivation-coverage.md` (new) · Change: the coverage table (closed disposition enum), the 0-token count check with the source OPEN, GATE0-opens-the-source, the `estructura:` row for non-enumerable sources, no-table-no-derivation. Evidence: `grep -c "INCLUIDO"` → `3`.
- **AP-2** · Type: project-layer · Target: `.claude/project/conventions/test-evidence-chain.md` · Change: new **EC-G** section (geometry invariants unobservable in jsdom → stamped at planning, mandatory 6.8 measurement row). Evidence: `grep -c "EC-G"` → `3`.
- **AP-3** · Type: project-layer · Target: `.claude/project/review-checks/code-reviewer.md` · Change: new §11 — the reviewer greps the freeze for behavior claims lacking `file:start-end` or an explicit `[SIN VERIFICAR]` mark (the `readSkillRaw` class) and treats an unmarked one as a finding. Evidence: `grep -c "^## 11"` → `1`.
- **AP-4** · Type: **framework** (mirrored) · Target: `.claude/rules/19-evidence.md` **+ vault** `rules/19-evidence.md` · Change: (a) R-CUERPO bullet **"Reenvio = afirmacion"** (relayed claims are your claims; `[SIN VERIFICAR - origen: ...]` mark; unmarked forward = forwarder's assertion); (b) new section **R-DERIVA** (coverage table, count check, gate-opens-the-source, no-table-no-derivation); (c) title updated. Evidence: `grep -c "R-DERIVA"` → `2` per copy; `grep -c "Reenvio = afirmacion"` → `1`; `diff -q` mounted↔vault → identical.
- **AP-5** · Type: project-layer · Target: `.claude/project/lessons-learned/LL-003-derived-artifact-requirement-loss.md` + `LL-004-structural-precedence.md` + INDEX rows (same change block) · Change: LL-003 (the new class, HIGH) and LL-004 (**structural precedence as a positive, generalizable pattern**: when a design needs a precedence rule between two data sources, first try excluding the lower-precedence source from the signature — a rule needs enforcement forever, a signature enforces itself; plus the fix-the-source corollary). Evidence: `grep -c "LL-003" INDEX.md` → `1`; `grep -c "LL-004" INDEX.md` → `1`.
- **AP-6** · Type: project-layer · Target: `.claude/project/agents/frontend-developer.append.md` (new — the file did not exist; created with the standing no-vault-sync guard) · Change: a predicted AC-relevant defect is raised at the phase gate as a question, not only recorded as a revisable note. Evidence: `test -f` + `grep -c "gate question"` → `1`.

**Answer to D2's question (¿generalizable?):** yes — LL-004 records it with its two in-repo instances (D2's bodiless signature; D1's closed-enum-with-total-function) and its boundary: it applies when the wrong input can be excluded *at the type/signature level*; when both sources are legitimately needed, you are back to CAL-calibrated precedence rules.

**Proposed only** (framework tier — land via `/kuraka-harvest`; counters incremented in my patch-ledger memory):

- **FD-16** *(4 retros — three cycles past must-apply)* · **FD-ARKI** *(4 retros)* · **FP-1** *(3 retros)* · **FP-2** *(3 retros; chown failed to block a 3rd cycle)* · **FP-3** *(2 retros — at the gate; 0 incidents this cycle but prevention still absent)* · **FP-4** *(2 retros — at the gate)*.
- **FP-5** · **new** · `kuraka-policies.md` §Token Budget: dual bands for empirical phases — declared-empirical checkpoints (instruments + target tree named ex-ante) take the wider band; undeclared overruns stay WARN. Evidence base: §5.1 (3 consecutive cycles of justified-empiricism annotations on the same phases). *(Proposed in 1 retro.)*
- **FU-S9B-1** · vault `skills/kuraka.md`: add `pattern-detector` to the on-demand table — the app reclassifies it with zero code (smoke §6). Vault-content change; not applied from a consumer project.

---

## 7) Next-Requirement Guardrails

- **Mandatory derivation check:** any artifact derived from a source ships its coverage table; orchestrator runs the count check with the source open (AP-1/AP-4). This includes the NEXT cycle's REQ if it derives from ROADMAP.
- **Mandatory pre-cycle command (3rd restatement — run it, don't read it):** `stat -f '%Su' node_modules backend/node_modules frontend/node_modules packages/contracts/dist` must print `xmn` ×4 (today: `root` ×4). User `sudo` action.
- **Mandatory test-plan check:** geometry ACs stamped EC-G with their 6.8 measurement row (AP-2).
- **Mandatory freeze check:** behavior claims carry `file:start-end` or `[SIN VERIFICAR]` (AP-4's reenvío rule; reviewer greps for unmarked claims).
- **Open follow-ups:** **FU-S9B-1** (pattern-detector → vault on-demand table; then re-run the smoke's classification row expecting 8 on-demand / 0 unclassified); **useCanvasView refactor debt** — `useCanvasView()` spans `useCanvasView.ts:59-168` (~110 physical lines re-measured this audit; the triage record logged 102) vs `max_function_loc: 50` (`kuraka.config.yaml:80`), deferred by triage decision — schedule the split, don't re-defer silently; **FU-8a** (/ayllu under the shell — sidebar narrows the canvas; re-test framing with the shell mounted); **SEC-3** (size bound on doc reads — still absent, hard prerequisite before endpoints read registered-project files); **PF-1/PF-3** (the chown, above); **stash@{0}** drop after `git stash show -p` review. **Closed this cycle:** INT-2 (verified §0), SMOKE-1 (verified §0).
- **Run `detect-patterns` before opening the next REQ** — see closing note.

---

## 8) Token & Latency Telemetry

**Telemetry completeness check:** **NOT complete — four debts, each justified:**
1. **No consolidated `REQ-20260825-S9B-telemetry.json`** (verified: absent from `agent-telemetry/`) — second consecutive cycle; per-run entries for 1+2(×2) and 3 live in the checkpoint (full: tokens, tool_uses, budget notes); 4a/4b/5/fix-runs have totals from the orchestrator session, durable here. The INT backlog item ("emit the JSON at Phase 7 entry") was not executed — carried again, now a §7 guardrail.
2. **Fix-run 1: zero tokens recorded** — the invocation died to an API error (HOOK-LOG row frontend-developer 08-25 12:00:59 marks the launch); unrecoverable, justified.
3. **4a/4b/5/fix-runs lack `tool_uses`/`duration_ms`** — consequence: T10's re-paste detector is not computable for the two over-target fix-runs (§2).
4. **6.8 at 0 tokens with no duration** — standing S12 limitation.
No invocation went unrecorded as an *event*: HOOK-LOG holds exactly 9 agent rows for this cycle + this auditor (23:30:52).

Ranked by `total_tokens` descending (targets: checkpoint bands for 1+2/3; kuraka-policies §Token Budget for the rest; T10 for fix-runs):

| Phase | Agent | Tokens | Tool uses | Duration | Produced | Notes |
|-------|-------|-------:|----------:|---------:|----------|-------|
| 4b | frontend-developer | 289,293 | n/d | n/d | Story B (13 ACs): regions, derived grid, toggles, a11y | **1.45× of 200K ceiling**; predicted defect 1 in writing |
| 5 | code-reviewer | 154,756 | n/d | n/d | Review over 4a+4b union | 1.29× of 70–120K |
| 4a | backend-developer | 153,902 | n/d | n/d | Story A: ayllu-classify.ts, cell-scoped, total function | **In band** (100–200K) |
| 3 | architect-reviewer | 123,824 | 15 | n/d | Freeze; F1–F4; 2 IMPORTANT resolved in-freeze | 1.77× — **cause recorded per T0; bought F3/F4** (§5.1) |
| 1+2 | po-analyst | 116,292 | 17 | n/d | REQ S9B, D1–D5, GATE0 PROCEED-WITH-NOTES | 1.45× of 50–80K, below action band, cause recorded |
| 1+2 (desc.) | po-analyst | 110,664 | 12 | n/d | Discarded analysis; D5 + D2 lanes survived | 1.58× — **discarded by scope change** (§4.1's cost) |
| fix-2 | frontend-developer | 108,762 | n/d | n/d | Defect fixes (grid) | 2.2× of T10's 30–50K; detector not computable |
| fix-3 | frontend-developer | 98,947 | n/d | n/d | Defect fix (re-snap) | 2.0× of T10 |
| fix-1 | frontend-developer | — | — | — | Lost to API error | Unrecorded (debt 2) |
| 6.8 | orchestrator | 0 | — | — | 3 defects + 2 false premises confirmed + PASS | Deterministic measurement — the cycle's highest-yield phase |

**Totals:** **1,156,440** recorded tokens across **8** recorded runs (9 invocations) — for 30 files, +3,001/−187, 46 net new tests. Reference: INT's reduced pipeline did a 64-file integration in 563K; S9's full feature cycle cost 1.86M across 15 runs.

**Observations:**
- 7 of 8 recorded runs over target, **zero past an investigate ceiling**, and every empirical overrun produced a named finding (§5.1's dictamen). The genuinely lost tokens (110,664 + fix-run 1) trace to the derivation gap and an API error — not to any budget decision.
- The 0-token 6.8 again out-yielded every billed phase: 3 defects and the confirmation of 2 false premises.

**Optimization backlog (carry into next cycle):**
- [ ] Emit the consolidated telemetry JSON at Phase 7 entry (2nd carry — now also record `tool_uses` for fix-runs).
- [ ] The chown gate (3rd carry).
- [ ] FU-S9B-1 (retires the "Sin clasificar" region's only occupant).
- [ ] FP-5 empirical bands (kills the recurring justification prose).

---

## What Went Well

- **The CAL pair works:** second cycle, second freeze with zero dead gates — the first retro-shipped mechanism with a measurable before/after (2 dead gates in 2 pre-CAL cycles → 0 in 2 post-CAL cycles).
- **Empiricism over reasoning, systematically:** Phase 3 executed the classifier (F3, F4); the smoke measured the DOM (defects 2–3); R-CUERPO reads caught both false premises. Every finding of consequence this cycle came from running or measuring something, none from reasoning about it.
- **Structural precedence (D2)** — a bug made impossible by construction rather than corrected; generalized as LL-004.
- **Honest behaviors under pressure:** the implementer predicted its own defect and wrote it down; an agent stopped at the scope edge (INT-2 adjacency) instead of expanding silently; the smoke reported `pattern-detector`'s unclassified state as CORRECT and routed the fix upstream to the vault (fix the source, not the wiring).
- **Salvage discipline:** the discarded analysis was mined, not deleted — D5 closed SMOKE-1, a defect two cycles old.

---

## Confidence: HIGH

Every claim cites the checkpoint (`causa_raiz_registrada`, `hallazgos_fase3`, `budget_note` fields), SMOKE-REQ-20260825-S9B.md, the `b1ad81b` body (whose verification list is explicitly orchestrator reproductions), or a command run during this audit (§0's evidence column; the parity-test declaration, `readRawFile` body, `useCanvasView` span, LOC caps, INT-2 closure, policy bands, and all §6 evidence greps were reproduced here). Soft spots, marked: (a) which agent caught the `readSkillRaw` false premise is not attributed in any artifact this audit read (§2 last row); (b) 4a/4b/5/fix-run `tool_uses`/durations unrecorded (telemetry debts 2–3), so the T10 detector and per-run efficiency claims for those runs are not computable; (c) the "102 LOC" triage figure vs this audit's 110-line re-measurement — both cited, the discrepancy noted rather than resolved; (d) none — AP-3/AP-6 were applied and evidence-checked before this document closed.

---

> This RETRO was written **in-repo only**; the only vault writes this audit
> performed are AP-4's rule-19 mirror **edits** (same-session rule-16
> mirroring — python exact-string replacement, verified `diff -q` identical
> and 0 control bytes). The cycle-state backup (`kuraka-backup.py`) is the
> **orchestrator's** closing step, not this agent's, per the task brief.
