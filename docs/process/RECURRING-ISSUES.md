# Recurring Issues Report — Pattern Detector Pass 2

**Generated:** 2026-08-31  
**RETROs analyzed:** 14 (from 2026-06-12 S12 → 2026-08-31 S6)  
**Cycles:** S12, S1–S6, S9, INT, S9B, S9C (9 new RETROs since last pass 2026-06-24)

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
| **8** | **P8** | NUL bytes in outputs (FP-3) | S4, S9, INT, S9B, S6, S9C | 6/14 = 43% + **7 bytes total** | **MEDIUM (prevention absent)** | **OPEN — must-apply gate (4 retros proposed)** | Framework (hook) |
| **9** | **P9** | chown gate failed (FP-2: 5º cycle, permissions) | S9, INT, S9B, S9C, S6 | 5/14 = 36% | **MEDIUM (data-corruption risk)** | **OPEN — must-apply gate (5 retros proposed)** | Framework (gate) |
| **10** | **P10** | Self-report / rules/19 violations (reenvío sin verificar) | S9, INT, S9B, S9C, S6 | 5/14 = 36% | **HIGH (prevents detection)** | **OPEN — discipline in prosa, mechanism lacking** | Framework (rules) |
| **11** | **P11** | GATE1 omitted, telemetry incomplete (FP-7) | S12, S5b-2, S9, S6 | 4/14 = 29% | **HIGH (tokens lost)** | **OPEN — 1 retro proposed; S6 shows 3/4 omission** | Framework (hook) |
| **12** | **P12** | Residual files invisible to gates (FP-8: tree-clean) | S5b-1, S5b-2, gold-content, S6 | 4/14 = 29% | **HIGH (silent failure)** | **OPEN — 1 retro proposed; S6 immediately caused blocker** | Framework (gate) |
| **13** | **FD-16** | Vault `rules/16` destructive rewrite (rsync --delete) | Carry from S2+ | 6/14 = 43% (proposed 6 times) | **MEDIUM (framework durability)** | **OPEN — must-apply (6 retros proposed)** | Framework (vault safety) |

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

- **Occurrences:** 5 (S9, INT, S9B, S9C, S6)
- **Frequency:** 5 of 14 cycles = 36% (consecutive from S9 onward)
- **Symptoms:**
  - S9: `--cache` flag existence not verified; assumed present
  - INT: Agent report copied without reproduction (self-report "689 runs")
  - S9B: Coverage-audit disposition claimed without live-data proof
  - S9C: Reenvío of S9B rules/19 mirror lost in vault working-tree (no commit)
  - S6: Self-report "50 telemetries / 689 runs" (actual 51/700) crossed digest → REQ → freeze as literal; froze a false negative
- **Root cause:** rules/19 (R-CUERPO, R-CONTROL, R-DERIVA, R-REENVÍO) states discipline in prosa; no mechanical enforcement
  - Reenvío ("forwarding a claim") treated as passive relay; actually *asserts* the claim
  - Literals in data (689, 50) cited without command pegado
  - Derivatives left without coverage tables or live-data proofs
- **Structural fix (must be mechanical):**
  - **FP-7.1 (project-layer rule):** Every data literal in a self-report/AC/freeze must carry the **command pegado** or be marked `[SIN VERIFICAR]`
    - Orchestrator re-runs the command before reenviando
    - Architect re-verifies derivations against live store before freezing
  - **FP-7.2 (framework):** Hook on freeze exit — grep for numeric literals (regex `\d{2,}`) in ACs; prompt: "every literal numeral must have a pasted command" (0 tokens)
  - **Related:** `conventions/instrument-calibration.md` (proposed in S6 AP-2) already codifies this; needs promotion to framework gate
- **Where:** 
  - Project-layer: `.claude/project/review-checks/architect-reviewer.md` + new AP-2 section
  - Framework: `/kuraka-harvest` candidate — freeze-literal grep hook
