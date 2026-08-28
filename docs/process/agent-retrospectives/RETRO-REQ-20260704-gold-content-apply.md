# Final Audit — REQ-20260704-gold-content-apply (S5c: the gold CONTENT write ships — sidecar pipeline + firewall active refusal)

> Story chain: **S5c-1** (firewall `writeFrameworkPatch` + `ConfirmTokenVerified`
> capability + STEP-0 active refusal) → **S5c-2** (sidecar pipeline: traversal-guarded
> raw-Buffer `patchSidecar.ts` + the dispatch flip in `applyTriage`, gold-write-first,
> RL-5-first, `PATCH_MISSING=400`) → **S5c-3** (modal honesty copy + vault
> `_TEMPLATE.md` Patches section). 6 commits `c242d25..247687b`. Final gate
> **597+97 green** (`make check`); runtime smoke **GREEN on a temp vault**
> (`docs/process/smoke-tests/SMOKE-S5c.md`); the **real vault was never touched**
> (md5 proof). The control-plane now physically writes framework patches onto real
> vault `agents/<name>.md`, confirm-token enforced at **two layers** (service + firewall).
> Mode: **Normal full pipeline + dedicated 5.5** (4th dedicated 5.5; 6.5 folded into
> 6.8; 6.7 skipped, no infra).
>
> **This cycle DOGFOODED the framework rules committed 2026-07-03/04 (`a51f92d`,
> `483c224`)**: solution-outline pre-flow, T9 zero-token deterministic orchestrator
> verification, T10 delta-only fix-runs, scope-fidelity hard rules, pre-Phase-4
> environment pre-flight (first ever), reviewer digests (T8). It is the framework's
> **first evidence about its own newest rules** — evaluated per-rule in §3/§4.
>
> **Headline: ZERO rework loops.** No revert, no wrong-endpoint smoke, no false-green,
> no user-correction loop. Every defect found this cycle was **story/plan-level** and
> was caught in-phase or by the next phase's verification — at **less than half the
> token cost** of the comparable guai normal cycle (1.23M vs 2.68M) with MORE
> verification phases.

---

## 0) Prior-Retro Application Check (RUN FIRST)

Prior retro: `RETRO-REQ-20260625-S5b-2.md`. Its §7 guardrails were carried verbatim
into REQ §10; its §6 proposed 7 patches. Verification against the shipped cycle:

### §7 guardrails → did each land in the shipped cycle?

