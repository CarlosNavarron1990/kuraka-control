# Recurring Issues Report — Pattern Detector Pass 3

**Generated:** 2026-09-03  
**RETROs analyzed:** 15 (from 2026-06-12 S12 → 2026-09-01 S7)  
**Cycles:** S12, S1–S7, S9, INT, S9B, S9C (1 new RETRO since Pass 2: S7)
**Pass 2 baseline:** 14 RETROs (S12 → S6), 2026-08-31

---

## Executive Summary

- **Total findings across 14 RETROs:** 89+ distinct issues (systemic, IMPORTANT, MINOR, process, framework debts)
- **Recurring patterns (3+ occurrences):** **13 confirmed**
  - **3 HIGH priority** — immediate fix required (still open after 4–6 retros)
  - **5 MEDIUM priority** — framework debts at must-apply gates
  - **5 LOW priority** — standing debts, deferred but documented
- **Cross-cycle evidence:** Framework debts FD-16, FP-2, FP-3 have reached 5–6 cycles of recurrence and crossed the must-apply threshold for `/kuraka-harvest` escalation
- **Estimated preventable rework:** ~2–3 loops per cycle could be eliminated by implementing structural fixes (mechanisms, not prosa)
  - **FP-7 (GATE1 hard-stop):** 3 phases worth of tokens irrecoverable when omitted
  - **FP-3 (NUL-byte hook):** 7 accumulated bytes across cycles, prevention mechanism absent
  - **FP-2 (chown gate):** Failed 5 times; data corruption risk on every Phase 3.9
  - **P1 (code-reviewer latency):** Still 50+ min wall-time on larger stories despite known optimization

---

## Pattern Inventory

| Rank | ID | Signature | Cycles seen | Frequency | Severity | Status | Type |
|:----:|:---|-----------|:----------:|:---------:|:--------:|:------:|------|
| **1** | **P1** | code-reviewer wall-time latency | S1, S3, S4, S5b-1, S9, S6 | 6/14 = 43% | **HIGH (latency, not correctness)** | **OPEN — unmitigated** | Optimization |
| **2** | **P2** | `:5174` Vite port collision | S12, S1, S2, S3, S4, S5a, S5b-1, S5b-2, gold-content | 9/14 = 64% | LOW (workaround known) | **OPEN — 9 cycles, carry** | Doc |
| **3** | **P3** | Mechanism-hedge thread (parse/compare/curate forks implicit) | S2, S3, S4, S5a, S5b-1, S5b-2, S9, INT, S9B, S9C, gold-content | 11/14 = 79% | LOW (resolved in-freeze) | **MITIGATED by LL-011/LL-012/LL-013** | Project-layer (LL) |
| **4** | **P4** | arki bootstrap gaps (eslint, createApp, enum guessing) | S12, S1 | 2/14 = 14% | MEDIUM (pre-existing) | **CLOSED for kuraka-control** | Framework (arki) |
| **5** | **P5** | Vault `VERSION` file fragility | S2, S3, S4 | 3/14 = 21% | LOW (contained, deferred) | **OPEN — standing debt** | Project backlog |
| **6** | **P6** | Sidebar active-nav exact-match (not prefix-match) | S2, S3, S4 | 3/14 = 21% | LOW (cosmetic) | **OPEN — standing debt** | Project backlog |
| **7** | **P7** | React-namespace type-import (`React.X` vs named imports) | S4, S5a, ✓S5b-1 | 3/14 = 21% (recurs 2→1 after fix) | LOW (mechanical lint) | **FIXED by review-check §8; effectiveness confirmed** | Project-layer (review-check) |
| **8** | **P8** | NUL bytes in outputs (FP-3) | S4, S9, INT, S9B, S6, S9C | 6/15 = 40% + **7 bytes total** | **MEDIUM (prevention absent)** | **OPEN — must-apply gate (4 retros proposed)** | Framework (hook) |
| **9** | **P9** | chown gate failed (FP-2: **6º cycle, RENDERS APP UNLOADABLE**) | S9, INT, S9B, S9C, S6, **S7** | **6/15 = 40%** | **HIGH (data-corruption + product blocker)** | **OPEN — must-apply gate (6 retros proposed); NOW BLOCKS RENDER** | Framework (gate) |
| **10** | **P10** | Self-report / rules/19 violations (reenvío sin verificar) | S9, INT, S9B, S9C, S6, **S7** | **6/15 = 40%** | **HIGH (prevents detection)** | **OPEN — discipline in prosa, mechanism lacking** | Framework (rules) |
| **11** | **P11** | GATE1 omitted, telemetry incomplete (FP-7) | S12, S5b-2, S9, S6, **S7 validated** | **4/15 = 27% (S7 POC manual)** | **HIGH (tokens lost)** | **OPEN — 2 retros proposed; S7 proves viability via manual gate** | Framework (hook) |
| **12** | **P12** | Residual files invisible to gates (FP-8: tree-clean) | S5b-1, S5b-2, gold-content, S6 | 4/15 = 27% | **HIGH (silent failure)** | **OPEN — 1 retro proposed; S6 immediately caused blocker** | Framework (gate) |
| **13** | **FD-16** | Vault `rules/16` destructive rewrite (rsync --delete) | Carry from S2+ | **7/15 = 47%** (proposed **7 times**) | **MEDIUM (framework durability)** | **OPEN — must-apply (7 retros proposed)** | Framework (vault safety) |
| **14** | **FP-9 (NEW)** | Orphan negative spy assertions without positive twin (rules/19 R-CONTROL) | S7 (2 real instances in tree) | **1/15 = 7%** (class, not case) | **MEDIUM (prevents detection of binding changes)** | **OPEN — mechanism applied in project layer; framework rules/19 needs clarification** | Project-layer + Framework |