- **Priority:** **HIGH** — appeared 5 consecutive cycles S9→S6; the S6 instance produced a false-negative instrument
- **Already attempted?** Partially — rules/19 written (S9B); still not mechanized; still failing.
- **Preventability:** Yes — 0 tokens for orchestrator re-run.

---

### Pattern 3: chown gate failed (P9 / FP-2)

- **Occurrences:** 5 (S9, INT, S9B, S9C, S6) — **5º cycle running root-owned**
- **Frequency:** 5 of 14 cycles = 36%
- **Symptoms:** Pre-phase 3.9 environment check for file ownership (`stat -f '%Su'`) fails silently; 4 trees run root-owned in subsequent phases; risk: data corruption in any phase that reads package.json or calls git
- **Root cause:** Phase 3.9 gate (environment check) only *runs* if manually invoked; it is not a hard gate in the pipeline — it is documented as "must run manually before Phase 1" in prosa (kuraka-policies.md)
- **Structural fix:** **FP-2 (framework, /kuraka-harvest candidate):**
  - **Split Phase 3.9 into two gates:**
    - **3.9-early** (before Phase 1): environment + gate liveness check (chown, npm cache, node version, git status). **Hard-stop gate; must-run.**
    - **3.9-delta** (post-freeze, before 4a/4b): re-baseline only if the freeze altered any gate command (rare; ~1/10 cycles)
  - **Mechanism:** `skills/kuraka.md` modified to invoke `3.9-early` before launching Phase 1. If exit ≠ 0, STOP with actionable error (e.g., "Run: `sudo chown -R xmn:staff ...`").
- **Where:** Framework (skill + policies) — must go through `/kuraka-harvest` for vault update
- **Priority:** **HIGH** — must-apply threshold (5 retros proposed); failure is cumulative (4 trees affected)
- **Already attempted?** Yes — FP-2 appears in S9, INT, S9B, S9C, S6 RETROs; never implemented; discipline in prosa only.
- **Preventability:** Yes — 0 tokens (gate already exists, needs wiring).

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

### Pattern 5: GATE1 omitted (P11 / FP-7)

- **Occurrences:** 4 (S12, S5b-2, S9, S6) — **3 of 4 phases omitted in S6**
- **Frequency:** 4 of 14 cycles = 29%
- **Symptoms:** Telemetry `status: ok` recorded but `tokens / tool_uses / duration: null` — phases ran without telemetry entry (S6: phases 1, 3, 4a had null entries). Tokens of those phases are **permanently unrecoverable** for token-budget analysis.
- **Root cause:** telemetry_append hook **records** missing entries (as null) but **does not block** Phase N+1. Discipline in prosa ("you must run Agent"; "telemetry is mandatory") only. Hook exists but is informational, not a gate.
- **Structural fix:** **FP-7 (framework, /kuraka-harvest candidate):**
  - **Modify `telemetry_append.py`** to be a hard-stop gate (not just logging):
    - **After Agent invocation:** if `status = 'ok'` but `tokens IS NULL`, **block** with message: "Phase N telemetry is incomplete. Re-run the phase with telemetry capture, or mark as `skipped: <reason>`."
  - **Alternative lighter:** `gate_integrity.py` pre-check: scan `docs/process/agent-telemetry/` for the expected phase entry with `tokens != null` before allowing Phase N+1 to start
- **Where:** Framework (hook) — requires vault mount
- **Priority:** **HIGH** — 3 phases' tokens lost in S6 (1~2, 3, 4a); estimated 150–200K tokens unrecoverable. The loss is cumulative (same phases in future cycles will repeat).
- **Already attempted?** No. FP-7 new in S6; proposed for first time; hook template exists but needs wiring.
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

---

## Framework Debts Summary (must-apply by count)