| Prior guardrail | Applied? | Evidence |
|---|:---:|---|
| **Firewall ACTIVE refusal is the BLOCKER** (gold write never reaches disk on the service's word alone) | ✅ | `backend/src/repositories/writeFirewall.ts:24` imports the `ConfirmTokenVerified` class **value**; `:48` `WriteFirewallCode` includes `"TOKEN_UNVERIFIED"`; `:69` capability `instanceof` + target binding checked **BEFORE any fs call** (STEP 0a/0b, `:44`, `:203-212`). S5c-1's core deliverable. |
| **LL-013 byte-preservation on the gold write** | ✅ | `backend/src/repositories/patchSidecar.ts`: 0 hits for `matter.stringify`/`JSON.stringify`/`yaml`; raw-`Buffer` reader (4 Buffer refs). Architect **executed** the byte round-trip in the freeze (caught utf-8 corruption in the string-param design → Buffer end-to-end mandate). Smoke proved 84 gold bytes Buffer-equal **including invalid UTF-8, a fence, and no trailing `\n`**. |
| **Dedicated Phase 5.5 (no folding)** | ✅ | Telemetry phase 5.5 `security-reviewer` run (102,809 tk, 26 uses) → APPROVED_WITH_LOW, 0 CRIT/HIGH. |
| **Nullable-field guards at the write seam** | ✅ | `backend/src/services/triageActions.ts:144` RL-5 scan skips `F.target_file === null` siblings; `:9`/`:73`/`:188` `BAD_REQUEST` sentinels pre-write (null/blank → reject before mint/verify). REQ §10 carries the rule (24 combined hits for LL-013/LL-014/nullable/z.enum/temp-vault/make-check). |
| **`make check` (lint+typecheck+test) is the green definition (LL-014)** | ✅ | `Makefile:9` `check: lint typecheck test` with the LL-014 comment (`:6`); every orchestrator external verify recorded `make check exit 0` (560+96 → 596+96 → 596+97 → 597+97). |
| **Disposable temp-vault smoke; real vault never written** | ✅ | `docs/process/smoke-tests/SMOKE-S5c.md` — GREEN: 403-mint → 200 → bytes equal → real vault md5 identical → replay 403. |
| **Enum rule (LL-008 exception: app-owned `z.enum`, external vocab `z.string()`)** | ✅ | Carried in REQ §10; no enum-class defect surfaced anywhere in the cycle (reviewer + 5.5 re-ran the invariant greps independently). |

### §6 proposed patches → did each land?

| Prior patch (file · change) | Applied? | Evidence |
|---|:---:|---|
| LL-014 body → `docs/process/lessons-learned.md` | ✅ | Line 220: `## LL-014 — El gate de "verde" de la Fase 4 DEBE incluir typecheck…` |
| Makefile `check` target = Phase-4 green | ✅ | `Makefile:9` (see above) |
| Architect review-check file `.claude/project/review-checks/architect-reviewer.md` (empirical freeze + nullable-as-adversarial) | ⚠️ **PARTIAL** | `.claude/project/review-checks/` contains **only `code-reviewer.md`** — the named file was **never created**. The *behavior* landed anyway: this architect **executed** the byte round-trip and treated the sidecar id as adversarial (traversal guards). But the practice remains uncodified project-side → §4 #5, re-proposed in §6. |
| Orchestrator post-Phase-4 live-verify explicit for write surfaces | ✅ **(superseded upward)** | Landed at **framework** level as T9 zero-token deterministic verification + pre-Phase-4 environment pre-flight (commits `a51f92d`, `483c224`, 2026-07-03/04) — exercised **5×** this cycle at 0 tokens. The strongest possible closure of this prior finding. |
| Frontend design-token existence check → review-check | ✅ | `.claude/project/review-checks/code-reviewer.md:31-32` §6 "Every CSS custom property a component references (`var(--x)`) is defined…" |
| dev-README `:5174`/`BACKEND_PORT` note (open **8+ cycles**) | ✅ | `README.md:33-38` documents `:5174` + the `BACKEND_PORT` override (Express AND the Vite proxy read it). **A 9-cycle debt finally closed.** |
| Standing debts (vault `VERSION`, sidebar prefix-match, verbose date) | ➖ carried | Not re-audited this cycle; none recurred as a defect. Still cheap, still batchable. |

**§0 verdict:** 6/7 patches landed (one landed *stronger* — as framework rules), 1
PARTIAL (the architect review-check file). The retro→apply→verify loop **held** — and
the S5b-2 guardrails demonstrably shaped the shipped code (the firewall refusal, the
Buffer mandate, and the null guards are all visible at exact lines). The PARTIAL is a
Systemic Issue (§4 #5): first occurrence, not yet escalating.

---

## 1) Summary

- **Total iterations: ZERO rework loops** — the first cycle in project history with
  no revert, no wrong-endpoint smoke, no false-green, and no user-correction loop, on
  the project's **largest and most dangerous surface yet** (the gold CONTENT write).
  The two `session_limit` cuts in Phase 4a were **harness events, not rework**: both
  hit at the final self-verification step with work complete, and the orchestrator
  completed verification externally at **0 tokens** (T9) — all checks PASS.
- **Main causes of (in-phase, non-loop) defects:** all **story/plan-level**, none
  reached code as a defect: (1) **story-AC self-contradictions ×3** (D1: S5c-3's
  recommended copy contradicted its own normative grep; D2: AC3's premise was false —
  no existing test asserted the old copy; S5c-2 AC7 demanded "verbatim" retention of a
  comment containing grep-banned words) — the cycle's recurring theme (§4 #1);
  (2) **test-plan pinned-title drift ×4** (isolation-run titles vs shipped titles);
  (3) one **reviewer severity miscalibration** (SMOKE-S5c.md flagged IMPORTANT though
  it is Phase 6.8's artifact — DEFERRED by the reviewer's own definition).
- **Estimated preventable iterations: 0 loops occurred; ~0 were latent.** The three
  story contradictions cost only flagged-deviation handling in Phase 4b and one
  adjudication — the earliest catch point is Phase 2 (a story self-consistency lint,
  §6 P1).
- **Cost: 1,226,609 tokens / 17 runs (12 token-bearing subagents + 5 zero-token
  orchestrator gates)** — **less than half** the comparable guai welcome-email normal
  cycle (2.68M) *with more verification phases*. The halving is attributable to the
  new framework rules this cycle dogfooded (§8).

### Headline 1 — the dogfood verdict: every new framework rule paid, with numbers

This cycle is the first run under the 2026-07-03/04 framework rules. Verdict per rule:

| New rule | Evidence this cycle | Verdict |
|---|---|---|
| **Solution-outline pre-flow** | P1's live-data census produced OBS-2 (all 16 agents contain fences) which **killed the in-card patch option before any story existed** → the sidecar architecture was decided pre-Phase-2; **zero design pivots** afterward. | **PAID** — the load-bearing decision was made at the cheapest phase. |
| **T9 zero-token orchestrator verification** | 5 orchestrator-gate entries at **0 tokens** covering: scope-fidelity diffs (4/4, 8/8, 2/2 files), frozen-file checks, RL-6 grep, LOC caps, `make check` ×4, isolation runs. Made both session-limit cuts **harmless** (the cut step was exactly the step T9 owns). | **PAID, twice over** — verification cost collapsed to 0 AND became limit-proof. |
| **T10 delta-only fix-runs** | Security fix 31,534 tk + coverage fix 27,991 tk = **59.5K for both fix passes**, vs 154K (clinica) / 115K (guai) for same-shape single fixes pre-T10 — **~75–80% cheaper per fix**. | **PAID** — fix-run cost is now a rounding error. |
| **Pre-Phase-4 environment pre-flight (FIRST EVER)** | Baseline **532+96 green** recorded in the checkpoint, `baseline_red=[]` → every later `make check exit 0` is attributable to the cycle; **zero** "is this failure pre-existing?" excursions (contrast: S5b-2 surfaced a 3-cycle-latent pre-existing typecheck break mid-review). | **PAID** — closes the attribution hole LL-014 exposed. |
| **Scope-fidelity hard rules** | 14/14 changed files authorized; `confirmToken` proven additive-only by diff; frozen files untouched by diff; D1/D2 handled as **FLAGGED deviations, not silent rewrites** (frontend-developer reworded AC7's impossible comment and flagged it). | **PAID** — the no-silent-deviation culture is observable in the artifacts. |
| **Reviewer digests (T8)** | code-reviewer: **21 tool uses over a 14-file surface** vs S5b-2's 86 tool uses over a *smaller* surface (−76% tool uses); tokens 110,358, in-band. | **PAID** — the digest bounds the reviewer's exploration. |

### Headline 2 — the sidecar decision was evidence-driven at Phase 1

P1's census produced the two observations the whole architecture rests on: **OBS-1**
(the only real framework finding on the live board targets `rules/`, a decorated
cell — see §7 follow-ups) and **OBS-2** (all 16 agents contain fences → an in-card
patch block is structurally unsafe). OBS-2 killed the in-card option; the sidecar
pipeline (patch content lives beside the card, read as raw Buffer, id
traversal-guarded) is a **direct consequence of live data**, not taste. LL-010's
proactive census, now load-bearing for the 4th cycle.

### Headline 3 — the freeze EXECUTED its checks (the S5b-2 practice, upgraded)

The architect didn't just reason — it **ran the byte round-trip** and caught that the
string-param design would corrupt invalid-UTF-8 gold content → froze the **Buffer
end-to-end mandate**. It also found the sidecar-id traversal hole, both LOC-cap
violations, designed the capability class, and fixed a broken story grep. 144,902 tk
— over its 80K target, under the 150K cap — and the spend bought real pre-code
catches (4th consecutive cycle of pre-code MAJOR-class value on a write seam).

### Headline 4 — the 5.5 PROVED the capability gap instead of asserting it

The security-reviewer **compiled** a structural forgery of the capability class
(pre-fix it was structurally forgeable without a cast; runtime still failed closed —
no bypass) → the T10 fix run added the **brand field** (nominal typing) + a forgery
battery row (`@ts-expect-error` compile half + runtime `TOKEN_UNVERIFIED` half) in
+29 lines / 31.5K tokens. Symlink parity was adjudicated ACCEPTED with a written
trust-boundary trace (INFO residual, §7). APPROVED_WITH_LOW, 0 CRIT/HIGH.

---

## 2) Timeline of Rework

**The timeline itself is the finding: there is no rework to tabulate.** For the first
time, the table documents in-phase catches only — every row was resolved inside its
phase or by the immediately-next gate, at zero loop cost.

| Phase | Issue | Root Cause | Preventable? | Fix |
|-------|-------|-----------|--------------|-----|
| 1 (po-analyst) | None — GATE0 PASS. Census → OBS-1 (`rules/` target) + OBS-2 (fences → sidecar). 122,399 tk, slightly over the 120K target. | n/a | n/a | REQ + sidecar recommendation + S5c-1/2/3 cut. |
| 2 (story-refiner) | **3 AC self-contradictions shipped in the stories** (found later): D1 — S5c-3's recommended copy trips the story's own normative grep; D2 — AC3 premised on a nonexistent test; S5c-2 AC7 — "verbatim" comment retention vs grep-banned words. | Story text asserts a normative grep AND literal content violating it; AC premises about existing code were not cited-against-code (the 6 REQ gaps WERE verified-against-code — the discipline covered REQ gaps but not AC premises/pinned strings). | **Yes — at Phase 2**, with a story self-consistency lint (§6 P1). | D1/D2 handled as flagged deviations in 4b; AC7 reworded + flagged by the dev. Zero code impact. |
| 2.5 (test-engineer) | 4 of 8 pinned isolation-run titles drifted from shipped test titles. | Plan pinned exact full title strings months of code before the tests existed. | **Partial** — pin by file+describe/grep pattern instead (§6 P5). | Plan doc fixed post-coverage; tests themselves existed and pass. |
| 3 (architect) | None — APPROVED_WITH_MINOR, 0 BLOCKER, 5 IMPORTANT resolved in-freeze. **Caught pre-code:** utf-8 corruption (by executing the round-trip) → Buffer mandate; sidecar traversal hole; 2 LOC-cap violations; a broken story grep. | n/a (pure freeze value, 4th consecutive cycle) | n/a | SCHEMA-FROZEN-S5c. |
| Pre-flight (orchestrator, 0 tk) | None — baseline 532+96 green, `baseline_red=[]`. First ever. | n/a | n/a | Checkpoint record. |
| 4a S5c-1 / S5c-2 (backend) | **`session_limit` ×2 — both AT the final self-verification step, work complete.** Not rework: the orchestrator completed verification externally at 0 tk (T9), all PASS. | The implementer's terminal self-verify suite duplicates exactly what T5/T9 assigns to the orchestrator — the tail is the marginal token block that hits the limit. | **Yes — by design** (§4 #2, §6 P3): implementers should END at "ready-for-external-verify", not re-run the full gate. | External verifies: scope 4/4 + 8/8, RL-6 grep 0, LOC caps, `make check` 560+96 / 596+96, isolation groups PASS. |
| 4b S5c-3 (frontend) | 2 story defects (D1/D2) surfaced at implementation. | Phase-2 contradictions (above). | Yes — Phase 2. | **FLAGGED deviations, not silent** — scope-fidelity culture working. 62,826 tk, clean. |
| 5 (code-reviewer) | **1 severity miscalibration:** SMOKE-S5c.md flagged IMPORTANT/gate though it is Phase 6.8's artifact — per the reviewer's own DEFERRED definition it should have been DEFERRED. | The DEFERRED rule doesn't name phase-boundary artifact ownership explicitly. | **Yes** — one line in the DEFERRED definition (§6 P4). | Orchestrator adjudicated → DEFERRED; resolved by 6.8 writing SMOKE-S5c.md. Also: found the freeze's own grep bug ("attest" contains "test") — PRAISE. 4 MINOR + 2 PRAISE otherwise. |
| 5.5 (security) | None — APPROVED_WITH_LOW. Proved structural forgeability by compilation (runtime failed closed); symlink parity adjudicated with a trust-boundary trace. | n/a | n/a | T10 fix: brand field + battery row, +29 lines, 31,534 tk. |
| 6 (coverage) | 2 PARTIAL (one-line nothing-on-disk halves) + 1 MISSING (= the 6.8 artifact) + the title drift ×4. Green-test integrity 4/4. | Plan-level, minor. | Partial | T10 micro-fix: halves via existing helpers, +4 lines, 27,991 tk, 66 tests green. |
| 6.8 (orchestrator, 0 tk) | None — GREEN: 403-mint → 200 → 84 gold bytes Buffer-equal (invalid UTF-8 + fence + no trailing `\n`) → card applied → **real vault md5 identical** → replay 403. | n/a | n/a | SMOKE-S5c.md (resolves the P5 item). |

---

## 3) Agent Findings

### po-analyst (Phase 1) — census-driven architecture kill, PRAISE; watch the budget edge

- **What went RIGHT:** GATE0 PASS first pass (LL-010, 4th cycle). The live-data
  census did the cycle's highest-leverage work: **OBS-2** (all 16 agents contain
  fences) killed the in-card patch option pre-story; **OBS-1** identified that the
  only real framework finding targets `rules/` (a decorated cell) — correctly scoped
  OUT of this cut and into follow-ups (§7). The sidecar recommendation + the
  S5c-1/2/3 story cut both held unchanged through the whole pipeline.
- **What failed:** Nothing material. 122,399 tk is **slightly over the 120K target**
  (budget_ok recorded true; the overage is ~2%). Watch, don't act.
- **Instruction update:** none. Positive reinforcement: the census→kill-option→
  architecture chain is the solution-outline pre-flow working as designed.

### story-refiner (Phase 2) — the cycle's one real defect source: AC self-contradiction ×3

- **What went RIGHT:** 3 stories, 6 REQ gaps filled **verified-against-code**,
  authorized file-sets per story (the scope-fidelity substrate), 79,102 tk — efficient.
- **What failed:** **Three self-contradictions inside the ACs** — the cycle's
  recurring theme (§4 #1): (D1) S5c-3's *recommended copy* violated the story's *own
  normative grep*; (D2) AC3 asserted "the existing test pins the old copy" — no such
  test existed; (AC7) demanded **verbatim** retention of a comment containing words
  the same story's grep bans (self-contradiction by construction). The
  verified-against-code discipline was applied to REQ gaps but **not** to (a) AC
  premises about existing code and (b) pinned literal strings vs the story's own greps.
- **Why:** normative greps and literal content are written in different passes of
  story authoring and never cross-checked; premises about the codebase feel "known"
  and skip citation.
- **Instruction update (framework — this is universal, and it recurred 3× in ONE
  cycle):** add an **AC self-consistency lint** to
  `/Users/xmn/Documents/Agentes/AgentesTrabajos/kuraka/agents/story-refiner.md`
  (exact text in §6 P1): before finalizing, run every normative grep the story
  declares against every literal string the story pins; cite file:line for every AC
  premised on existing code/tests.

### test-engineer (Phase 2.5 + Phase 6) — strong plan, one brittle pinning choice

- **What went RIGHT (2.5):** 48-test plan, 8 isolation commands, **7 testability
  risks all adopted by the freeze** (the 2.5→3 handoff working), 13 excluded
  categories, 0 scope conflicts — 63,299 tk. **(6):** 33 COVERED / 2 PARTIAL / 1
  MISSING (correctly identified as the 6.8 artifact), green-test integrity 4/4, found
  the title drift itself — the validator caught the planner's own defect.
- **What failed:** 4 of 8 pinned isolation titles drifted from shipped titles —
  pinning **exact full title strings** pre-implementation is structurally brittle.
- **Instruction update (project-layer):** pin isolation entries by **file +
  describe-block (or a grep pattern)**, not exact test titles (§6 P5).

### architect-reviewer (Phase 3) — EXECUTED the freeze, 4th consecutive pre-code MAJOR value

- **What went RIGHT:** ran the byte round-trip → caught **utf-8 corruption** in the
  string-param design → **Buffer end-to-end** frozen; found the **sidecar-id traversal
  hole**; caught **both LOC-cap violations** pre-code; designed the
  `ConfirmTokenVerified` **capability class**; made chmod injection normative; fixed a
  broken story grep (a Phase-2 backstop it performed unprompted); 2 set expansions,
  both justified. 0 BLOCKER, 5 IMPORTANT resolved in-freeze, zero re-cycles.
- **What failed:** Nothing on substance. **144,902 tk — over the 80K target, under
  the 150K cap.** The overage is accounted for by executed (not reasoned) checks; the
  round-trip execution alone paid for it. Note the *one* miss that leaked to Phase 5:
  the freeze's own grep bug ("attest" contains "test") — caught by the code-reviewer.
- **Instruction update:** none punitive. **The empirical-freeze practice is still not
  codified project-side** (§0 PARTIAL) — §6 P6 re-proposes the review-check file so
  the practice survives agent prompt drift.

### backend-developer (Phase 4a ×2 + two T10 fix runs) — clean at scale; the self-verify tail is dead weight

- **What went RIGHT:** S5c-1: `writeFrameworkPatch` (Buffer e2e, STEP-0 active
  refusal) + the capability class (additive-only, proven by diff) + 28 tests. S5c-2:
  `patchSidecar.ts` (traversal-guarded raw-Buffer reader) + the dispatch flip
  (gold-write-first, RL-5-first, `PATCH_MISSING=400`) + `triageApplyErrors.ts`
  extraction (413→318 LOC) + 36 tests — 86 tool uses, the cycle's biggest run
  (231,096 tk), zero scope violations across 8 authorized files with frozen files
  provably untouched. **T10 fix runs: 31,534 + 27,991 tk** — the delta-only digest
  validated against the 154K/115K pre-T10 antipattern.
- **What failed:** Nothing in the code. **Both story runs hit `session_limit` at the
  final self-verification step** — i.e., after the work, while re-running the full
  gate the orchestrator was going to run anyway (T9). The tail is simultaneously the
  **highest-token** and **lowest-value** segment of an implementer run.
- **Instruction update (framework):** end implementer runs at
  **READY-FOR-EXTERNAL-VERIFY** — run only the new tests in isolation, then stop; the
  orchestrator owns `make check` + scope diffs + invariant greps deterministically
  (§6 P3). This converts session limits from a lurking hazard into a non-event *by
  design* rather than by luck, and reclaims the tail tokens.

### frontend-developer (Phase 4b) — the no-silent-deviation culture, demonstrated

- **What went RIGHT:** modal honesty copy (structural zero-diff), vault
  `_TEMPLATE.md` Patches section (+18/−0), copy pinned by test — 62,826 tk, clean.
  **The exemplary behavior:** hit D1/D2 (story contradictions) mid-implementation and
  **flagged both as deviations instead of silently "fixing" the story** — and
  reworded AC7's impossible comment with a flag. This is exactly what the
  scope-fidelity hard rules ask for under a defective spec.
- **What failed:** Nothing.
- **Instruction update:** none. Positive reinforcement in the strongest terms — cite
  this run as the reference example of deviation handling.

### code-reviewer (Phase 5) — digest-bounded, found the freeze's bug; one calibration slip

- **What went RIGHT:** scope-fidelity diff on **all 14 files** (PASS); found the
  freeze's own grep bug ("attest" contains "test" — reviewing the *reviewer
  upstream*, the right posture); 4 MINOR + 2 PRAISE; correctly deferred symlink
  semantics to 5.5. **T8 digest effect: 21 tool uses** vs 86 on S5b-2's smaller
  surface — the digest bounds exploration (−76%). 110,358 tk, in-band.
- **What failed:** **flagged the missing SMOKE-S5c.md as IMPORTANT/gate** although it
  is Phase 6.8's artifact — by its **own DEFERRED definition** it should have been
  DEFERRED. Cost: one orchestrator adjudication (no loop).
- **Instruction update:** one line in the DEFERRED definition: *an artifact owned by
  a later phase is DEFERRED by definition — check artifact ownership before assigning
  severity* (§6 P4).

### security-reviewer (Phase 5.5, 4th dedicated) — proof-by-compilation, PRAISE

- **What went RIGHT:** **PROVED** the capability class was structurally forgeable by
  compiling the forgery (and proved runtime fails closed — no bypass), rather than
  asserting it → drove the surgical brand-field fix; adjudicated symlink parity with
  a written trust-boundary trace (ACCEPTED, INFO residual); re-ran all P1–P12
  invariant greps **independently** (not trusting upstream). APPROVED_WITH_LOW, 0
  CRIT/HIGH, 102,809 tk.
- **What failed:** Nothing.
- **Instruction update:** none. The dedicated-5.5 trigger ("any gold-path write →
  un-fold") is now validated a **4th** time; proof-by-compilation should be cited as
  the standard for type-level security claims.

### orchestrator (pre-flight + T9 gates ×3 + fix-verify + 6.8 smoke — 0 tokens total)

- **What went RIGHT:** the cycle's structural win. **5 zero-token entries** covered:
  the first-ever environment pre-flight (baseline 532+96, `baseline_red=[]`); three
  external verifies (scope 4/4, 8/8, 2/2; frozen-file diffs; RL-6 grep 0; LOC caps;
  `make check` ×3; isolation groups); the fix-gate (`make check` 597+97); and the 6.8
  temp-vault smoke (bytes Buffer-equal incl. invalid UTF-8; real vault md5 identical;
  replay refused). **Both session-limit cuts were harmless BECAUSE this external
  verification existed** — the S5b-2 "live-verify" proposal, landed as T9, earned its
  keep immediately.
- **What failed:** Nothing.

---

## 4) Systemic Issues

1. **Story-AC self-contradiction ×3 in ONE cycle — the recurring theme and the only
   real defect source.** D1 (recommended copy vs own normative grep), D2 (false
   premise about an existing test), AC7 (verbatim-retention vs grep-ban,
   contradiction by construction). All three share one root cause: **the story's
   normative greps and its literal content/premises are authored in separate passes
   and never cross-checked.** Earliest catch point: **Phase 2**, mechanically — run
   the story's own greps against the story's own pinned strings; require file:line
   citations for premises. The architect backstop (it already fixed one broken story
   grep unprompted) is the second net. This is **universal, not project-specific** →
   framework patch (§6 P1 + P2).

2. **The implementer self-verify tail is structurally redundant under T9 — and it is
   where session limits bite.** Both 4a runs were cut at exactly the terminal
   full-gate re-run, i.e., the step T5/T9 assigns to the orchestrator anyway. The
   cuts were harmless *this* cycle because T9 existed; the fix is to make that
   harmlessness **by design**: implementers end at READY-FOR-EXTERNAL-VERIFY after
   isolated new-test runs; the orchestrator owns the deterministic gate (§6 P3).
   Framework-level — it also reclaims the tail tokens of every implementer run in
   every consumer project.

3. **Reviewer severity miscalibration on phase-boundary artifacts (×1).** The
   code-reviewer gate-flagged Phase 6.8's artifact. One-line DEFERRED-definition fix
   (§6 P4). Watch for recurrence; first occurrence, low severity, but adjudications
   cost orchestrator attention.

4. **Pre-implementation exact-string pinning is brittle (title drift ×4).** The plan
   pinned full test titles before code existed; 4 drifted. Pin by file+describe/grep
   pattern (§6 P5). Project-layer.

5. **A prior-retro patch landed only PARTIALLY: the architect review-check file was
   never created** (`.claude/project/review-checks/` has only `code-reviewer.md`).
   The behavior it encodes ran anyway this cycle (executed round-trip, adversarial
   nullable handling), but practice-without-codification is exactly what §0 exists to
   catch — first occurrence; if it is still absent next retro it becomes escalating.
   Re-proposed concretely in §6 P6.

6. **Positive systemic evidence (record it as deliberately as failures):**
   (a) **zero rework loops** on the most dangerous surface yet; (b) all six new
   framework rules produced measurable value on first contact (§1 Headline 1 table);
   (c) the S5b-2→S5c guardrail chain is visible **at exact lines in shipped code**
   (§0) — the retro loop is not ceremonial; (d) the no-silent-deviation culture
   produced flagged deviations under a defective spec instead of silent story
   rewrites; (e) the 9-cycle README `:5174` debt finally closed.

---

## 5) Workflow Improvements (Concrete)

1. **Story self-consistency lint at Phase 2 (framework)** — the earliest-phase kill
   of the cycle's only defect class. Mechanical, near-zero cost: greps × pinned
   strings cross-check + cited premises. §6 P1.
2. **Architect backstop line (framework):** the freeze re-runs each story's
   normative greps against the story's pinned strings (it fixed one broken grep this
   cycle unprompted — make it a listed check). §6 P2.
3. **Implementer runs end at READY-FOR-EXTERNAL-VERIFY (framework):** delete the
   terminal full-gate self-verify from implementer prompts; isolated new-test runs
   only; T9 owns the gate. Converts session-limit fragility into a designed handoff
   and reclaims the tail tokens. §6 P3.
4. **DEFERRED-definition clarification for the code-reviewer:** later-phase-owned
   artifacts are DEFERRED by definition. §6 P4.
5. **Test-plan pinning convention (project-layer):** file + describe-block/grep
   pattern, never exact full titles. §6 P5.
6. **Create the architect review-check file (project-layer, carried from S5b-2):**
   codify executed-freeze + nullable-as-adversarial + (new) story-grep backstop. §6 P6.
7. **Carry the follow-up surfaces explicitly (§7):** `rules/`-target apply (OBS-1),
   S7 propagation, `triageActions.ts` at the 400-LOC cap, symlink INFO residual.

---

## 6) Patches Proposed

**Do not apply during this audit — proposals only.** P1–P4 are framework (universal;
require contributing to the vault repo); P5–P7 are project-layer.

```
P1
- Type: framework
- Target: /Users/xmn/Documents/Agentes/AgentesTrabajos/kuraka/agents/story-refiner.md
- Change: add under the AC-authoring rules:
  "## AC self-consistency lint (MANDATORY before finalizing)
   1. Collect every normative grep/pattern the story declares (banned words, required
      patterns, RL-* invariant greps). Run each against every LITERAL string the story
      pins (recommended copy, comments to retain, titles, error messages). A pinned
      string that trips the story's own grep is a story DEFECT — fix the story, never
      ship the contradiction to Phase 4.
   2. Any AC premised on the EXISTING state of code or tests ('the current test
      asserts X', 'component Y already renders Z') MUST cite file:line evidence
      gathered live — the same verified-against-code discipline used for REQ gaps.
      An uncited premise is a gap, not a fact.
   Source: kuraka-control REQ-20260704 — 3 AC self-contradictions in one cycle
   (D1 copy-vs-own-grep, D2 false test premise, AC7 verbatim-vs-grep-ban)."
```

```
P2
- Type: framework
- Target: /Users/xmn/Documents/Agentes/AgentesTrabajos/kuraka/agents/architect-reviewer.md
- Change: add to the freeze checklist:
  "- Re-run each story's normative greps: (a) confirm each grep is well-formed and
     matches what it claims to match (word boundaries — e.g. 'attest' contains
     'test'); (b) run them against the story's own pinned literal strings. A story
     that contradicts itself must be corrected in the freeze, with the correction
     recorded as a story deviation."
```

```
P3
- Type: framework
- Target: /Users/xmn/Documents/Agentes/AgentesTrabajos/kuraka/skills/implement-story.md
  (+ mirror one paragraph in agents/backend-developer.md and agents/frontend-developer.md)
- Change: replace the terminal self-verification instruction with:
  "## End state: READY-FOR-EXTERNAL-VERIFY
   Do NOT re-run the full gate suite (make check / full test run / scope diff /
   invariant greps) at the end of your run — the orchestrator executes those
   deterministically at 0 tokens (T9) and its result is authoritative. Your closing
   steps are exactly: (1) run ONLY the new/modified tests in isolation and paste the
   command + result; (2) list your changed files against the authorized set; (3) emit
   'READY-FOR-EXTERNAL-VERIFY'. Rationale: the terminal full-gate tail is the
   highest-token, lowest-value segment and is where session limits strike (2× in
   kuraka-control S5c, both harmless only because T9 existed)."
```

```
P4
- Type: framework (with a project-layer fallback in review-checks/code-reviewer.md)
- Target: /Users/xmn/Documents/Agentes/AgentesTrabajos/kuraka/agents/code-reviewer.md
  (the DEFERRED definition)
- Change: append: "An artifact or check owned by a LATER phase (e.g. the Phase-6.8
  smoke report, Phase-6 coverage matrix) is DEFERRED by definition — verify artifact
  ownership against the phase map before assigning IMPORTANT/gate severity. Its
  absence at Phase 5 is expected, not a finding."
```

```
P5
- Type: project-layer
- Target: .claude/project/conventions/test-plan-pinning.md (new)
- Change: "Isolation-run entries in TEST-PLANs pin file path + describe-block name
  (or a grep -l pattern), NEVER exact full test titles — titles drift between plan
  and implementation (S5c: 4 of 8 drifted). The Phase-6 coverage pass reconciles and
  updates the plan doc."
```

```
P6
- Type: project-layer (carried from RETRO-S5b-2 §6 — landed PARTIAL, re-proposed)
- Target: .claude/project/review-checks/architect-reviewer.md (create the file)
- Change: the S5b-2-proposed body (EXECUTE mutation/containment mechanisms against
  the live store before freezing; every externally-owned nullable field is an
  adversarial input; freeze named invariants + attack table with a 'where' column)
  PLUS one new bullet from this cycle: "Execute the byte round-trip with
  adversarial content (invalid UTF-8, fences, no trailing newline) — S5c's executed
  round-trip caught utf-8 corruption a reasoned review had accepted" and the P2
  story-grep backstop.
```

```
P7
- Type: project-layer (backlog note)
- Target: docs/process (build backlog)
- Change: (a) `rules/`-target apply support — OBS-1: the only real framework finding
  on the live board targets rules/ (decorated cell); the shipped pipeline covers
  agents/<name>.md only. Story candidate after S7. (b) `triageActions.ts` is at the
  400-LOC file cap (400/400): the NEXT story touching it must extract first, then
  implement. (c) Standing cheap debts carried: vault VERSION, sidebar prefix-match,
  verbose-date render.
```

---

## 7) Next-Requirement Guardrails (carry into S7 / the rules/-target story)

- **Accepted risks this cycle (documented, not defects):**
  - **`rules/` targets not yet appliable** (OBS-1): the real board's one framework
    finding targets a decorated cell in `rules/` — out of S5c scope by design;
    becomes its own story (P7a).
  - **Symlink INFO residual:** parity ACCEPTED with a trust-boundary trace (5.5).
    Re-examine only if the trust boundary moves (e.g. multi-operator or remote mount).
  - **S7 propagation:** the apply writes the vault; **mount-to-ALL fan-out (RL-3)
    stays never-fully-automated** and is S7's surface. RL-6 (apply never mounts)
    held this cycle — keep the grep in every future gate.
  - **`triageActions.ts` at 400/400 LOC** — extraction-first rule (P7b).
- **Keep (validated this cycle):** T9 external verification for every implementer
  run; T10 delta-only digests for every fix; environment pre-flight before Phase 4
  (record baseline in the checkpoint); dedicated 5.5 for any gold-path/vault-write
  surface (4th validation); disposable-temp-vault smoke with the real-vault
  md5/byte-identity assertion; scope-fidelity diffs against authorized file-sets;
  capability-class (nominal, branded) token assertions at the firewall.
- **New for the next cycle:** story self-consistency lint (P1) runs in Phase 2;
  architect re-runs story greps (P2); implementers end at READY-FOR-EXTERNAL-VERIFY
  (P3); later-phase artifacts are DEFERRED (P4); test plans pin by
  file+describe (P5).
- **Byte-preservation (LL-013) extends to any `rules/` write** — the decorated-cell
  target makes surgical raw-region editing even more critical there.

---

## 8) Token & Latency Telemetry

`REQ-20260704-gold-content-apply-telemetry.json` — **1,226,609 tokens / 17 runs**
(12 token-bearing subagent runs + 5 zero-token orchestrator gates). Ranked by
`total_tokens` descending. (Durations include harness pauses/session-limit waits —
treat as wall-clock, not agent latency.)

| Phase | Agent | Tokens | Tool uses | Status | Produced | Notes |
|-------|-------|-------:|----------:|--------|----------|-------|
| 4a | backend-developer (S5c-2) | 231,096 | 86 | session_limit | patchSidecar + dispatch flip + errors extraction (413→318) + 36 tests | Biggest run; cut AT the self-verify tail (work complete) — T9 finished it at 0 tk. §4 #2. |
| 3 | architect-reviewer | 144,902 | 22 | ok | SCHEMA-FROZEN-S5c; EXECUTED round-trip → Buffer mandate; traversal hole; LOC caps; capability class | Over 80K target, under 150K cap — spend bought executed pre-code catches. |
| 4a | backend-developer (S5c-1) | 138,807 | 28 | session_limit | writeFrameworkPatch + capability + STEP-0 refusal + 28 tests | Cut at self-verify tail; T9 closed it. |
| 1 | po-analyst | 122,399 | 28 | ok | REQ + GATE0 PASS + OBS-1/OBS-2 + sidecar rec + story cut | ~2% over the 120K target; census was load-bearing. |
| 6 | test-engineer (coverage) | 111,486 | 33 | ok | 33 COVERED / 2 PARTIAL / 1 MISSING(=6.8) + integrity 4/4 + found title drift | In-band. |
| 5 | code-reviewer | 110,358 | 21 | ok | Scope diff 14/14 PASS; freeze grep bug; 4 MINOR + 2 PRAISE; 1 miscalibration | **T8 digest: 21 tool uses vs 86 on S5b-2's smaller surface (−76%).** |
| 5.5 | security-reviewer | 102,809 | 26 | ok | APPROVED_WITH_LOW; forgery PROVEN by compilation; symlink trace | 4th dedicated 5.5; proof-not-assertion. |
| 2 | story-refiner | 79,102 | 10 | ok | 3 stories, 6 REQ gaps verified-against-code | Efficient — but source of the 3 AC contradictions (§4 #1). |
| 2.5 | test-engineer (plan) | 63,299 | 6 | ok | 48-test plan; 7 risks adopted by freeze | Title-pinning drift ×4 (§4 #4). |
| 4b | frontend-developer | 62,826 | 21 | ok | Modal copy + _TEMPLATE.md + pinned test; D1/D2 FLAGGED | Reference example of deviation handling. |
| 5.5 | backend-developer (T10 fix) | 31,534 | 12 | ok | Brand field + forgery battery, +29 lines | **T10: 31.5K vs 154K clinica / 115K guai same-shape (−75–80%).** |
| 6 | backend-developer (T10 micro-fix) | 27,991 | 6 | ok | Nothing-on-disk halves, +4 lines, 66 green | T10 again — a fix pass for the price of a grep. |
| pre-4/4a×3/5.5 | orchestrator-gate ×4 + pre-flight | 0 | 0 | ok | Baseline 532+96; scope 4/4+8/8+2/2; RL-6 grep; LOC caps; make check ×4; isolation groups | **T9: verification cost = 0.** |
| 6.8 | orchestrator-smoke | 0 | 0 | ok | GREEN; bytes Buffer-equal incl. invalid UTF-8; real vault md5 identical; replay 403 | SMOKE-S5c.md. |

**Totals:** **1,226,609 tokens across 17 runs.** Zero rework loops.

**Token trend across cycles (kuraka-control):**

| Cycle | Tokens | Runs | Complexity | 5.5 | Rework loops | Notable |
|-------|-------:|:----:|:----------:|:---:|:---:|---------|
| S1 | 463,505 | 9 | M | folded | GATE0 rewrite | lessons born |
| S4 | 688,437 | 10 | L | DEDICATED | 1 BLOCKER | 1st dedicated 5.5 |
| S5b-1 | 803,664 | 10 | L (write) | DEDICATED | fix loops | first vault write |
| S5b-2 | 852,159 | 8 | L (gold gate) | DEDICATED | 2 fix loops | confirm-token |
| **S5c** | **1,226,609** | **17 (12+5×0)** | **XL (gold CONTENT write, 3 stories)** | **DEDICATED** | **ZERO** | **first cycle under the new framework rules** |

**Cross-project comparison — where the halving came from.** The guai welcome-email
**normal** cycle cost **2.68M**; S5c cost **1.23M (−54%)** while running MORE
verification (dedicated 5.5, 6.8 smoke, coverage validation, 5 orchestrator gates,
pre-flight) on a MORE dangerous surface. Attribution, most→least quantifiable:

1. **T10 delta-only fix runs:** 59.5K for both fixes vs 154K (clinica) / 115K (guai)
   for ONE same-shape fix — ≥100–120K saved directly, and it scales per fix.
2. **T9 zero-token verification:** 5 gate entries at 0 tokens. Pre-T9, gate
   verification lived inside subagent runs (part of guai's implementer/fix bloat)
   and, worse, its absence let false-greens spawn whole rework loops.
3. **ZERO rework loops:** in prior cycles, loops were the dominant non-first-pass
   cost (guai and clinica both paid six-figure loop taxes). Every S5c defect was
   caught in-phase — the outline pre-flow (architecture decided at P1) and
   scope-fidelity rules (no drift to re-review) removed the loop *generators*.
4. **T8 reviewer digests:** code-reviewer at 110K / 21 tool uses over 14 files —
   review cost stayed flat while the surface grew.
5. **Pre-flight:** zero "pre-existing failure?" excursions (a recurring silent cost
   in earlier cycles — cf. S5b-2's 3-cycle-latent typecheck hunt).

**Benchmark note:** S5c (1.23M, XL, 3 stories, zero loops) is the new reference for
*multi-story gold-write* cycles; do not compare single-story cycles against it.

**Optimization backlog (carry):**
- [ ] P3 (implementer READY-FOR-EXTERNAL-VERIFY) — reclaims the self-verify tail of
      EVERY implementer run and removes session-limit fragility by design.
- [ ] P1/P2 story self-consistency lint — cheapest kill of the cycle's only defect class.
- [ ] Watch po-analyst against the 120K target (2% over this cycle).
- [ ] Land the standing cheap debts (vault VERSION; sidebar prefix-match; verbose date).

---

## 9) pattern-detector Status

- **Corpus:** the vault's unified store has grown to **45+ retros across projects**
  (kuraka-control is now at **9** project-local retros with this one). The last
  cross-project pass fed the KURAKA-OPTIMIZATION-REPORT (14 common findings, 4
  waves; Wave 1 implemented 2026-06-27) — whose Wave-1 rules this cycle dogfooded.
- **Next pass due: after 5 new retros or by 2026-08-03**, whichever first. Not due
  yet; do not run now.
- **Threads to feed the NEXT pass:**
  1. **First-contact evidence for the new rules** (outline / T9 / T10 / pre-flight /
     digests / scope-fidelity) — all six paid with numbers (§1 Headline 1). The
     detector should look for the same effects in other consumers' first
     post-Wave-1 cycles.
  2. **Story-AC self-contradiction class** (×3 here) — check whether other projects'
     retros show the same greps-vs-pinned-strings authoring gap.
  3. **Session-limit cuts at the implementer self-verify tail** (×2 here) —
     P3 candidates a framework-wide prompt change; the detector should size the
     tail cost across projects.
  4. **Reviewer severity calibration on phase-boundary artifacts** (×1) — watch for
     recurrence before escalating beyond P4.
  5. **Positive confirmations:** dedicated-5.5 trigger (4th), temp-vault smoke
     posture (3rd write cycle), no-silent-deviation handling under a defective spec.

---

## Confidence: HIGH

Grounded in `REQ-20260704-gold-content-apply-telemetry.json` (1,226,609 tk / 17 runs,
sum re-verified), the cycle digest (commits `c242d25..247687b`, final gate 597+97,
smoke GREEN), and direct §0 evidence: `writeFirewall.ts:24/44/48/69/203-212`
(capability + TOKEN_UNVERIFIED), `patchSidecar.ts` (Buffer-only, zero stringify),
`triageActions.ts:9/73/144/188` (null guards / BAD_REQUEST), `Makefile:6-9`
(`check: lint typecheck test`, LL-014), `docs/process/lessons-learned.md:220`
(LL-014), `docs/process/smoke-tests/SMOKE-S5c.md`,
`docs/process/schemas/SCHEMA-FROZEN-S5c.md`,
`.claude/project/review-checks/code-reviewer.md:31-32` (design-token check),
`README.md:33-38` (`:5174`/`BACKEND_PORT`), and the absence of
`.claude/project/review-checks/architect-reviewer.md` (the one PARTIAL). Prior-retro
continuity from `RETRO-REQ-20260625-S5b-2.md` §6/§7.

---

## Verdict (for the orchestrator)

- **S5c: DONE.** The gold CONTENT write shipped with zero rework loops, two-layer
  token enforcement, byte-perfect writes proven on adversarial content, and the real
  vault untouched throughout. The prior retro's guardrails are all visible in the
  shipped code.
- **Apply patches?** Ask the user: P5–P7 (project-layer) can be applied immediately;
  P1–P4 (framework) go to the vault repo — P1 (story self-consistency lint) and P3
  (READY-FOR-EXTERNAL-VERIFY) are the two with the highest expected return.
- **Backup (orchestrator runs it — subagents never write the vault):**

```bash
python3 "${KURAKA_VAULT:-/Users/xmn/Documents/Agentes/AgentesTrabajos/kuraka}/kuraka-backup.py" /Users/xmn/Desarrollos/kuraka-control
```

- **pattern-detector:** not due (next pass after 5 new retros or 2026-08-03); feed
  §9's threads when it runs.