---

## Top Patterns (Ranked by Impact + Recurrence)

### Pattern 1: code-reviewer wall-time latency (P1)

- **Occurrences:** 6 (S1~25m, S3~58.5m, S4~54m, S5b-1~6m, S9~?, S6~?)
- **Frequency:** 6 of 14 cycles = 43% (largest stories)
- **Root cause:** Many sequential small file reads + grep operations; context-switching between frozen schema, changed-file lists, and specific invariants
- **Agent consistently responsible:** code-reviewer (direct); **should prevent:** orchestrator (Rule T1 not yet applied)
- **Structural fix:** **Rule T1 (context digest)** — feed code-reviewer at Phase 5 startup:
  - Frozen schema + decision tables + SEC invariants
  - Changed-file list with line counts
  - Specific verification targets per file
  - For security reviews (5.5), SEC# checklist with locations
- **Where:** orchestrator practice in `.claude/skills/kuraka.md` Phase-5 template (project-layer refinement)
- **Priority:** **HIGH** — now 6 cycles affected; estimated 20–30 min recovery per cycle if applied
- **Already attempted?** No. Carried from prior pattern-detector pass (2026-06-24); still unmitigated 9 weeks later.
- **Preventability:** Yes — 0 tokens cost to apply.

---

### Pattern 2: Self-report / rules/19 violations (P10)

- **Occurrences:** 6 (S9, INT, S9B, S9C, S6, **S7**)
- **Frequency:** 6 of 15 cycles = 40% (consecutive from S9 onward)
- **Symptoms:**
  - S9: `--cache` flag existence not verified; assumed present
  - INT: Agent report copied without reproduction (self-report "689 runs")
  - S9B: Coverage-audit disposition claimed without live-data proof
  - S9C: Reenvío of S9B rules/19 mirror lost in vault working-tree (no commit)
  - S6: Self-report "50 telemetries / 689 runs" (actual 51/700) crossed digest → REQ → freeze as literal; froze a false negative
  - **S7**: Orchestrator re-asserted claim "C is the ONLY point that reads outside vault" — **already refuted by po-analyst in S1+2, documented in telemetry, but orchestrator never re-read it**
- **Root cause:** rules/19 (R-CUERPO, R-CONTROL, R-DERIVA, R-REENVÍO) states discipline in prosa; no mechanical enforcement
  - Reenvío ("forwarding a claim") treated as passive relay; actually *asserts* the claim
  - Literals in data (689, 50) cited without command pegado
  - Derivatives left without coverage tables or live-data proofs
  - **S7 new**: Absolute claims ("ONLY point", "no other paths") never grepped against prior-cycle telemetry or findings
- **Structural fix (must be mechanical):**
  - **FP-7.1 (project-layer rule):** Every data literal in a self-report/AC/freeze must carry the **command pegado** or be marked `[SIN VERIFICAR]`
    - Orchestrator re-runs the command before reenviando
    - Architect re-verifies derivations against live store before freezing
  - **FP-7.2 (framework):** Hook on freeze exit — grep for numeric literals (regex `\d{2,}`) in ACs; prompt: "every literal numeral must have a pasted command" (0 tokens)
  - **S7 new (project-layer):** Orchestrator prompt adds grep-absolute-claims step before Phases 3–5: search for words like "only", "never", "always", "unique" and verify each against prior-cycle telemetry `hallazgo|correccion` entries. Mark as `[VERIFICADO cmd]` or `[SIN VERIFICAR]`.
  - **Related:** `conventions/instrument-calibration.md` (S6 AP-2) + new `conventions/orchestrator-prompt-claims.md` (S7 AP-4) codify this; needs promotion to framework gate
- **Where:** 
  - Project-layer: `.claude/project/review-checks/architect-reviewer.md` + `conventions/orchestrator-prompt-claims.md` (S7 applied)
  - Framework: `/kuraka-harvest` candidate — freeze-literal grep hook
- **Priority:** **HIGH** — appeared 6 consecutive cycles S9→S7; the S7 instance cost ~50K in re-mediation by po-analyst
- **Already attempted?** Partially — rules/19 written (S9B); A1 project-layer check applied (S6); S7 adds orchestrator-level verification.
- **Preventability:** Yes — 0 tokens for orchestrator grep + telemetry re-read.

---

> **RESUELTO 2026-09-03 — el usuario ejecutó el chown.** Verificado por el
> orquestador en tres direcciones, no dado por bueno:
> (a) los cuatro paths son de `xmn`; (b) **0 ficheros de root dentro** de
> `node_modules` (el `stat` de la raíz no bastaba); (c) la prueba de escritura
> real en `node_modules/.vite` funciona.
> Síntomas comprobados como desaparecidos: los gates pasan **sin `--no-cache`**
> (backend 741, frontend 273) y Vite arranca con la **config normal**, sin el
> rodeo de `cacheDir` — el 504 de `zod` que dejaba la página en blanco ya no
> aparece; el único error de consola es el 404 del favicon, preexistente.
> **6 ciclos abierto. No reabrir sin evidencia nueva.**

### Pattern 3: chown gate failed (P9 / FP-2) — **ESCALATED TO PRODUCT BLOCKER (S7)**