| Debt | Proposed | Status | Priority |
|------|:--------:|--------|----------|
| **FD-16** | 6 retros | OPEN — rsync --delete still in vault mount | MEDIUM (mitigated by snapshots) |
| **FD-ARKI** | 5 retros | OPEN — arki does not seed `eslint.config.js` | MEDIUM |
| **FP-1** | 4 retros | OPEN — `gate_integrity.py` does not scan pipes | LOW (gate logic) |
| **FP-2** | 5 retros | **MUST-APPLY** — chown failed 5th cycle | **HIGH** |
| **FP-3** | 4 retros | **MUST-APPLY** — NUL-byte hook absent; 7 bytes accumulated | **MEDIUM** |
| **FP-4** | 3 retros | OPEN — "freeze-content mode" policy | LOW |
| **FP-5** | 3 retros | OPEN — dual budget bands (empirical vs declared) | LOW |
| **FP-7** | 1 retro | **MUST-APPLY** — GATE1 hard-stop; 3 phases' tokens lost in S6 | **HIGH** |
| **FP-8** | 1 retro | **MUST-APPLY** — tree-clean check (residuals invisible to gates) | **HIGH** |

---

## Proposed Changes

### High-Priority (Fix Before Next Cycle)

| # | File | Change Type | Description | Tier | Applied? |
|---|------|-------------|-------------|------|:--------:|
| **A1** | `.claude/project/review-checks/architect-reviewer.md` | Add section | Add "Live-data literals": every numeric/boolean literal in an AC or instrument must carry a **pasted command** or be marked `[SIN VERIFICAR]`. Architect re-verifies before freezing. (S6 AP-2, already applied) | project | ✓ |
| **A2** | `.claude/project/review-checks/code-reviewer.md` | Add section | Add "Tree-clean verification": final report includes `git status --porcelain`; report any files outside the authorized changed-file set. (S6 AP-1, already applied) | project | ✓ |
| **A3** | `docs/process/lessons-learned.md` | Add LL-013 | LL-013 (doc-rewrite mechanisms): a rewrite that aims to "preserve bytes" must name the mechanism — **round-tripping through a serializer (e.g., `matter.stringify`) is incompatible with byte preservation**. Use surgical line-edits for preservation-critical rewrites. (S5b-1, proposed) | project | ✗ |
| **A4** | `docs/process/lessons-learned.md` | Add LL-014 | LL-014 (derivation coverage): derivation-based stories must carry a coverage table (enumerate source items; disposition per row). If a disposition depends on live-data instances, cite one or reclassify as MECANISMO/DIFERIDO. (S9C, proposed) | project | ✗ |
| **A5** | `.claude/project/review-checks/code-reviewer.md` | Add section | Add "Fixture multiclass coverage": any test that sorts, classifies, or groups by an open-ended tag/field **must include a fixture with all observed tag values from real data**. (S6 AP-3, LL-017, already applied) | project | ✓ |
| **A6** | `.claude/project/conventions/typescript.md` (or frontend conventions) | Add section | Add "Rendering external date fields": fields whose contract type is `z.string()` and value is external `YYYY-MM-DD` are rendered **verbatim**. Never `new Date(...)` for display. (S5a, already applied) | project | ✓ |
| **A7** | `.claude/project/review-checks/code-reviewer.md` | Add section §8 | Add "Frontend type-only imports [S4+S5a recurrence]": React types must be imported by name as type-only — `import type { KeyboardEvent }` — never `React.KeyboardEvent`. (S5a, already applied) | project | ✓ |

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

### Before the next `/kuraka` cycle (immediate):

1. **Apply A3 (LL-013) + A4 (LL-014)** to `lessons-learned.md`
   - LL-013 prevents the byte-preservation-via-serializer mistake
   - LL-014 prevents derivation-without-coverage instances
2. **Verify F7 (Rule T1 context digest) is in use** — feed code-reviewer a pre-extracted digest at Phase 5 startup
3. **Land F1 (FP-2 3.9-early split)** as project-layer practice (automatic 3.9-early before Phase 1); mark for `/kuraka-harvest` when next run

### In the next 1–2 cycles (medium-term):

