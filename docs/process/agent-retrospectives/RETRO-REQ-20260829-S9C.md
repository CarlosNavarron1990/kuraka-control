# Final Audit — REQ-20260829-S9C-paridad-visual

**Cycle:** REQ-20260829-S9C — visual parity of `/ayllu` with the prototype (rich node, model-tier color, animated edges, dimming with safeguards, self-hosted type)
**Mode:** Normal reduced (1+2 combined · 3 · 4b · 5-as-frozen-instruments · 6.8) — HOOK-LOG shows exactly 3 agent launches for this cycle (po-analyst 00:22:55, architect-reviewer 01:03:03, frontend-developer 01:13:22 on 2026-08-30); no code-reviewer row (positive control: the S9B code-reviewer row exists in the same file). Gate verification ran as the freeze's §7/§6 instruments, re-run by the orchestrator (commit body's verified list).
**Date:** 2026-08-30
**Outcome:** Shipped in 1 commit (`c08dd95`). **804 tests (604 backend + 200 frontend, from 151 frontend).** 4 gates exit 0, unpiped. Smoke **PASS on first attempt** — zero fix-runs (HOOK-LOG has none for S9C; S9B's fix-run rows in the same log are the positive control). Tier colors, aria templates, and negative badges verified in the real DOM (SMOKE §3).

---

## 0) Prior-Retro Application Check (RUN FIRST)

Reconciled from my `patch-ledger` agent memory; every pending row's evidence command **re-run this audit**, outputs below.

| Prior patch (file · change) | Applied? | Evidence (re-run this audit) |
|-----------------------------|:--------:|------------------------------|
| S9B AP-1 derivation-coverage convention | **YES — and load-bearing** | `grep -c INCLUIDO derivation-coverage.md` → 3 (pre-edit). First full application this cycle: 46-row table, count check with source open (REQ:478-480, verified) |
| S9B AP-2 EC-G | **YES** | `grep -c EC-G test-evidence-chain.md` → 3 |
| S9B AP-3 review §11 | **YES** | `grep -c '^## 11' review-checks/code-reviewer.md` → 1 |
| S9B AP-4 rules/19 R-DERIVA + Reenvío (framework, mirrored) | **MOUNTED YES · VAULT REGRESSED — re-applied this audit** | Mounted `grep -c R-DERIVA` → 2; **vault → 0**, `diff -q` → differ. Vault git: file clean at HEAD `239262a` (2026-08-23), no later commit touches it — the 08-28 mirror (verified `identical` then) did not survive as uncommitted working-tree state. Cause undetermined (a `git restore`/sync in the vault; no vault commit or checkout in reflog since 08-23). **Re-mirrored this audit**: `diff -q` → identical, R-DERIVA=2, Reenvio=1, 0 NUL both copies. See §4.2 |
| S9B AP-5 LL-003/LL-004 + INDEX | **YES** | `grep -c LL-003 INDEX.md` → 1; LL-004 → 1 |
| S9B AP-6 frontend-developer append | **YES** | `grep -c 'gate question'` → 1; 7 appends carry the no-vault-sync guard |
| Emit consolidated telemetry JSON (3rd carry) | **DONE this audit** | `REQ-20260829-S9C-telemetry.json` written, 0 NUL (§8) |
| Pre-cycle chown gate | **NO — 4th cycle running root-owned** | `stat -f '%Su'` on the 4 trees → `root` ×4, again |
| stash@{0} drop | **NO** | `git stash list` → `int-merge-typescript-md-wip` still present |
| SEC-3 size bound | **NO** | `grep -c 'MAX_.*SIZE' aylluRepository.ts` → 0 (positive control: `readFileSync` → 5 in same file) |
| detect-patterns run | **NO — 4th deferral** | 12 RETRO files on disk (13 with this one, excluding the LATEST symlink); `grep -c 'S9\|INT' RECURRING-ISSUES.md` → 0 (control: the same pattern matches 5 retro filenames). See closing note |

**Framework debts (counters for `/kuraka-harvest`; each re-verified at the vault this audit):**

- **FD-16** — `rules/16` namespaced rewrite. **5 retros.** `rules/16:61,68` still `rsync -a --delete`. **New supporting evidence this cycle:** the AP-4 vault regression (§4.2) — mirror durability is exactly the class FD-16 governs.
- **FD-ARKI** — ESLint v9 flat config. **5 retros** (`grep -ci eslint.config arki.md` → 0).
- **FP-1** — gate_integrity statement-boundary scan. **4 retros** (`grep -c statement gate_integrity.py` → 0; file exists).
- **FP-2** — 3.9-early/3.9-delta split. **4 retros** (`grep -c 3.9-early skills/kuraka.md` → 0). The chown gate failed to block a **4th** cycle.
- **FP-3** — control-byte PostToolUse hook. **3 retros** (`ls hooks/` → no such hook; 7 other hooks present as control). 0 NUL incidents again — detection holding, prevention absent.
- **FP-4** — freeze-content mode. **3 retros** (`grep -c freeze-content kuraka-policies.md` → 0).
- **FP-5** — dual budget bands. **2 retros — SUSTAINED with a refinement** (§5.1) (`grep -ci 'empirical band' kuraka-policies.md` → 0).
- **FU-S9B-1** — pattern-detector in the vault on-demand table. **2 retros** (`grep -c pattern-detector skills/kuraka.md` → 1, and it is the §After-Completion mention at :422, not a table row).
- **FP-6 (new)** — agent-loss protocol in `kuraka-policies.md` (framework twin of AP-3, §4.3).

Gate satisfied: every project-layer patch verified; the vault regression was **repaired in-session**; the NO rows are user actions (`sudo chown`, stash) or the escalated orchestrator step (detect-patterns). Ledger updated at close.

---

## 1) Summary

- **Total iterations: LOW — the cleanest cycle on record.** 1 commit, zero fix-runs, smoke PASS first try, zero user corrections against the deliverable.
- **Main causes of (absent) rework:** Phase 3 converted three would-be mid-implementation defects into pre-freeze decisions (H1 valve, H2 insatisfiable AC, H4 false-conditional MODIFY) and one would-be false smoke defect into a reclassification (H5). Contrast S9B: 3 defects found *after* implementation by the smoke, 3 fix-runs.
- **Estimated preventable iterations:** 0 occurred; **~3–4 loops prevented** (the S9B-shaped fix loop that did not happen, plus the false H5 defect report).
- **Headline 1:** R-DERIVA's first full application worked — and its highest-value catch (H5) came from a check the rule **did not require**: the coverage audit. The count check proves no row is missing; it cannot detect a row that lies. Delta shipped (§6).
- **Headline 2:** a 332K-token agent report was lost to truncation and the cycle absorbed it with zero rework — because the freeze is a verification contract, not a spec. Codified (§6 AP-3) so it stays a property of the system, not of one good session.
- **Headline 3 (meta):** the ledger reconcile caught a **vault-side regression** of a verified-applied framework patch (S9B AP-4). The §0 gate exists precisely for this; it fired.
- **Budget:** 598,317 tokens across 3 agent runs, all 3 over target (1.65× / 1.91× / 1.33×) — 3rd cycle of the same pattern, and the strongest evidence yet FOR FP-5 (§5.1).

---

## 2) Timeline of Rework

There is no rework timeline to reconstruct — no fix-runs, no discarded phases, no user corrections (HOOK-LOG: 3 launches, 1 commit, smoke PASS). What the cycle produced instead is a timeline of **prevented** rework; recording it is the point, because S9B paid for the mirror image.

| Phase | Would-be issue | Caught by | Cost if uncaught (S9B precedent) | Disposition |
|-------|----------------|-----------|----------------------------------|-------------|
| 3 (H1) | `graphLayout.ts` at 297/300 + 35–45 LOC of decoration ⇒ cap burst mid-implementation | Pre-freeze capacity arithmetic; valve `graphDecor.ts` pre-authorized (freeze §6; on disk: 111 LOC) | In-flight extraction under pressure — happened **twice** in S9B (classifier, grid) | Prevented; 4b never decided in flight |
| 3 (H2) | AC-T5's literal ≤300 cap was **insatisfiable**: `GraphCanvas.test.tsx` already at 483 LOC pre-cycle | Running the instrument against the live tree at freeze time (CAL pair, 3rd cycle) | A Phase 5 gate that can only fail ⇒ dead gate or waiver churn | AC clarified: source files only, tests exempt (freeze §6/H2) |
| 3 (H4) | `NodeDetailPanel` MODIFY marked "conditional" — but the panel lists no graph relations, so without it D4's safeguard 3 (relations as text) **did not exist** | Opening the body instead of trusting the scope marker (R-CUERPO on a MODIFY flag) | An a11y invariant (I5) silently unimplemented; AA claim false | MODIFY made firm (freeze §5.4) |
| 3 (H5) | Two coverage rows said `INCLUIDO` for edge labels; **zero edges carry labels** (`AylluEdge = {from,to}`, contracts:281-284, re-verified; positive control `AylluSkillLink.kind`:289) | **Coverage AUDIT — beyond what R-DERIVA required** | Smoke hunts visible labels ⇒ **false defect reported**, phantom fix-run | Reclassified MECANISMO + explicit smoke instruction (freeze §4.3) |
| 4b | Final report truncated by a cut — no summary, after 332,182 tokens / 117 tool uses | Orchestrator verified from zero: touched set, LOC, caps, NUL, gates, DOM (commit body) | Blind re-invocation over an unknown tree | Work was complete; zero rework. Protocol codified (§6 AP-3) |
| 6.8 | — (gap, found this audit) | The freeze §4.4 mandated "una mirada al uso de CPU con el mapa quieto" as FU-S9C-2's trigger; **the smoke records no CPU observation** (`grep -ci 'cpu\|jank'` → 0) | FU-S9C-2's empirical trigger never armed | §7 guardrail: next /ayllu smoke carries an explicit CPU row |

---

## 3) Agent Findings

### po-analyst (1+2 — 132,345, 1.65× of the 80K band)

- **What went right:** first full R-DERIVA application: 46 numbered rows, no gaps, 45 INCLUIDO / 0 EXCLUIDO / 1 DIFERIDO, explicit `estructura:` row preserving S9B's hierarchy (REQ:478-480, verified this audit); the one DIFERIDO grounded in data with positive control (`AylluEdge` has no `kind`; `AylluSkillLink` does — both re-verified at contracts:281-289). **N1:** found the second consumer of `--ag-*` (`AgentCard.tsx:26` — re-verified: `var(--ag-${agentKey}, ...)`) *before* proposing their removal; the 24 tokens survive (commit body).
- **What failed:** the two nominal-INCLUIDO rows (H5) originate here — the tabulator marked mechanism rows as included features without checking for live instances. Not negligence: no rule asked for that check. Now one does.
- **Instruction update:** none agent-specific — the convention delta (§6 AP-1) binds whoever tabulates.

### architect-reviewer (3 — 133,790, 1.91×, declared-empirical)

- **What went right (the cycle's decisive phase):** H1–H5, all before a line of implementation. The mechanism, named (§4.1): **capacity arithmetic + instrument execution against the live tree, at freeze time** — plus the coverage AUDIT that went beyond R-DERIVA's letter and caught the row that lied. 3rd consecutive CAL-pair cycle, 3rd consecutive freeze with **zero dead gates** — and H2 shows the pair's full value: calibration didn't just verify the instrument, it revealed the AC itself was insatisfiable.
- **What failed:** nothing material. One nuance: it used a disposition (`MECANISMO`) outside the convention's closed enum — right in substance, undefined in the rule. Codified rather than penalized (§6).
- **Instruction update:** none — the enum now contains what it invented.

### frontend-developer (4b — 332,182, 117 tool uses, 1.33× of the declared 250K band `[SIN VERIFICAR band provenance — origen: orquestador]`; 1.66× of kuraka-policies' 200K ceiling)

- **What went right:** full parity in one pass, zero fix-runs, 49 net new frontend tests; `tierClass()` **total by design** — `TIER_BY_MODEL[...] ?? null`, unknown model → base border, never a default tier (`graphDecor.ts:33-35`, body read this audit): the AgentKey lesson applied *preventively*, before any failure. 2,839 tokens/tool-use — T10's re-paste detector reads this as work, not context re-paste.
- **What failed:** its final report was truncated (no summary). Not the agent's fault — an infrastructure cut — but the second abnormal agent end in two cycles (S9B fix-run 1). The system absorbed it (§4.3); the absorption is now a protocol, not luck.
- **Instruction update:** none. The protocol (§6 AP-3) binds the orchestrator, where the recovery lives.

### orchestrator

- **What went right:** the R-DERIVA count check **with the source open** (the rule's own requirement, honored); every deterministic verification at 0 tokens — 4 unpiped gates, DOM measurements against exact hex per tier, aria template checks, LOC caps, NUL counts, hex-leak check *with positive control* (0 outside tokens.css; tokens.css has 56 — smoke §4); and the from-zero recovery after 4b's truncation.
- **What failed:** (a) **no S9C checkpoint persisted** (`ls checkpoints/` → no S9C file; S9B's exists as control) — FP-5's "declare instruments ex-ante in the checkpoint" is unverifiable this cycle except through the freeze §7 header; (b) no consolidated telemetry JSON (3rd cycle — emitted by this audit); (c) the smoke omitted the CPU observation its own freeze mandated (§2 last row).
- **Instruction update:** §7 guardrails; FP-5 refinement (§5.1) moves the declaration's durable home into the freeze itself, which this cycle proved is the artifact that survives.

---

## 4) Systemic Issues

### 4.1 — Why this Phase 3 prevented instead of the smoke finding: the mechanism, not the virtue

S9B and S9C ran the same freeze discipline (CAL pair, both cycles, zero dead gates). The difference is **which defect classes the cycles carried**, plus one genuinely new behavior:

1. **New behavior — capacity arithmetic pre-freeze (H1):** S9C's Phase 3 added the LOC of planned work to the LOC of the live tree (297 + 35–45 vs cap 300) and pre-authorized the valve. S9B never did this arithmetic, and paid with two in-flight extractions. This is now demonstrably a freeze-time responsibility.
2. **New behavior — the coverage audit (H5):** per-row truth checking that no rule required. Codified this audit (§6).
3. **Honest boundary:** S9B's three smoke-found defects were **geometry** — jsdom-invisible, only measurable in a real browser; no freeze could have caught them (that's EC-G's whole thesis). S9C's prevented defects were **arithmetic and data** — catchable by opening files at freeze time. Phase 3 didn't get better at geometry; it got better at everything freeze-visible, and this cycle's risk happened to live there. The correct claim is: **each defect class now has a designated owner** — freeze-visible classes die in Phase 3, geometry dies in 6.8 with EC-G stamps. This cycle both owners held.

### 4.2 — A verified-applied framework patch regressed in the vault: mirror durability is not guaranteed

S9B AP-4 was applied to both copies and verified `diff -q identical` on 2026-08-28. Today the vault copy had **zero** occurrences of R-DERIVA, clean at a HEAD dated 2026-08-23 — the mirror lived only as uncommitted vault working-tree state and something (a restore, a sync flow; undetermined, no later commit or checkout in the reflog) returned the file to HEAD. **The ledger's own reconcile note ("check `grep -c R-DERIVA` on BOTH copies first thing") caught it**, and the mirror was re-applied and re-verified in-session. Two consequences: (a) FD-16 gains its sharpest evidence yet — the sync scheme's fragility now demonstrably destroys framework-tier patches, not just risks it; (b) until FD-16 lands, **mirrored vault edits should be committed in the vault in the same session** (user action — the auditor does not commit to the user's vault git unprompted; flagged in §7).

### 4.3 — Two abnormal agent ends in two cycles → the recovery is now a protocol

S9B lost fix-run 1 to an API error (re-launched blind); S9C lost 4b's report to truncation (recovered from zero, zero rework). What made S9C recoverable is structural and repeatable: the freeze carried the authorized file set with caps (§6), exact instrument commands (§7), and the invariant→test table (§8) — so verification never depended on the agent's self-report. Which is also T9's deeper point vindicated: **claims are reproduced, never cited — so a cycle loses nothing when there is no claim to cite.** Codified as `conventions/agent-loss-protocol.md` (§6 AP-3) with the freeze-as-verification-contract precondition promoted to a Phase 3 exit criterion; framework twin proposed as FP-6.

### 4.4 — What held

- **CAL pair, 3rd cycle: 0 dead gates frozen** (now 0-for-3 post-CAL vs 2 dead gates in the 2 pre-CAL cycles) — and H2 extended its range to insatisfiable ACs.
- **NUL: 0 incidents** (smoke row 6; every file this audit wrote byte-checked with positive control). FP-3's hook still the missing preventive form.
- **T7: 4 gates unpiped, exit 0, 804 tests** (commit body).
- **R-CUERPO in the small:** H4 caught a false scope marker by opening the body; the negatives-only-when-they-bite aria rule verified in DOM both directions (migration-reviewer shows "sin escritura"; po-analyst shows none — smoke §3).

---

## 5) Workflow Improvements (Concrete)

### 5.1 — VERDICT on FP-5 (dual budget bands): SUSTAINED, with one refinement

The question: Phase 3 declared its instruments before running (freeze §7: "par CAL — corridos este run, 2026-08-29" — the in-artifact declaration; the checkpoint form is unverifiable, none persisted). Did it behave differently? **No in spend, yes in yield — which is exactly FP-5's premise.** Consumption stayed in the same empirical range as prior cycles (INT 2.07×, S9B 1.77×, S9C 1.91×); the yield was the cycle's entire §2 table (H1–H5). Fourth consecutive cycle in which the P3 overrun bought named findings; zero cycles in which a declared-empirical overrun bought nothing. The counter-case that would weaken FP-5 (declared instruments, overrun, no findings) has not occurred. Under FP-5's bands, this 133,790 would be **in band** (declared-empirical ≤150K) and the recurring justification prose would simply not exist — this cycle wrote it again, for the 4th time.

**Refinement (from this cycle's evidence):** the ex-ante declaration's durable home should be the **freeze/analysis artifact's §Instrumentos header** (which survived and is gated), with the checkpoint entry optional — S9C proves the checkpoint can fail to exist while the freeze cannot (it IS the phase's deliverable). FP-5 counter → 2 retros.

### 5.2 — Other concrete improvements

1. **Coverage audit + MECANISMO disposition** everywhere R-DERIVA applies (§6 AP-1/AP-2) — the count check alone is insufficient by demonstration.
2. **Agent-loss protocol** (§6 AP-3) — and its precondition as a Phase 3 exit criterion: no authorized-set/instruments/invariants sections, no freeze.
3. **Commit vault mirrors in-session** (user action, §4.2) until FD-16 lands.
4. **Persist the checkpoint** — S9C ran checkpoint-less on disk; FP-5's mechanism and future audits need it.
5. **Arm empirical triggers explicitly:** a follow-up whose activation depends on a smoke observation (FU-S9C-2 → CPU) gets its own smoke ROW, or the trigger silently never arms (§2).

---

## 6) Patches Proposed

**Applied during this Phase 7** (project files edited directly; framework rule mirrored to the vault in the same session per rule 16 — python exact-string edits / single-file `cp` for the whole-file mirror; every written file NUL-checked at 0 with positive control):

- **AP-1** · Type: project-layer · Target: `.claude/project/conventions/derivation-coverage.md` · Change: `MECANISMO` added to the closed disposition enum (zero live instances today; names the future instance source; instructs downstream instruments not to expect live ones) + new rule 5 **Coverage AUDIT** (count check catches missing rows; only the per-row audit catches lying rows; R-CUERPO applies per data-dependent INCLUIDO). Evidence: `grep -c MECANISMO` → 3; `grep -c 'Coverage AUDIT'` → 1.
- **AP-2** · Type: **framework** (mirrored) · Target: `.claude/rules/19-evidence.md` + vault `rules/19-evidence.md` · Change: R-DERIVA gains the MECANISMO disposition bullet and the **"Coverage audit — a row can lie"** bullet with the S9C evidence. Evidence: `grep -c 'Coverage audit'` → 1 mounted; `diff -q` mounted↔vault → identical; 0 NUL both.
- **AP-3** · Type: project-layer · Target: `.claude/project/conventions/agent-loss-protocol.md` (new) · Change: abnormal agent end ⇒ working tree UNTRUSTED; 0-token from-zero verification (touched set vs authorized set, NUL, frozen instruments verbatim, unpiped gates, caps) before any fix-run/re-invocation; freeze-as-verification-contract as Phase 3 exit criterion. Evidence: `test -f` + `grep -c 'VERIFICATION CONTRACT'` → 1.
- **AP-4 (re-application)** · Type: framework (mirrored) · Target: vault `rules/19-evidence.md` · Change: S9B AP-4's lost mirror restored (R-DERIVA + Reenvío) — see §4.2. Evidence: vault `grep -c R-DERIVA` → 2, `Reenvio = afirmacion` → 1, `diff -q` identical.
- **AP-5** · Type: project-layer · Target: `.claude/project/lessons-learned/LL-005-nominal-included-row.md` + INDEX row (same change block) · Change: the nominal-INCLUIDO class. Evidence: `grep -c LL-005 INDEX.md` → 1.
- **AP-6** · Type: telemetry-debt closure · Target: `docs/process/agent-telemetry/REQ-20260829-S9C-telemetry.json` (new) · Change: consolidated per-run JSON emitted (3rd-carry backlog item), token provenance and the 4b truncation noted in-file. Evidence: file on disk, 0 NUL.

**Proposed only** (framework tier — land via `/kuraka-harvest`; counters in my patch-ledger memory):

- **FD-16** *(5 retros — sharpened by §4.2's mirror regression)* · **FD-ARKI** *(5)* · **FP-1** *(4)* · **FP-2** *(4; chown failed a 4th cycle)* · **FP-3** *(3)* · **FP-4** *(3)*.
- **FP-5** *(2 retros — sustained §5.1)* · `kuraka-policies.md` §Token Budget: dual bands; refinement — the ex-ante declaration's durable home is the freeze/analysis artifact's §Instrumentos header, checkpoint optional.
- **FP-6** *(new)* · `kuraka-policies.md`: agent-loss protocol (framework twin of AP-3) — abnormal agent end ⇒ from-zero deterministic verification before any re-invocation.
- **FU-S9B-1** *(2 retros)* · vault `skills/kuraka.md`: `pattern-detector` into the on-demand table (today only mentioned at :422, outside it).

---

## 7) Next-Requirement Guardrails

- **Mandatory derivation check, upgraded:** coverage table + count check with the source open **+ per-row audit** — a data-dependent INCLUIDO cites a live instance or becomes MECANISMO (AP-1/AP-2).
- **Mandatory freeze exit criterion:** authorized file set with caps + exact instrument commands + invariant→test table — the agent-loss protocol's precondition (AP-3).
- **Mandatory pre-cycle command (4th restatement):** `stat -f '%Su' node_modules backend/node_modules frontend/node_modules packages/contracts/dist` must print `xmn` ×4 (today: `root` ×4). User `sudo` action.
- **Vault mirror durability (user action):** commit the vault's rule-19 (and any future mirrored edit) in the vault's git this session — the mirror has now been lost once as working-tree state (§4.2).
- **Persist the checkpoint file** for every cycle (S9C: none on disk).
- **Open follow-ups:** **FU-S9C-1** — `.edge.cond` needs `kind` on `AylluEdge` (`contracts:281-284`, `{from,to}` only; positive control `AylluSkillLink.kind`:289); the label MECANISMO rows (freeze §4.3) become live with it. **FU-S9C-2** — animate only `.hot` IF jank; trigger **not yet armed**: the smoke omitted the CPU observation freeze §4.4 mandated (`grep -ci 'cpu|jank'` → 0) — next /ayllu smoke carries an explicit CPU row. **GraphCanvas.test.tsx debt** — 465 LOC today (`wc -l`, re-measured; the freeze recorded 483 pre-cycle — it shrank, both figures cited), exempt from the ≤300 cap by H2 but standing refactor debt. **useCanvasView()** — `frontend/src/lib/useCanvasView.ts:59-168`, 110 lines vs `max_function_loc: 50` (note: file moved from `hooks/` to `lib/` — ledger path updated); triage-deferred, schedule the split, don't re-defer silently. **Inherited open:** chown (4th), stash@{0}, SEC-3 (verified absent again, positive control pasted §0), FU-8a (/ayllu under the shell), FU-S9B-1.
- **Run `detect-patterns` BEFORE the next REQ** — see closing note.

---

## 8) Token & Latency Telemetry

**Telemetry completeness check:** **NOT complete — debts, each justified:**
1. No consolidated JSON existed at audit entry (3rd cycle) — **emitted by this audit** (AP-6) from the orchestrator session's totals; those totals are `[SIN VERIFICAR — origen: reporte del orquestador]` (no checkpoint on disk to cross-check; HOOK-LOG confirms the three launch *events*).
2. `tool_uses`/`duration_ms` absent for 1+2 and 3 (HOOK-LOG bounds wall-clock only: 1+2 ≤ ~40 min, 3 ≤ ~10 min between launches).
3. The 4b band (250K) is the orchestrator's declared figure, unverifiable without the checkpoint — both ratios shown below.
4. 6.8 at 0 tokens with no duration — standing limitation.
No invocation went unrecorded as an event: HOOK-LOG holds exactly 3 agent rows for this cycle + this auditor (15:11:42).

| Phase | Agent | Tokens | Tool uses | Duration | Produced | Notes |
|-------|-------|-------:|----------:|---------:|----------|-------|
| 4b | frontend-developer | 332,182 | 117 | n/d | Full visual parity; 200 frontend tests (from 151) | 1.33× of declared 250K `[SIN VERIFICAR]` / 1.66× of policies' 200K ceiling; **report truncated — recovered §4.3**; 2,839 tok/tool-use = work, not re-paste |
| 3 | architect-reviewer | 133,790 | n/d | ≤~10 min | Freeze; H1–H5; instruments frozen with CAL pairs | **1.91× — declared-empirical (freeze §7); bought the entire §2 table.** FP-5's case (§5.1) |
| 1+2 | po-analyst | 132,345 | n/d | ≤~40 min | REQ + 46-row R-DERIVA table + N1 | 1.65× of 80K; first full R-DERIVA application |
| 6.8 | orchestrator | 0 | — | — | Smoke PASS: DOM-measured tiers/aria/negatives; 4 gates; hex-leak with positive control | Again the highest-yield phase per token |

**Totals:** **598,317** tokens across **3** agent runs — for a full visual-parity feature, 1 commit, +49 frontend tests, zero fix-runs. Reference: S9B spent 1,156,440 across 8 runs and needed 3 fix-runs; S9C spent 52% of that and needed none.

**Observations:**
- All 3 runs over target, none past an investigate ceiling, every overrun attached to named output (H1–H5, the 46-row table, the one-pass implementation). The pattern is now 3 cycles old and points at the bands, not the agents — FP-5 (§5.1).
- The cheapest instruments keep winning: the 0-token count check + coverage audit prevented a false defect; the 0-token from-zero verification absorbed a lost 332K report.

**Optimization backlog (carry into next cycle):**
- [ ] Persist the checkpoint; record `tool_uses` for every run (2 of 3 missing again).
- [ ] chown gate (4th carry). Stash drop. SEC-3 before any new doc-reading endpoint.
- [ ] Commit vault mirrors in-session (new — §4.2).
- [ ] FP-5 + FP-6 + FU-S9B-1 at the next harvest.

---

## What Went Well

- **R-DERIVA held its first full load** — 46 rows, source-open count check, a data-grounded DIFERIDO with positive control — and the cycle improved the rule from inside (the audit, the MECANISMO disposition) instead of merely complying with it.
- **Prevention over detection, measurably:** S9B's shape (3 post-implementation smoke defects, 3 fix-runs) did not recur; its freeze-visible equivalents died in Phase 3 (H1/H2/H4/H5) at ~0 marginal cost.
- **`tierClass()` total by design** (`graphDecor.ts:33-35`) — a prior failure class (AgentKey default) engineered out preventively, before any incident.
- **Negatives only when they bite** — verified in both directions in the real DOM (smoke §3): governance badges inform without narrating absence to the screen reader.
- **Accessibility without sacrificing the effect** — dimming kept at .2/.08 with three safeguards (focus/hover restore, `prefers-contrast: more`, relations as text via the H4-firmed panel) instead of choosing between AA and the visual (freeze §5, smoke §3).
- **N1** — the `--ag-*` second consumer (`AgentCard.tsx:26`) found before retirement, not after.
- **The §0 gate earned its existence** — it detected and repaired a regressed framework patch that every other signal (green tests, clean cycle) would have missed.

---

## Confidence: HIGH

Every claim cites SMOKE-REQ-20260829-S9C.md, the `c08dd95` body, SCHEMA-FROZEN-REQ-20260829-S9C.md (H/F sections only, per the audit brief), HOOK-LOG.jsonl, or a command run during this audit (§0 evidence column; `AylluEdge`/`AylluSkillLink` bodies, `tierClass` body, `AgentCard.tsx:26`, `useCanvasView:59-168`, `GraphCanvas.test.tsx` 465, the REQ's coverage-table count lines :478-480, the CPU-grep on the smoke, and all §6 evidence greps were reproduced here). Soft spots, marked: (a) the three token totals and the 4b 250K band are the orchestrator's figures — no checkpoint on disk to cross-check (`[SIN VERIFICAR]` where re-asserted, including inside the emitted JSON); (b) the cause of the vault rules/19 regression is undetermined (evidence bounds it: clean file at 08-23 HEAD, no later commit/checkout in reflog, verified identical 08-28); (c) 1+2 and 3 tool_uses unrecorded, so their efficiency ratios are not computable; (d) whether Phase 5 judgment-review was consciously replaced by the frozen-instrument re-runs or skipped is inferred from HOOK-LOG absence + the freeze's §7 "Fase 5 re-corre" language — the decision record (checkpoint) does not exist.

---

> This RETRO was written **in-repo only**; the only vault writes this audit
> performed are the rule-19 mirror (AP-2 edit + AP-4 restoration — single-file
> copy per rule 16, verified `diff -q` identical, 0 NUL). The cycle-state
> backup (`kuraka-backup.py`) is the **orchestrator's** closing step, not this
> agent's, per the task brief.