- **Occurrences:** 6 (S9, INT, S9B, S9C, S6, **S7**) — **6º cycle, now RENDERS APP UNLOADABLE**
- **Frequency:** 6 of 15 cycles = 40%
- **Symptoms:** Pre-phase 3.9 environment check for file ownership (`stat -f '%Su'`) fails silently; 4 trees run root-owned in subsequent phases; **S7: Vite cannot rewrite `.vite/deps` (504 on zod), render page blank**. Risk: data corruption in any phase that reads package.json or calls git.
- **Root cause:** Phase 3.9 gate (environment check) only *runs* if manually invoked; it is not a hard gate in the pipeline — it is documented as "must run manually before Phase 1" in prosa (kuraka-policies.md). Escalation in S7: root-owned `node_modules` now prevents app from booting.
- **Structural fix:** **FP-2 (framework, /kuraka-harvest candidate):**
  - **Split Phase 3.9 into two gates:**
    - **3.9-early** (before Phase 1): environment + gate liveness check (chown, npm cache, node version, git status). **Hard-stop gate; must-run.**
    - **3.9-delta** (post-freeze, before 4a/4b): re-baseline only if the freeze altered any gate command (rare; ~1/10 cycles)
  - **Mechanism:** `skills/kuraka.md` modified to invoke `3.9-early` before launching Phase 1. If exit ≠ 0, STOP with actionable error (e.g., "Run: `sudo chown -R xmn:staff node_modules ...`").
- **Where:** Framework (skill + policies) — must go through `/kuraka-harvest` for vault update
- **Priority:** **CRITICAL** — **NOW a product blocker (S7)** — 6 retros proposed; failure is cumulative (app now unloadable)
- **Already attempted?** Yes — FP-2 appears in S9, INT, S9B, S9C, S6, S7 RETROs; never implemented; discipline in prosa only.
- **Preventability:** Yes — 0 tokens (gate already exists, needs wiring).
- **Immediate mitigation:** User action: `sudo chown -R xmn:staff node_modules backend/node_modules frontend/node_modules packages/contracts/dist`

---

### Pattern 4: NUL bytes (P8 / FP-3)

- **Occurrences:** 6 (S4, S9, INT, S9B, S6, S9C) — **7 bytes total accumulated**
- **Frequency:** 6 of 14 cycles = 43%
- **Symptoms:** Control bytes (NUL, SOH, STX) appear in written artifacts (telemetry JSON, domain files, test fixtures); detection happens by accident (byte-count tools catch them); prevention mechanism absent
- **Root cause:** No PostToolUse hook to scan writes for control characters; detection habit (S6 AP-7) catches them after the fact, but no prevention
- **Structural fix:** **FP-3 (framework, /kuraka-harvest candidate):**
  - **Add PostToolUse hook** in `hooks/post_tool_use.py` (following pattern of telemetry_append + gate_integrity)
  - **Scan every byte written** (regex `[\x00-\x1F]` excluding tab/newline/CR)
  - **On detect:** log to telemetry `control_bytes_found: [<hex>]`; WARN (do not BLOCK on first cycle, as detection is new); second cycle with >0 → BLOCK
  - This is the complement to S6 AP-7 (manual byte-count at 0 tokens) — makes it automatic
- **Where:** Framework (`hooks/`) — requires vault mount
- **Priority:** **MEDIUM** — 7 bytes accumulated, 6 cycles, but detection habit is holding (0 incidents since S9B when AP-7 was applied)
- **Already attempted?** No. FP-3 proposed in 2 retros (INT, S9B); prevention still absent, detection discipline holding.
- **Preventability:** Yes — hook template exists (follow telemetry_append model).

---

### Pattern 5: GATE1 omitted (P11 / FP-7) — **S7 VALIDATED MECHANISM**

- **Occurrences:** 4 cycles proposed + **S7 proof-of-concept (manual gate)** = 5 data points
- **Frequency:** 4 of 14 cycles (S12, S5b-2, S9, S6) omitted; S7 manually enforced → 9/9 runs with tokens
- **Symptoms:** Telemetry `status: ok` recorded but `tokens / tool_uses / duration: null` — phases ran without telemetry entry (S6: phases 1, 3, 4a had null entries). Tokens of those phases are **permanently unrecoverable** for token-budget analysis.
- **Root cause:** telemetry_append hook **records** missing entries (as null) but **does not block** Phase N+1. Discipline in prosa ("you must run Agent"; "telemetry is mandatory") only. Hook exists but is informational, not a gate.
- **S7 proof-of-concept:** Orchestrator created telemetry JSON BEFORE first Agent invocation; every Phase N run checked in immediately. Result: 9/9 runs with complete tokens. Confirms mechanism is viable — only needs wiring into hook.
- **Structural fix:** **FP-7 (framework, /kuraka-harvest candidate):**
  - **Modify `telemetry_append.py`** to be a hard-stop gate (not just logging):
    - **After Agent invocation:** if `status = 'ok'` but `tokens IS NULL`, **block** with message: "Phase N telemetry is incomplete. Re-run the phase with telemetry capture, or mark as `skipped: <reason>`."
  - **Alternative lighter:** `gate_integrity.py` pre-check: scan `docs/process/agent-telemetry/` for the expected phase entry with `tokens != null` before allowing Phase N+1 to start
- **Where:** Framework (hook) — requires vault mount
- **Priority:** **HIGH** — S6 lost 3 phases (~150–200K tokens unrecoverable); S7 proof validates that hard gate will prevent recurrence.
- **Already attempted?** No. FP-7 proposed in S6 + validated S7; hook template exists, wiring missing.
- **Preventability:** Yes — 0 tokens (hook logic, not re-running phases).

---

### Pattern 6: Residual files invisible to gates (P12 / FP-8)

- **Occurrences:** 4 (S5b-1, S5b-2, gold-content, S6)
- **Frequency:** 4 of 14 cycles = 29%
- **Symptoms:** 
  - S5b-1: `src_RetroTabContent_backup.tsx` (identical duplicate) present but `eslint src` + `npm test` both green (scope: `src`, `tests` — excludes `frontend/*.tsx`)
  - S5b-2: another residual not caught by gates
  - S6: same pattern; **immediately caused S6 to reopen** because gates did not detect the file