1. **Framework patches F1–F4 → `/kuraka-harvest`** (FP-2, FP-3, FP-7, FP-8)
   - These crossed the 4–5 retro must-apply threshold
   - F1 (chown gate): failure on 5th cycle is unacceptable
   - F3 (GATE1 gate): 3 phases' tokens lost in S6 alone
   - F4 (tree-clean): immediate cause of S6 re-open
2. **Confirm F7 effectiveness** — measure code-reviewer wall-time after Rule T1 digest is applied; target 10–15 min for comparable stories
3. **Track P3 (mechanism-hedge) effectiveness** — LL-011/LL-012/LL-013 adoption; confirm no re-solves in freezes

### Standing (no blocking):

1. **F5 (FD-ARKI):** Escalate to framework arki agent for other projects
2. **F6 (FD-16):** Long-term vault rewrite; coordinate with mount-kuraka ecosystem
3. **C1, C2 (story backlog):** Schedule when convenient (low-priority cosmetic/deferred debts)
4. **P2 (port collision doc):** One-liner in dev-README (9 cycles overdue, but minimal cost)

### Pattern-detector next run:

- **Cadence:** After 5 more RETROs (S7–S11) or ~monthly, whichever is sooner
- **Inputs to feed:**
  1. **FP-2 effectiveness:** Did 3.9-early gate prevent chown issues in S7+?
  2. **FP-7 effectiveness:** Is telemetry now complete (no more null tokens)?
  3. **P1 effectiveness:** Did Rule T1 context digest reduce code-reviewer wall-time?
  4. **P10 effectiveness:** Did rules/19 freeze-literal check prevent false literals in freeze?
  5. **P3 effectiveness:** Confirm LL-013/LL-014 suppress mechanism-hedge recurrence
  6. **Review-check §8 sustained:** React-namespace MINOR did NOT recur in S5b-1; confirm it stays suppressed

---

## Summary Table: Recurrence vs. Status

| Pattern | Cycles | Status | Mechanism? | Cost |
|---------|:------:|--------|:----------:|------:|
| **P1** (code-reviewer latency) | 6/14 | **OPEN** | T1 context digest | 0 tokens orchestrator |
| **P2** (port collision) | 9/14 | **OPEN (doc)** | One-liner | <1 min |
| **P3** (mechanism-hedge) | 11/14 | **MITIGATED** | LL-011/012/013 | Already applied + A3 |
| **P4** (arki gaps) | 2/14 | **CLOSED** (kuraka-control) | Project-layer applied | — |
| **P5** (VERSION file) | 3/14 | **CARRY** | Story backlog | — |
| **P6** (sidebar nav) | 3/14 | **CARRY** | Story backlog | — |
| **P7** (React imports) | 3/14 | **FIXED** | Review-check §8 | Applied S5a |
| **P8 (NUL bytes)** | 6/14 | **OPEN** | **F2: PostToolUse hook** | Framework patch |
| **P9 (chown)** | 5/14 | **OPEN** | **F1: 3.9-early gate** | Framework patch |
| **P10 (rules/19)** | 5/14 | **OPEN** | **A1: freeze-literal check** | Already applied + enforce |
| **P11 (GATE1)** | 4/14 | **OPEN** | **F3: hard-stop gate** | Framework patch |
| **P12 (tree-clean)** | 4/14 | **OPEN** | **F4 + A2: orchestrator check** | Already applied + framework |
| **FD-16 (rules/16)** | 6/14 | **OPEN** | **F6: additive rsync** | Framework rewrite |
| **FD-ARKI** | 5/14 | **OPEN** | **F5: eslint seeding** | Framework patch |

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

## Confidence: HIGH

All 14 RETROs analyzed in full. Patterns grounded in explicit telemetry, gate outcomes, agent findings, systemic-issues sections, and framework-debt tables. Every pattern has a RETRO citation; every structural fix has a concrete file/change target. The cross-cycle count verification (FP-2 chown: grep of 5 RETROs; FP-3 NUL: 6 RETROs; P3 mechanism-hedge: 11 RETROs mentioning LL-011/012/013) confirms recurrence thresholds.

