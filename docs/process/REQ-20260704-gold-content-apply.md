# REQ-20260704-gold-content-apply: framework gold-content apply (write the patch onto `agents/<name>.md`)

> Third cut of the S5 write surface (S5c — after S5b-1 firewall/route-defer-reject and
> S5b-2 apply/confirm-token/conflict, both SHIPPED). This is the story the S5b-2 RETRO
> §7 designates as next ("the gold-content-apply story").
>
> **USER-VALIDATED OUTCOME (do not re-litigate):** the control-plane can physically
> apply a framework-routed finding's patch onto the real vault `agents/<name>.md` file
> (byte-preserving), only after confirm-token verified at TWO layers (service +
> firewall), and no apply can ever mount or touch the real vault during tests/smoke.
>
> This REQ deepens that outline: it resolves WHERE the gold patch content comes from
> (the record format has no patch field — §4), specifies the firewall-side ACTIVE
> refusal (the reserved S5b-2 BLOCKER — §5), the service dispatch ordering (§6), and
> the story cut (§13). It does NOT design the implementation (Phase 3's job).

## Workflow Status
- [x] Phase 1: PO Analysis — IN PROGRESS
- [ ] Phase 2: Story Refinement
- [ ] Phase 2.5: Test Planning — FOLDED into Phase 2 (refiner co-emits AC + test matrix; same posture as S5b-1/S5b-2)
- [ ] Phase 3: Architect Review (schema freeze — MUST empirically verify the byte round-trip for the gold write, re-run the only-writer grep, treat every nullable contract field at the write seam as adversarial input — RETRO §7 / §4#4)
- [ ] Phase 4: Implementation (green = **`make check`** = lint + typecheck + test, LL-014; orchestrator live-verifies the gold write against a DISPOSABLE temp vault after Phase 4 — RETRO §4#3)
- [ ] Phase 5: Code Review
- [ ] **Phase 5.5: Security Review — DEDICATED & MANDATORY** (this story writes actual gold `agents/*.md` content — the highest-blast-radius write the app has ever performed; RETRO §7: "full pipeline + dedicated 5.5, no folding")
- [ ] Phase 6: Tests (all write tests + Phase 6.8 smoke against a **DISPOSABLE temp vault** — the REAL `agents/*.md` is never touched)
- [ ] Phase 6.5: E2E — DEFERRED (the confirm modal flow is unchanged; Phase 6 integration + 6.8 smoke cover the round-trip)
- [ ] Phase 6.7: Deployment Verification — SKIPPED (local single-user, no CI surface)
- [ ] Phase 7: Final Audit

**Pipeline rationale:** the gold `agents/*.md` content write is the maximum-trust
surface (silent corruption of the framework source-of-truth would fan out to every
consumer project on the next mount). Dedicated 5.5, temp-vault-only smoke, and the
orchestrator post-Phase-4 live-verify are all binding per the S5b-2 RETRO §7 guardrails
(quoted in §10). Rule T6: single backend story chain, sequential, `make check` between
stories.

---

## 0. GATE0 — consistency check & live-data census (LL-007 / LL-010) — **PASS with 2 observations**

Verified against the actual code and the live vault BEFORE writing this REQ:

| # | Claim (S5b-2 freeze/RETRO/digest) | Verified against | Verdict |
|---|---|---|---|
| G1 | `WRITE_CLASSES.framework_patch` exists, `requiresConfirmToken: true`, filenameRegex `/^[a-z0-9_-]+\.md$/`, INERT (no code path reads it) | `backend/src/repositories/writeFirewall.ts` (lines 65–75; comment: "write path RESERVED for next cut"; `writeTriageRecord` hardcodes `triage_record`) | ✅ CONFIRMED |
| G2 | `applyTriage` header invariants: "RL-6: NO spawn/exec" + "NEVER writes to agents/ or calls writeFrameworkPatch" | `backend/src/services/triageActions.ts` (header lines 14–15 + fn doc lines 275–276) — this cycle deliberately REMOVES the second invariant, KEEPS RL-6 | ✅ CONFIRMED |
| G3 | `applyTriage` step order: finding_id guard → read → parse/find → routing guard → target_file null guard → RL-5 scan → token branch (`verifyConfirmToken === "OK"` else ConfirmRequired) → write via `setFindingCell` + `writeTriageRecord` → framework-only post-write `markTokenUsed` → disk-truth re-read | same file, steps 1–10 | ✅ CONFIRMED |
| G4 | `POST /triage/:id/apply` exists, 200 \| 400/403/409/404/500; payload = `{ finding_id?, confirm_token? }`; 403 CONFIRM_REQUIRED mints fresh token with `{id, finding_id, target_file, confirm_token, expires_at}` | `backend/src/routes/triage.ts` | ✅ CONFIRMED |
| G5 | Token scope binds `{ id, finding_id, target_file }`; confirmToken module frozen S5b-2, live-attack-validated (19 unit + 15 HTTP probes, 5.5 PASS) | `triageActions.ts` scope construction + RETRO Phase 5.5 section | ✅ CONFIRMED — **REUSE, do not redesign** |
| G6 | Frontend: `FindingApplyControl` + `ConfirmApplyModal` ship the full 403→modal→re-POST flow; modal sends ONLY `{ finding_id, confirm_token }` | `frontend/src/components/ConfirmApplyModal.tsx` (mutationFn lines 45–50) | ✅ CONFIRMED — structurally unchanged by this story (§8, one copy-line exception) |
| G7 | Triage record format has NO patch-content field | vault `retro-triage/_TEMPLATE.md` + real record `retro-triage/2026-06-06-sie_v2.md` + parser `backend/src/domain/triage.ts` (6 positional columns; frontmatter project/source/date/decision/applied/tags; rationale section) | ✅ CONFIRMED — resolved in §4 |
| G8 | `make check` (lint+typecheck+test) exists as the green gate | `Makefile` line 9 (LL-014 comment) | ✅ CONFIRMED |
| G9 | RL-3 (fan-out k/N, manual/deferred) + RL-6 (project-route = backup-only, never mounts) + "framework apply / mount-to-all never fully automated" | `docs/discovery/requirements.md` RL-1..RL-7; project `CLAUDE.md` line 60 | ✅ CONFIRMED — resolves open question (b), §12 |

**Live-data observations (census of the ONLY real triage record, `2026-06-06-sie_v2.md`):**

- **OBS-1 — the only live framework-routed finding does NOT target `agents/`.** P2's
  Target-file cell is `` `rules/17-kuraka-token-optimizations.md` (Rule T6) `` — a
  `rules/` path, with a prose annotation, and (because the cell does not START and END
  with a single backtick pair) `stripBackticks` does NOT strip it: the parsed
  `target_file` is the raw decorated string. Consequence: a strict
  gold-target validation is REQUIRED (§6.2), and the live P2 row would be refused by
  it — which is CORRECT (P2 is already `applied`; RL-5 would 409 it anyway). `rules/`
  targets are OUT of this cut (§2) and recorded as follow-up.
- **OBS-2 — all 16 vault `agents/*.md` files contain ` ``` ` code fences** (verified:
  `grep -l '```' agents/*.md` → 16/16). This empirically kills the "embed the patch as
  a fenced block inside the triage card" option (§4 option 1): nesting fenced content
  inside a fenced block requires fence-length escalation and breaks the line-based
  cell parser's stop conditions. Observed, not assumed.

**GATE0 verdict: PASS.** No contradiction between the S5b-2 freeze/RETRO claims and the
code. No BLOCKER. The two observations are resolved as decisions inside this REQ.

---

## 1. Requirement Summary
S5b-2 shipped the *gate* (confirm-token RL-4, conflict serialization RL-5, transition-only
`applied` write on the triage card). This story flips the framework-apply dispatch so a
confirmed framework apply ALSO physically writes the gold patch content onto the real
vault `agents/<name>.md` file — byte-preserving, full-content, atomic — through a NEW
firewall function `writeFrameworkPatch` that itself refuses to write without a verified
token (defense in depth: the S5b-2 token gate is service-side; this cut adds the
firewall-side ACTIVE refusal, the reserved BLOCKER). The patch content comes from a
per-finding sidecar file in the vault (`retro-triage/patches/` — §4, recommended), so
the HTTP payload, the token scope, and the frontend flow all stay unchanged. Project-routed
apply stays transition-only (RL-6 backup-only); apply still never mounts.

## 2. Scope

### In Scope
- **NEW `writeFrameworkPatch(...)` in `writeFirewall.ts`** — second public write entry
  point; reuses the 6-step containment pattern over `<vault>/agents/` (flat,
  parent-equality); reads `WRITE_CLASSES["framework_patch"]` (making the inert entry
  ACTIVE); **firewall-side token refusal**: refuses with a distinct error unless the
  caller passes the verified-token assertion (§5).
- **Patch-content source pipeline** (§4): resolve + read the per-finding patch sidecar
  `retro-triage/patches/<card-id>.<finding-id>.md` (pure payload bytes = the full
  desired content of the target file); missing/blank sidecar → explicit refusal
  BEFORE the token round-trip cost (no write).
- **Service dispatch flip in `triageActions.ts`**: the framework branch of `applyTriage`
  (after RL-5 + token `"OK"`) writes the gold content via `writeFrameworkPatch` FIRST,
  then records the card transition (existing frozen path), then `markTokenUsed`, then
  disk-truth re-read (§6.3). The header invariant "applyTriage NEVER writes to agents/
  or calls writeFrameworkPatch" is deliberately REMOVED; **RL-6 (NO spawn/exec/mount)
  is KEPT and re-verified**.
- **Strict gold-target validation** (§6.2): `target_file` must parse as exactly
  `agents/<basename>.md` with `<basename>` matching the framework_patch regex; anything
  else (annotations, `rules/`, `contexts/`, decorated cells — OBS-1) → 400 refusal.
- **Route: error mapping only** — `POST /api/triage/:id/apply` request/response payloads
  UNCHANGED; add the new refusal cases to the envelope (patch-missing → 400 with a
  distinct code; firewall token-refusal → 403) (§7).
- **NEW tests**: firewall refusal vectors (no-token-assertion, traversal, nesting,
  regex, containment over `agents/`), byte-preservation round-trip
  (written bytes === sidecar bytes; card `date` and untouched lines verbatim — LL-013),
  service dispatch matrix (project apply writes NO gold content; framework apply
  without token writes NOTHING), e2e apply against a DISPOSABLE temp vault + explicit
  real-vault-untouched assertion.
- **Frontend: copy-only change** — the `ConfirmApplyModal` subtitle currently reads
  "This will mark the finding as applied in the triage card." After this story that
  understates the action at the human-confirm gate; update to name the content write.
  **No structural/flow change** (G6). One string + its test expectation.
- **Vault template note**: `retro-triage/_TEMPLATE.md` gains a short "Patches" section
  documenting the sidecar convention (authored at triage time, read-only for the app).

### Out of Scope
- **S7 ACT runner / mount-to-all** (RL-3 k/N fan-out). **RL-6 holds: apply never
  mounts.** Cross-project propagation of an applied gold patch stays manual/deferred
  to cycle boundaries (spec RL-3/RL-4; project CLAUDE.md: "framework apply /
  mount-to-all is never fully automated"). Confirmed — §12 (b).
- **`project_patch` class** (writing `<project>/.claude/project/**` content) — later
  story; project-routed apply stays transition-only.
- **`rules/*.md` (or any non-`agents/`) framework targets** — OBS-1 shows they exist
  in live data; refused with 400 in this cut; recorded follow-up for a later cut.
- **`agents/contexts/**` targets** — nested; the flat parent-equality containment
  refuses them by design in v1.
- **Patch-vs-current-file staleness hash** (the "re-validate the patch against the
  current file" reading of RL-5) — v1 relies on RL-5 sibling-conflict serialization +
  the human confirm review; a `base-hash` staleness refusal is flagged as an explicit
  architect decision, not silently assumed (§12 (d)).
- **Rollback / `Revertido`**, verification join (RL-1/RL-2), dedup (RL-7) — S10.
- **Override-aware warning** (vault `projects/<slug>/overrides/`) — analyzed and
  recommended OUT (§12 (c)).
- **Other roadmap screens; auth; telemetry changes** — none by design.

## 3. Table Inventory
**N/A — no database.** `orm: none`; the vault filesystem IS the store (C2). Persistent
state touched by this story (all files, no tables; `multi_tenant: false`, tenant column
omitted):

| Store path (vault) | Action | Writer | Justification |
|---|---|---|---|
| `agents/<name>.md` | **WRITE (new)** | `writeFrameworkPatch` ONLY | The gold content apply — the whole story |
| `retro-triage/<card>.md` | WRITE (existing) | `writeTriageRecord` (frozen S5b-1/2 path) | `applied` transition; unchanged mechanics |
| `retro-triage/patches/<card>.<finding>.md` | **READ only (new)** | — (authored by the human/retro pipeline at triage time) | Patch content source (§4); app never writes sidecars |
| `retro-triage/_TEMPLATE.md` | DOC edit (vault) | manual | Document the sidecar convention |

`listTriageDocs` is unaffected by the `patches/` subdirectory: its readdir filter keeps
only `e.isFile()` entries of `retro-triage/` (verified, `triageReader.ts` lines 42–47).

## 4. CRITICAL DECISION — where does the gold patch CONTENT come from?

The record format has NO patch-content field (G7). Three options were analyzed against
the live record, the parser, LL-013, auditability (CONTROL-PLANE: triage records make
decisions auditable), and what `ConfirmApplyModal` can reasonably carry:

| Option | Pros | Cons | Verdict |
|---|---|---|---|
| **(1) Extend the record: per-finding fenced patch block** | Single-file audit trail; no new files | **Empirically broken (OBS-2):** all 16 agent files contain ` ``` ` fences → nested-fence escalation; the line-based table/section parsers stop on structure the payload itself can contain; embedding multi-KB gold content bloats the card the board renders; byte-exact extraction from markdown (trailing-newline/fence ambiguity) is exactly the LL-013 fragility class | ❌ REJECT |
| **(2) Patch content in the API payload at apply time** | No vault format change; parser untouched | **No audit trail** (the applied bytes never exist in the vault store — only the outcome); the modal has no source for the content (operator pastes multi-KB markdown into a confirm dialog?); content is NOT bound into the frozen token scope `{id, finding_id, target_file}` → a valid token would authorize ARBITRARY content, and fixing that means redesigning the FROZEN confirmToken (forbidden: reuse, do not redesign) | ❌ REJECT |
| **(3) Sidecar file per finding** — `retro-triage/patches/<card-id>.<finding-id>.md`, pure payload bytes = the FULL desired content of the target file | **Byte-exact by construction** (no escaping, no parsing, no serializer — read bytes → write bytes; strongest LL-013 posture); auditable in the vault next to the record (and in vault git); card format + `parseTriageDoc` + `listTriageDocs` all UNTOUCHED; HTTP payload + token scope + modal flow UNCHANGED; app treats it read-only | Two-file coupling (orphan/missing sidecar must be an explicit refusal); naming convention to pin; template doc needed | ✅ **RECOMMENDED** |

**Recommendation: option (3), full-content replacement semantics.** "Gold content"
means the sidecar holds the complete new `agents/<name>.md` bytes (not a diff — a diff
would need a patch engine + context-mismatch failure modes; full content keeps apply
deterministic and re-apply idempotent). The human reviews the sidecar (it's a vault
file) before confirming — consistent with the modal's existing "confirm only if you
have reviewed the finding and its target" contract.

Refusals (nullable/absent guards, RETRO §4#4 — reject pre-write, never bind null/blank):
missing sidecar, unreadable sidecar, or **blank payload** (a gold agent file must be
non-empty) → explicit 400 refusal BEFORE minting/verifying any token (cheapest first),
and certainly before any write. Exact sidecar naming (`<card-id>.<finding-id>.md`, flat
under `retro-triage/patches/`) is the recommended shape; story-refiner pins it verbatim
(LL-011).

## 5. The BLOCKER — firewall-side ACTIVE token refusal (S5b-2 reserved)

Quoted binding guardrail (RETRO §7): *"When `writeFrameworkPatch` is added, the
**firewall itself** MUST refuse a `framework_patch` write without a verified-token
assertion (e.g. a `tokenVerified: true` argument the service can only set after
`verifyConfirmToken === "OK"`) — defense in depth so a gold write can never reach disk
on the service's word alone."*

Requirement-level shape (mechanism frozen in Phase 3):

- `writeFrameworkPatch` takes the verified-token assertion as an explicit argument; the
  refusal fires FIRST (before any fs call) when it is absent/false.
- The refusal is a **distinct** `WriteFirewallError` code (recommend a new
  `TOKEN_UNVERIFIED` alongside `PATH_FORBIDDEN`/`WRITE_FAILED`) so tests and the route
  can distinguish "containment refused" from "gate refused"; route maps it to 403.
- The service may only pass the assertion on the exact code path where
  `verifyConfirmToken(...) === "OK"` — the code-reviewer greps that no other call site
  constructs it.
- Containment: 6-step pattern of `writeTriageRecord` re-instantiated over
  `<vault>/agents/` — pre-resolve guards → `framework_patch.filenameRegex` (read from
  `WRITE_CLASSES`, activating the entry) → realpath parent → candidate →
  **parent-equality (flat: `agents/contexts/…` and any nesting REFUSED)** → atomic
  tmp+rename. The single-writer invariant stays: `writeFirewall.ts` remains the ONLY
  module calling fs.write/rename/mkdir/rm.

## 6. Service dispatch — what changes in `applyTriage`

### 6.1 Invariant delta (deliberate)
- REMOVED: "No gold content write: applyTriage NEVER writes to agents/ or calls
  writeFrameworkPatch" (header + fn docs — that invariant WAS the S5b-2 scope cut).
- KEPT + re-verified in 5.5: **RL-6** — `grep -rE "spawn|execFile|exec\b|mount"
  backend/src/services/triageActions.ts` → 0.

### 6.2 Strict gold-target validation (NEW, from OBS-1)
Before the token branch, a framework-routed apply validates the parsed `target_file`:
it must be EXACTLY `agents/<basename>.md` where `<basename>` matches the
`framework_patch` regex (`/^[a-z0-9_-]+\.md$/`). Decorated cells (residual backticks,
annotations like `(Rule T6)`), `rules/…`, `agents/contexts/…`, absolute paths →
**400 BAD_REQUEST, no token minted, no write**. This is the same "reject pre-write,
never bind garbage into the token scope" posture the S5b-2 freeze established for null
`target_file`.

### 6.3 Ordering (recommended; architect freezes)
Framework branch, after existing steps 1–7 (guards → RL-5 scan → token `"OK"`), plus
the new patch-source + target validations placed with the other pre-write guards:

1. **Gold write first**: `writeFrameworkPatch(agentsDirAbsPath, basename, sidecarBytes, tokenVerified)`.
   Failure → error response, card NOT transitioned, token NOT consumed (retryable — the
   existing "markTokenUsed only after successful write" property extends to the gold write).
2. **Card transition second**: existing frozen `setFindingCell(raw, finding_id, 5, "applied")`
   + `writeTriageRecord` (unchanged mechanics; card marked applied only when gold
   content is actually on disk — the card never lies about a write that didn't happen).
3. `markTokenUsed` (framework, post-success — existing step 9).
4. Disk-truth re-read → 200 (existing step 10).

Crash window between 1 and 2 (gold written, card not marked): re-apply is idempotent —
full-content rewrite of identical bytes, then the card transition completes. Architect
confirms this reasoning at the freeze. Project-routed apply: UNCHANGED (transition-only,
no token, no gold write — RL-6).

## 7. Affected Endpoints

| Method | Path | Action | Auth |
|--------|------|--------|------|
| POST | /api/triage/:id/apply | **MODIFY (semantics + error envelope only)** — request `{ finding_id?, confirm_token? }` UNCHANGED; 200 `TriageActionResponse` (disk-truth doc) UNCHANGED; 403 CONFIRM_REQUIRED (mint) / 409 CONFLICT / 404 / 500 UNCHANGED. NEW cases: 400 patch-missing/blank or malformed gold target (distinct error code recommended, e.g. `TRIAGE_ERROR_PATCH_MISSING`, in `@kuraka-control/contracts`); 403 firewall `TOKEN_UNVERIFIED` (defense-in-depth refusal — should be unreachable via HTTP, tested at unit level) | N/A (single local operator; the confirm-token IS the gate) |

No new endpoints. No other route changes. (A GET patch-preview endpoint was considered
and left OUT — the sidecar is a local vault file the operator reviews directly.)

## 8. Affected Services & Repositories

| File | Action | Description |
|------|--------|-------------|
| `backend/src/repositories/writeFirewall.ts` | MODIFY | NEW `writeFrameworkPatch` (containment over `agents/`, ACTIVE `framework_patch` class, firewall-side token refusal, atomic write); NEW error code; header comment updated (two public write functions) |
| `backend/src/services/triageActions.ts` | MODIFY | Framework-branch dispatch flip (§6): patch-source resolution + strict gold-target validation + gold-write-then-transition ordering; invariant comment delta (§6.1) |
| `backend/src/repositories/` (new small reader, or colocated per architect) | CREATE/MODIFY | Sidecar resolution + pure-bytes read (`retro-triage/patches/<card>.<finding>.md`); missing/blank → typed sentinel. Repository layer (fs access stays out of the service per `architecture.layers`) |
| `backend/src/routes/triage.ts` | MODIFY (minimal) | Map the new refusal codes into the existing error envelope; payload schemas untouched |
| `packages/contracts` (error-code constants) | MODIFY | New error-code constant(s) (patch-missing; firewall token-refusal if surfaced) — constants, never magic strings (frozen S5b-1 §8 convention). `RetroState` stays app-owned `z.enum`; external vault vocab stays `z.string()` (LL-008) |
| `backend/src/repositories/writeFirewall.test.ts` (or equivalent) | CREATE/ALTER | Refusal vectors: no/false token assertion; traversal (`..`, separators, absolute, NUL, Windows drive); nesting (`contexts/x.md`); regex violations (uppercase, `_TEMPLATE`-style); symlinked agents dir; byte round-trip (read-back === payload) |
| `backend/src/services/triageActions.test.ts` | ALTER | Dispatch matrix: project apply → NO gold write; framework w/o token → 403, NOTHING written; framework + token → gold bytes on temp vault + card applied + `date` preserved (LL-013); patch missing/blank → 400 pre-token; malformed target (OBS-1 decorated cell, `rules/`) → 400; gold-write failure → card NOT transitioned, token NOT consumed; idempotent re-apply; RL-6 grep still 0 |
| `backend/src/routes/triage.test.ts` (or route tests location) | ALTER | New envelope cases (400 patch-missing, distinct code); existing 403/409 envelopes unchanged |
| `frontend/src/components/ConfirmApplyModal.tsx` (+ its test) | MODIFY (copy only) | Subtitle names the gold content write (§2). NO structural change — CONFIRMED (G6) |
| vault `retro-triage/_TEMPLATE.md` | MODIFY (doc) | Document the `patches/` sidecar convention |

No symbol is removed or renamed (the invariant comment delta in `triageActions.ts` is a
doc change, not a symbol removal — no repo-wide grep obligation beyond the RL-6 grep and
the code-reviewer's `writeFrameworkPatch` call-site grep).

## 9. Dependencies
- **FROZEN, reused as-is**: `confirmToken.ts` (mint/verify/markTokenUsed/tokenReplayKey —
  S5b-2, live-attack-validated), `setFindingCell`/`setFrontmatterDecision` (S5b-1),
  `writeTriageRecord` 6-step containment (pattern template), `listTriageDocs`,
  the RL-5 `scanConflicts`, the route error-envelope conventions.
- **Vault layout**: flat `agents/*.md` under the vault root (contexts/ is the only
  subdir — refused by design); `retro-triage/` + new `patches/` subdir.
- Internal: `@kuraka-control/contracts` for the new error constants.
- External: none. No new npm dependency (no diff/patch engine — full-content by design §4).
- New config vars: **none** (REQUIRED: 0, DEFAULTED: 0). `CONFIRM_SECRET` stays
  in-memory per S5b-2.

## 10. Binding constraints (S5b-2 RETRO §7 — quoted, carried as freeze/gate obligations)
1. *"The firewall's ACTIVE refusal is the gold-content-apply story's BLOCKER … a gold
   write can never reach disk on the service's word alone."* → §5.
2. *"Reuse the S5b-1/S5b-2 write template — do NOT re-invent it. The gold-content-apply
   story flips ONE dispatch line … the `framework_patch` entry … is already declared."*
3. *"Mandatory byte-preservation (LL-013): the gold `agents/*.md` write uses surgical
   raw-line/region edits; never `matter.stringify`/`JSON.stringify`/`yaml.stringify` …
   Architect re-verifies `serialize(parse(raw))===raw` for the new gold-content doc
   class before freezing."* → satisfied structurally by full-content pass-through (§4):
   NO parser/serializer ever touches the payload; the architect's empirical check
   becomes `readBack === sidecarBytes` on a real agent file in a temp vault.
4. *"Mandatory nullable-field guards: … explicit null/blank handling stated in the
   freeze (reject pre-write; never bind a null into a token scope or conflict key)."*
   → §4 refusals + §6.2.
5. *"Mandatory dedicated Phase 5.5"* — no folding.
6. *"Mandatory test gate includes typecheck (LL-014): `make check` … is the green
   definition."*
7. *"Mandatory orchestrator live-verify for the write path … against a disposable temp
   vault after Phase 4; smoke against a temp vault; the REAL `agents/*.md` is never
   touched."*
8. *"`RetroState` (app-owned) stays `z.enum`; external vault vocab stays `z.string()`"*
   (LL-008) — no state-machine change in this cut.
9. *"For S7 … the RL-6 'no-mount on apply' invariant S5b-2 established must hold."*

## 11. Risk Assessment

| Risk | Impact | Mitigation |
|------|--------|------------|
| Silent corruption of a real vault `agents/*.md` (framework source-of-truth; fans out to every consumer on next mount) | **High** | Full-content pass-through (no serializer, LL-013 §10.3); atomic tmp+rename; two-layer token gate; byte round-trip test; dedicated 5.5; temp-vault-only tests/smoke + real-vault-untouched assertion |
| Gold write escapes `agents/` (traversal, symlink, nested contexts/) | **High** | 6-step containment re-instantiated (proven S5b-1 pattern, adversarially reviewed incl. Windows-drive SEC2); parent-equality keeps it flat; refusal-vector test battery |
| A gold write reaches disk on the service's word alone (gate bypass) | **High** | Firewall-side `tokenVerified` refusal (the BLOCKER §5) + service-side `verifyConfirmToken === "OK"` (frozen) — defense in depth; code-reviewer greps assertion construction sites; 5.5 replays the attack table |
| Stale patch: target file changed in the vault after the sidecar was authored | Medium | RL-5 sibling-conflict 409 + human review of the sidecar at confirm time (v1); explicit architect decision on a base-hash staleness refusal (§12 (d)) — flagged, not silently assumed |
| Orphan/missing/blank sidecar at apply time | Medium | Explicit pre-token 400 refusal with distinct code (§4); template documents the convention; no partial state (nothing written) |
| Gold write succeeds but card transition fails (crash window) | Medium | Ordering §6.3: card is only marked applied after content is on disk; re-apply idempotent (identical bytes) completes the transition; token consumed only after success |
| Live-data target cells don't match the strict `agents/<name>.md` shape (OBS-1) | Low | Strict validation → 400 with a clear message; only affects future framework-routed cards, which the template now guides; `rules/` targets recorded as follow-up |
| Tests/smoke touching the real vault | **High** | Binding guardrail §10.7: disposable temp vault everywhere + an explicit real-vault-untouched assertion (S5b-2 precedent held twice) |

## 12. Open questions — resolved vs remaining
- **(a) Patch content source** — **RESOLVED (recommended)**: sidecar file, full-content,
  read-only for the app (§4). Options 1 and 2 rejected on observed evidence (OBS-2;
  frozen-token-scope conflict).
- **(b) Apply marks the finding `applied`; cross-project sync stays manual** —
  **CONFIRMED from spec + CLAUDE.md** (G9): RL-3 fan-out is k/N and owned by S7; RL-4
  "framework apply + mount-to-ALL requires explicit human confirm … mounts deferred to
  cycle boundaries"; project CLAUDE.md: "framework apply / mount-to-all is never fully
  automated". This story writes the VAULT only; propagation = mounts, out of scope.
- **(c) Warn when the target agent has project overrides** (vault
  `projects/<slug>/overrides/agents/<name>.md` exists → those projects won't receive
  the patched agent on mount; overrides always win) — **analyzed, recommend OUT**:
  value is informational only (the override trade-off is documented vault behavior and
  does not change the apply decision for the vault itself), while the cost is a new
  cross-tree read surface (scan `projects/*/overrides/agents/`) + UI plumbing inside
  the confirm modal. It belongs naturally to S7 (mount/fan-out, where per-project sync
  state is the whole point, RL-3 k/N). Recorded as an S7 follow-up note.
- **(d) REMAINING — for the architect at the freeze (flagged, not assumed):**
  (i) base-hash staleness refusal for the sidecar (v1 recommendation: omit; RL-5 +
  human review suffice — but the RL-5 spec phrase "re-validate the patch against the
  current file at apply time" gives the architect standing to add it, e.g. an optional
  meta sidecar, WITHOUT touching the frozen token);
  (ii) exact shape of the firewall token assertion (plain boolean per the RETRO's own
  example vs a capability object) — REQ requires only: distinct error code, refusal
  before any fs call, single construction site;
  (iii) exact HTTP code for patch-missing (400 recommended for consistency with the
  unrouted/null-target precedent; 409/422 acceptable if the architect prefers a state
  semantic).

## 13. Proposed Stories

| # | Title | Complexity | Dependencies |
|---|-------|------------|--------------|
| S5c-1 | **Firewall: `writeFrameworkPatch` + ACTIVE token refusal (the BLOCKER)** — new public write fn; 6-step containment over flat `agents/`; `WRITE_CLASSES["framework_patch"]` becomes read/active; new distinct refusal error code; refusal-vector + byte-round-trip unit tests (temp dirs). No service/route change; deliverable is a fully-tested, unreachable-from-HTTP write primitive | M | None (S5b-1/2 shipped) |
| S5c-2 | **Service dispatch + patch pipeline + route mapping** — sidecar resolution/read (repository layer); strict gold-target validation (§6.2); `applyTriage` framework-branch flip with gold-write-first ordering (§6.3); invariant comment delta; contracts error constant(s); route envelope mapping; service/route test matrix + e2e temp-vault apply + real-vault-untouched assertion; RL-6 grep stays 0 | L | S5c-1 |
| S5c-3 | **Confirm-surface honesty + conventions** — `ConfirmApplyModal` subtitle copy (+ test); vault `_TEMPLATE.md` patches-convention note; SMOKE doc for the 6.8 temp-vault gold round-trip (drive modal → confirm → gold bytes on temp vault, card applied, `date` preserved, real vault intact) | S | S5c-2 |

Testable AC anchors per story (refiner expands; mechanisms already resolved per LL-011):
- **S5c-1**: given `tokenVerified` absent/false → distinct 403-class `WriteFirewallError`
  BEFORE any fs call, nothing on disk; given each traversal/nesting/regex/symlink vector →
  `PATH_FORBIDDEN`, nothing on disk; given a valid flat `agents/` basename + assertion →
  atomic write, read-back === payload bytes, tmp file gone.
- **S5c-2**: project apply → card transition only, `agents/` mtimes unchanged; framework
  apply w/o token → 403 CONFIRM_REQUIRED, nothing written; with token → sidecar bytes on
  the temp vault target + finding `applied` + frontmatter `date` byte-preserved; sidecar
  missing/blank → 400 (distinct code), no token consumed; decorated/`rules/` target →
  400; gold-write failure → 500, card unchanged, token unconsumed, retry succeeds;
  re-apply idempotent (200); RL-5 409 unchanged; `make check` green.
- **S5c-3**: modal names the content write; smoke GREEN per the SMOKE doc; real vault
  hash-identical before/after the full suite.

---

**Gate question for the user:** Does this REQ accurately capture the requirement —
in particular the §4 sidecar recommendation (patch content as
`retro-triage/patches/<card-id>.<finding-id>.md`, full-content, app-read-only) and the
§13 S5c-1/2/3 cut? Any changes before Story Refinement?