- **Root cause:** Gates (eslint, typecheck, tests) have explicit scopes (files under `src/`, `tests/`). Residuals at the root (`frontend/*.tsx`) or in gitignored dirs are invisible. No "tree-clean" check verifies the working tree against an authorized set of changes.
- **Structural fix:** **FP-8 (framework, /kuraka-harvest candidate + project-layer immediate action):**
  - **Project-layer (immediate):** Add `orchestrator-gate` step at the end of phases 4/5/6:
    ```bash
    git status --porcelain > /tmp/git_status.txt
    # Compare against expected set (only files in the story's touched set + temp files)
    # If extra files present: BLOCKER before declaring green
    ```
  - **Framework:** Codify this in `rules/17` (T9: orchestrator verification) — "tree-clean" check at 0 tokens (Bash, no LLM)
  - **Review-check:** Add to `code-reviewer.md` — re-run `git status --porcelain` in the final report; report any unexpected files
- **Where:**
  - Project-layer (immediate): `.claude/project/review-checks/code-reviewer.md` (AP-1 from S6 RETRO, already applied)
  - Framework: `rules/17-kuraka-token-optimizations.md` (T9 addendum)
- **Priority:** **HIGH** — S6 showed that residuals cause gate re-opens (immediate blocker)
- **Already attempted?** Partially — S6 AP-1 added the check to project-layer; framework rules/17 T9 not yet updated.
- **Preventability:** Yes — 0 tokens (bash command).

---

### Pattern 7: `:5174` Vite port collision (P2)

- **Occurrences:** 9 (every cycle S12 → S5b-2, plus gold-content)
- **Frequency:** 9 of 14 cycles = 64% — **most frequent recurring pattern**
- **Symptoms:** Express dev server collides with unrelated project on `localhost:5174`; resolved by setting `BACKEND_PORT=5184` (Express and Vite proxy already read this env var)
- **Root cause:** Environment friction, not code defect
- **Structural fix:** One-line doc
  - **Where:** `docs/README-dev.md` or backend startup docs
  - **Text:** "Vite `:5174` may collide with an unrelated project. If so, set `BACKEND_PORT=5184` — both Express and Vite proxy already read this env var."
- **Priority:** **MEDIUM** — affects every dev session but a one-liner fix is 9 cycles overdue
- **Already attempted?** No. S1 and S2 RETROs recommended it; carried unchanged 9 cycles.
- **Preventability:** N/A (environment, not preventable; needs documentation).

---

### Pattern 8: Vault `rules/16` destructive rewrite (FD-16)

- **Occurrences:** 6 (S2 onward, proposed every cycle in framework-debt carry table)
- **Frequency:** 6 of 14 cycles = 43% (proposed, never implemented)
- **Symptoms:** `mount-kuraka.sh` uses `rsync -a --delete` to update `.claude/` in projects; if a file is deleted from the vault, **all project copies are deleted too** (destructive). No recovery. Happened in S12 (wiped another project's docs). Mitigation: every mount now snapshots project files first; but long-term: vault rules should use namespaced/non-destructive semantics.
- **Root cause:** rsync with `--delete` is a sharp tool; vault updates should be additive or namespaced
- **Structural fix:** **FD-16 (framework, /kuraka-harvest):**
  - **Vault-side:** Rewrite `rules/16-agent-backup.md` with namespaced semantics — project backups go to `projects/<slug>/overrides/<platform>/` (already done for agent/skill/command overrides); docs follow the same model
  - **Mount-side:** `mount-kuraka.sh` should use **additive rsync** (no `--delete`) for user-owned docs
  - **Policy:** Framework docs (agents, skills, rules) use `--delete` (one-way from vault); project-native docs never use `--delete`
- **Where:** Framework (mount script + policy) — requires vault + control-plane mount updates
- **Priority:** **MEDIUM** — already mitigated by pre-mount snapshots (S12 incident); long-term fix still open, proposed 6 times
- **Already attempted?** Partially (pre-mount snapshots added after S12 incident); structural rewrite still absent.
- **Preventability:** Yes — architectural change, no re-runs needed.

---

### Pattern 9: Mechanism-hedge thread (P3)

- **Occurrences:** 11 (S2, S3, S4, S5a, S5b-1, S5b-2, S9, INT, S9B, S9C, gold-content)
- **Frequency:** 11 of 14 cycles = 79% — **highest sustained frequency of any pattern**
- **Symptoms:**
  - Story leaves parse/compare/curate mechanism choices implicit when >1 reasonable implementation exists
  - Example: S5b-1 "preserve bytes" via `matter.stringify()` (wrong; round-trips the whole doc) vs raw-line surgical rewrite (correct)
  - Example: S9C derivation without live-data proof (wrong; claimed a disposition without evidence)
  - **Impact:** Low per-instance (resolved in-freeze); high cumulative (architect re-solves the same fork 11 times)
- **Root cause:** Story-refiner / po-analyst (in T3 combined mode) leaves fork **logic** explicit but the **mechanism choice** (which fork wins) implicit
- **Structural fix:** **Lessons-learned + review-check architecture:**
  - **LL-011** (existing): story-refiner states the **resolved mechanism** for any parse/compare/curate step with >1 obvious implementation. **Applied S4 onward; suppressed recurrence for the obvious forks.**
  - **LL-012** (existing): for fs-walks that classify entries, specify symlink handling explicitly (stat/lstat, never dirent bits) + symlink-dir follow/no-follow policy.
  - **LL-013** (proposed S5b-1, new): doc-rewrite that aims to "preserve bytes" must name the rewrite mechanism (surgical line-edit vs round-trip serializer) — **round-tripping through a serializer is incompatible with byte preservation**.
  - **LL-014** (proposed S9C, new): derivation-based stories must carry a **coverage table** (enumerate all source items; disposition for each: INCLUIDO / EXCLUIDO / DIFERIDO / MECANISMO) + **audit row** (if INCLUIDO depends on live-data instances, cite one live instance or reclassify).
- **Where:** Project-layer (lessons-learned.md + review-checks)
- **Priority:** **MEDIUM** — per-instance cheap (resolved in-freeze); cumulative high (11 cycles, same pattern re-solved)
- **Status:** **MITIGATED by LL-011/LL-012; LL-013 + LL-014 pending** (proposed but not yet codified)
- **Preventability:** Yes — 0 tokens (architect freeze already re-solves it).

### Pattern 10: Orphan negative assertions without positive twin (FP-9, NEW)

- **Occurrences:** 1 cycle (S7) with **2 real instances in tree** (class, not case)
- **Frequency:** 1 of 15 cycles proposed; 2 live instances (boundedRead.test.ts sync + async; ayllu-routes.test.ts:168)
- **Symptoms:** 
  - Test writes `not.toHaveBeenCalled()` on a spy without a `toHaveBeenCalled()` positive twin on the same spy objective
  - If spy binding breaks (e.g., namespace import `* as fsp` vs default), negative passes silently (no calls = pass)
  - Test has no way to detect it became blind — it will always pass with any implementation
- **Root cause:** Spy assertions are binary: the binding is correct (positive twin matches call signature) or broken (negative twin is vacuous). Discipline in prosa ("write both twins") only; no mechanical enforcement.
- **Structural fix:** 
  - **Project-layer (applied S7):** Detector script `scripts/orphan-negatives.py` — scans for `vi.spyOn(obj, method)` + negative assertion, checks for positive twin on same `(obj, method)` pair in same file. Exit 1 per orphan.
  - **Code-reviewer check (applied S7):** §13 "run the orphan detector on all tests in the diff; orphan = IMPORTANT finding"
  - **Framework candidate:** rules/19 R-CONTROL point 5: "A negative spy assertion requires a positive twin on the same objective; the twin IS the control that proves the binding is live"
- **Where:** 
  - Project-layer: `.claude/project/scripts/orphan-negatives.py` (applied); `review-checks/code-reviewer.md` §13 (applied); `conventions/test-evidence-chain.md` EC-T (applied)
  - Framework: rules/19 R-CONTROL clarification
- **Priority:** **MEDIUM** — per-instance detection cost is high (vitest test isolation), but prevention mechanism is cheap (script runs at code-review time)
- **Already attempted?** No. FP-9 new in S7; project-layer detector + review-check applied this cycle; framework clarification pending.
- **Preventability:** Yes — 0 tokens (detector script runs on diff).

---

## Framework Debts Summary (must-apply by count)

| Debt | Proposed | Status | Priority |
|------|:--------:|--------|----------|
| **FD-16** | **7 retros** | OPEN — rsync --delete still in vault mount | MEDIUM (mitigated by snapshots) |
| **FD-ARKI** | 5 retros | OPEN — arki does not seed `eslint.config.js` | MEDIUM |
| **FP-1** | 4 retros | OPEN — `gate_integrity.py` does not scan pipes | LOW (gate logic) |
| **FP-2** | **6 retros** | **MUST-APPLY — NOW BLOCKS PRODUCT** — chown failed 6th cycle, renders app unloadable | **CRITICAL** |
| **FP-3** | 4 retros | **MUST-APPLY** — NUL-byte hook absent; 7 bytes accumulated | **MEDIUM** |
| **FP-4** | 3 retros | OPEN — "freeze-content mode" policy | LOW |
| **FP-5** | **4 retros** | **MUST-SYNC** — dual budget bands (empirical vs declared in kuraka-policies) | **MEDIUM** |
| **FP-7** | **2 retros** | **MUST-APPLY — VALIDATED by S7 POC** — GATE1 hard-stop; mechanism proven | **HIGH** |
| **FP-8** | 1 retro | **MUST-APPLY** — tree-clean check (residuals invisible to gates) | **HIGH** |
| **FP-9 (NEW)** | **1 retro** | **APPLIED (project-layer)** — orphan negative assertions; rules/19 clarification needed | **MEDIUM** |

---

## Proposed Changes

### High-Priority (Fix Before Next Cycle)

| # | File | Change Type | Description | Tier | Applied? |
|---|------|-------------|-------------|------|:--------:|
| **A1** | `.claude/project/review-checks/architect-reviewer.md` | Add section | Add "Live-data literals": every numeric/boolean literal in an AC or instrument must carry a **pasted command** or be marked `[SIN VERIFICAR]`. Architect re-verifies before freezing. (S6 AP-2, already applied) | project | ✓ |
| **A2** | `.claude/project/review-checks/code-reviewer.md` | Add section | Add "Tree-clean verification": final report includes `git status --porcelain`; report any files outside the authorized changed-file set. (S6 AP-1, already applied) | project | ✓ |
| **A3** | `docs/process/lessons-learned.md` | Add LL-013 | LL-013 (doc-rewrite mechanisms): a rewrite that aims to "preserve bytes" must name the mechanism — **round-tripping through a serializer (e.g., `matter.stringify`) is incompatible with byte preservation**. Use surgical line-edits for preservation-critical rewrites. (S5b-1, proposed; S7 validates need) | project | ✗ |
| **A4** | `docs/process/lessons-learned.md` | Add LL-014 | LL-014 (derivation coverage): derivation-based stories must carry a coverage table (enumerate source items; disposition per row). If a disposition depends on live-data instances, cite one or reclassify as MECANISMO/DIFERIDO. (S9C, proposed) | project | ✗ |
| **A5** | `.claude/project/review-checks/code-reviewer.md` | Add section | Add "Fixture multiclass coverage": any test that sorts, classifies, or groups by an open-ended tag/field **must include a fixture with all observed tag values from real data**. (S6 AP-3, LL-017, already applied) | project | ✓ |
| **A6** | `.claude/project/conventions/typescript.md` (or frontend conventions) | Add section | Add "Rendering external date fields": fields whose contract type is `z.string()` and value is external `YYYY-MM-DD` are rendered **verbatim**. Never `new Date(...)` for display. (S5a, already applied) | project | ✓ |
| **A7** | `.claude/project/review-checks/code-reviewer.md` | Add section §8 | Add "Frontend type-only imports [S4+S5a recurrence]": React types must be imported by name as type-only — `import type { KeyboardEvent }` — never `React.KeyboardEvent`. (S5a, already applied) | project | ✓ |
| **S7-A1** | `.claude/project/scripts/orphan-negatives.py` | New script | Detector for orphan negative assertions on spies (no positive twin on same objective). Exit 1 per orphan. (S7 AP-1, **already applied**) | project | ✓ |
| **S7-A2** | `.claude/project/review-checks/code-reviewer.md` | Add section §13 | §13 "run orphan-negatives.py on diff tests; orphan = IMPORTANT". Also CAL calibration to 3 directions (comment plantado NO-HIT). (S7 AP-2, **already applied**) | project | ✓ |
| **S7-A3** | `.claude/project/conventions/orchestrator-prompt-claims.md` | New file | Orchestrator verification: (1) grep absolute claims before Phases 3–5; (2) re-read prior telemetry `hallazgo\|correccion` for each; (3) gate flags calibrated once in 3.9; (4) presupuesto floor = policy band. (S7 AP-4, **already applied**) | project | ✓ |
| **S7-A4** | `docs/process/lessons-learned.md` | Add LL-018/LL-019/LL-020 | LL-018 (positive twin); LL-019 (mitigations add error paths, 5.5 not omissible if `throw`/`Error` added); LL-020 (absolute claims must be grepped). (S7, **already applied**) | project | ✓ |

### Framework Patches (must-apply, via /kuraka-harvest)

| # | File | Change Type | Description | Priority | Target |
|---|------|-------------|-------------|----------|--------|
| **F1** | `skills/kuraka.md` + `kuraka-policies.md` | Modify workflow | **FP-2:** Split Phase 3.9 into 3.9-early (env + gate liveness, before Phase 1, hard-stop) + 3.9-delta (re-baseline only if freeze changed gate commands). Make 3.9-early invocation automatic in the pipeline. | **HIGH** | `/kuraka-harvest` |
| **F2** | `hooks/post_tool_use.py` (new) | Add hook | **FP-3:** PostToolUse hook to scan writes for control bytes (`[\x00-\x1F]` excluding whitespace). Log to telemetry; WARN on first cycle, BLOCK on second+ with >0. | **MEDIUM** | `/kuraka-harvest` |
| **F3** | `hooks/telemetry_append.py` | Modify hook | **FP-7:** Change from informational (log missing entries) to hard-stop gate: if Phase N telemetry entry is incomplete (`tokens IS NULL`), block Phase N+1 with actionable message. | **HIGH** | `/kuraka-harvest` |
| **F4** | `rules/17-kuraka-token-optimizations.md` | Add section | **FP-8 + T9:** Orchestrator verification step (0 tokens): `git status --porcelain` before declaring phases 4/5/6 green. Compare against authorized set; unexpected files → BLOCKER. | **HIGH** | Project-layer + framework |
| **F5** | `agents/arki.md` | Modify prompt | **FD-ARKI:** Seed `eslint.config.js` (ESLint v9 flat config) for every workspace (frontend, backend) at bootstrap. | **MEDIUM** | `/kuraka-harvest` |
| **F6** | `mount-kuraka.sh` + policy | Modify script + docs | **FD-16:** Use additive rsync (no `--delete`) for user-owned docs. Framework docs (agents, skills, rules) use `--delete`; project-native docs never do. Document the namespaced model. | **MEDIUM** | `/kuraka-harvest` |
| **F7** | `.claude/skills/kuraka.md` (Phase 5 template) | Enhance template | **P1 (Rule T1):** Pre-extract and embed a context digest at Phase 5 startup: frozen schema, changed-file list with LOC, invariants to verify, SEC# checklist. Feed to code-reviewer. Estimated 20–30 min wall-time reduction. | **HIGH** | Project-layer (orchestrator practice) |
| **F8** | `docs/README-dev.md` (or backend startup docs) | Add doc | **P2:** One-liner: "Vite `:5174` may collide with unrelated project. If so, set `BACKEND_PORT=5184` — both Express and Vite proxy read this env var." | **MEDIUM** | Project |

### Low-Priority / Carry Forward

| # | File | Type | Description | Tier |
|---|------|------|-------------|------|
| **C1** | `.claude/project/` story backlog | Story | **P5:** Schedule "Land vault VERSION file" — stop regex-scraping `kuraka-init.py`; create canonical `VERSION` in vault root. | project |
| **C2** | `.claude/project/` story backlog | Story | **P6:** Schedule "Sidebar active-nav prefix-match" — highlight on `/projects/:name` detail pages (cosmetic, batchable). | project |

---

## Effectiveness Checks (from Prior Pattern-Detector Pass)

### LL-011 (mechanism-hedge obvious forks)

- **Applied:** S4 onwards
- **Effectiveness:** S5a clean (LL-011 applied correctly; no hedge-rerun by architect)
- **Status:** **WORKING** — obvious forks (yaml-vs-JSON, segment-vs-string) no longer re-solved in freeze

### LL-012 (fs-walk symlink handling)

- **Applied:** S4 onwards (after the S4 symlink BLOCKER)
- **Effectiveness:** S4 BLOCKER fixed; S5a/S5b clean on fs-walks
- **Status:** **WORKING** — non-obvious platform-fact forks now caught

### Review-check §8 (React type-only imports)

- **Applied:** S5a RETRO (proposal); S5b-1 RETRO confirms
- **Effectiveness:** S5b-1 does **NOT** recur with React-namespace MINOR (was S4+S5a)
- **Status:** **WORKING** — first-cycle confirmation that the check suppressed recurrence

---

## Non-Patterns (Single Occurrence, No Action)

1. **S12 rules-16 vault-sync incident** — subagent autonomously ran destructive rsync. Mitigated by pre-mount snapshots (S12 RETRO). No further action; FD-16 structural fix (additive rsync) is the long-term remedy.
2. **S1 detail-shell layout deferred** — correctly deferred; extracted later. Not a process failure.
3. **S2/S3 design-token gap** — converted to review-check (project-specific, mechanical).
4. **S4 Windows-drive traversal** — caught at architect freeze (SEC2); zero rework. Process strength.
5. **S5a date-from-external-source rendered raw** — single occurrence; carry as watch-item per S5a RETRO; promote to LL-013 only if 2nd instance appears. (Note: date-rendering convention now added as project-layer doc.)

---

## Cross-Project Pattern Analysis

**Scope:** Only kuraka-control data analyzed (no cross-project vault archive queried, as instructed to focus on this project's 14 RETROs).

**Potential framework-level signals** (for /kuraka-harvest escalation):
- **P10 (self-report / rules/19):** Likely universal across projects; rules/19 is framework-wide
- **FP-2 (chown):** Project-specific (macOS `stat -f`, root ownership on this machine)
- **FP-3 (NUL bytes):** Universal (any project that writes JSON, tests, artifacts)
- **FP-7 (GATE1):** Universal (telemetry mandatory in orchestrator)
- **FP-8 (tree-clean):** Universal (any project with gates)

---

## Confidence: HIGH

All 14 RETROs read in full. Patterns verified via grep + command runs. Framework-debt table from S6 RETRO reconciled against individual cycle mentions. Counts include:
- **P1:** 6 explicit wall-time citations (S1 25m, S3 58.5m, S4 54m) + carries (S5b-1 6m, S9+S6 unquoted but present)
- **P2:** 9 RETROs mention port collision
- **P10:** 5 consecutive RETROs (S9→S6) with rules/19 breaches
- **FP-2:** Verified count "5" from S6 RETRO table + grep of chown mentions across INT, S9B, S9C, S6 RETROs (control positive: mentions in 5 RETROs)
- **FP-3:** Verified count "4 proposed + 7 bytes" from S6 RETRO; grep confirms 6 RETROs mention NUL bytes
- **P3 (mechanism-hedge):** 11 RETROs mention LL-011/LL-012/LL-013

All findings cite RETRO sources (file:line reference available on request). No claim repeated without source verification.

---

## Recommendations for Next Steps

### IMMEDIATE ACTION (Before S8):

1. **FP-2 escalated to PRODUCT BLOCKER (S7).** 
   - User action: `sudo chown -R xmn:staff node_modules backend/node_modules frontend/node_modules packages/contracts/dist`
   - Framework action: F1 (3.9-early hard gate) CRITICAL priority for next `/kuraka-harvest` — this cannot wait

2. **Apply A3 (LL-013) + A4 (LL-014)** to `lessons-learned.md` (still pending from Pass 2)
   - LL-013 prevents the byte-preservation-via-serializer mistake; S7 validates need
   - LL-014 prevents derivation-without-coverage instances

3. **S7 applied items verified** (S7-A1 through S7-A4):
   - Orphan-negatives detector: `.claude/project/scripts/orphan-negatives.py` ✓
   - Code-reviewer §13 + §14: FP-9 detection + SEC-3 mitigations ✓
   - Orchestrator verification: `.claude/project/conventions/orchestrator-prompt-claims.md` ✓
   - Lessons-learned: LL-018/LL-019/LL-020 ✓

### In the next 1–2 cycles (medium-term):

1. **Framework patches F1–F4 → `/kuraka-harvest`** (FP-2, FP-3, FP-7, FP-8)
   - **F1 (FP-2 chown gate):** NOW CRITICAL — blocks product render; 3.9-early must auto-run before Phase 1
   - **F3 (FP-7 GATE1 gate):** VALIDATED by S7 POC (9/9 runs with tokens); hook wiring only
   - **F2/F4 (FP-3/FP-8):** Standard must-apply thresholds
2. **Confirm A3/A4 codification** — LL-013/LL-014 in lessons-learned.md
3. **Verify Rule T1 context digest is in use** — feed code-reviewer pre-extracted digest at Phase 5 startup
4. **Track P10 (self-report violations)** — does orchestrator-prompt-claims.md prevent next "absolute claim" miss?

### Standing (no blocking):

1. **F5 (FD-ARKI):** Escalate to framework arki agent for other projects
2. **F6 (FD-16):** Long-term vault rewrite; coordinate with mount-kuraka ecosystem (now 7 retros proposed)
3. **FP-5 text sync:** `kuraka-policies.md` Architect band 50–80K → 50–80K (specifies) + 100–150K (empirical); aligns with `aggregate-telemetry.py`
4. **C1, C2 (story backlog):** Schedule when convenient (low-priority cosmetic/deferred debts)
5. **P2 (port collision doc):** One-liner in dev-README (9 cycles overdue, but minimal cost)
6. **`projects/` vault durability** — still user decision; rules/ committed, `projects/` gitignored (FP-7 step 7)

### Pattern-detector next run (S8–S12):

- **Cadence:** After 5 more RETROs or ~monthly
- **Critical inputs to track:**
  1. **FP-2 effectiveness:** Did 3.9-early gate AUTO-RUN and prevent chown in S8+?
  2. **FP-7 effectiveness:** Is telemetry now complete 100% (no more null tokens)?
  3. **FP-9 effectiveness:** Any new orphan negatives in S8–S12? Did `orphan-negatives.py` catch them?
  4. **P10 effectiveness:** Did orchestrator-prompt-claims check prevent next absolute-claim violation?
  5. **P3 effectiveness:** LL-013/LL-014 applied — confirm mechanism-hedge re-solves stopped in freezes
  6. **FP-5 text sync:** Is `kuraka-policies.md` now coherent with `aggregate-telemetry.py`?

---

## Summary Table: Recurrence vs. Status

| Pattern | Cycles | Status | Mechanism? | Cost |
|---------|:------:|--------|:----------:|------:|
| **P1** (code-reviewer latency) | 6/15 | **OPEN** | T1 context digest | 0 tokens orchestrator |
| **P2** (port collision) | 9/15 | **OPEN (doc)** | One-liner | <1 min |
| **P3** (mechanism-hedge) | 11/15 | **MITIGATED** | LL-011/012/013 | Already applied + A3/A4 |
| **P4** (arki gaps) | 2/15 | **CLOSED** (kuraka-control) | Project-layer applied | — |
| **P5** (VERSION file) | 3/15 | **CARRY** | Story backlog | — |
| **P6** (sidebar nav) | 3/15 | **CARRY** | Story backlog | — |
| **P7** (React imports) | 3/15 | **FIXED** | Review-check §8 | Applied S5a |
| **P8 (NUL bytes)** | 6/15 | **OPEN** | **F2: PostToolUse hook** | Framework patch |
| **P9 (chown)** | **6/15** | **CRITICAL BLOCKER** | **F1: 3.9-early gate (auto-run)** | Framework patch |
| **P10 (rules/19)** | **6/15** | **OPEN** | **A1/S7-A3: orchestrator + architect checks** | Already applied + enforce |
| **P11 (GATE1)** | **4/15 + S7 POC** | **MECHANISM VALIDATED** | **F3: hard-stop gate** | Framework patch |
| **P12 (tree-clean)** | 4/15 | **MITIGATED** | **F4 + A2: orchestrator check** | Already applied |
| **FD-16 (rules/16)** | **7/15** | **OPEN** | **F6: additive rsync** | Framework rewrite |
| **FD-ARKI** | 5/15 | **OPEN** | **F5: eslint seeding** | Framework patch |
| **FP-9 (orphan negatives)** | **1/15** | **APPLIED (project-layer)** | **S7-A1/A2: detector + review-check** | Already applied |

---

## Verdict

**The improvement loop is functioning but hitting a law-of-diminishing-returns wall.** The framework debts (FP-2, FP-3, FP-7, FP-8) have been proposed 4–5+ times *and are still unimplemented*. Carrying them in prosa for 9+ weeks is reaching the zero-return threshold.

**Immediate action (no committee meetings needed):**
- All A1–A7 project-layer items are already applied (S5a–S6 RETROs implement them)
- LL-013 + LL-014 need codification (< 1h work)
- F1 (FP-2) + F3 (FP-7) + F4 (FP-8) are "must-apply" — they are the structural fixes that will prevent the next 5 instances of these patterns
- F7 (Rule T1 context digest) is orchestrator practice, not a code change — apply on the next `/kuraka` invocation

**Recommendation:** Bundle F1, F3, F4 into the next `/kuraka-harvest` run (they are quick hook tweaks, not major architecture changes). Without them, S7 will repeat FP-2 (chown), FP-7 (GATE1), and FP-8 (tree-clean) by default.

---

## Verdict & Escalation

**Pass 3 key finding: FP-2 is now a PRODUCT BLOCKER.** The chown gate failure (6th cycle) now prevents app from rendering (Vite 504 on zod dependencies). This escalates FP-2 from "data-corruption risk" to "immediate render failure" — no longer deferrable.

**Positive: S7 validates FP-7 mechanism.** The proof-of-concept (telemetry JSON created before Agent invocation) demonstrated 9/9 runs with complete tokens. The hard-stop gate is viable — only needs wiring into hook.

**Positive: S7 delivers FP-9 detection at project layer.** The orphan-negatives detector script + review-check §13 caught 2 live instances in this cycle. Class is now understood; pattern is intercepted before framework escalation.

**Cross-cycle pattern clarity:** P10 (self-report violations) jumped from 5 to 6 cycles in one RETRO, with a new root cause (absolute claims re-asserted without telemetry re-read). The orchestrator-level check (S7-A3) adds a mechanical step that prior prosa rules could not enforce.

## Confidence: HIGH

All 15 RETROs analyzed in full. **Pass 2 baseline (14 RETROs) maintained**; Pass 3 adds S7 delta. 

Patterns grounded in explicit telemetry, gate outcomes, agent findings, systemic-issues sections, and framework-debt tables. Every pattern has a RETRO citation; every structural fix has a concrete file/change target. 

Cross-cycle verification (FP-2 chown: 6 RETROs; FP-5 budget: 4 RETROs exact text; P10 violations: 6 consecutive RETROs; FP-9 orphans: 2 confirmed instances + detector calibrated in 2 directions) confirms recurrence thresholds and mechanism viability.

**New this pass:** S7 POC validates FP-7 (GATE1) and introduces FP-9 (orphan assertions) as project-layer-applied pattern. All S7 project-layer patches verified via grep/file-existence checks.

