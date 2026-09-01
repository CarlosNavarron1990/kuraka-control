# Coverage Validation: REQ-20260704-gold-content-apply (S5c)

> Phase 6 output — `test-engineer`, skill `validate-coverage` (VALIDATE-COVERAGE mode).
> Oracle: `docs/process/test-plans/TEST-PLAN-REQ-20260704-gold-content-apply.md`
> Shipped surface: commits 2edd0c5 / bf44cb9 / bf5433e / 08c6673 on top of c242d25.
> Gate (run by orchestrator, not re-run here): 597 backend + 97 frontend green, exit 0
> (baseline 532+96). No `make check` re-run (externally gated); no vitest runs needed —
> all mappings resolved by structure inspection.

## Verdict

**36 planned families: 33 COVERED · 2 PARTIAL · 1 MISSING.**
No shipped test contradicts any of the plan's 13 excluded categories.
Green-test integrity spot-checks: 4/4 PASS (one documented caveat on 2.23).
Isolation-run list: 4 of 8 pinned titles drifted (working replacements below).

---

## 1. Plan → shipped map

### S5c-1 — `writeFirewall.test.ts` (9/9 COVERED)

| Plan | Shipped (describe / it) | Status |
|---|---|---|
| 1.1 battery ×14 | `writeFrameworkPatch refusal vectors — thrown code + nothing on disk (AC7)` — `it.each(REFUSAL_VECTORS)` L717, **14 rows** (3 auth rows incl. the frozen §1.3 STEP-0b target-mismatch vector + 11 path/regex rows incl. `%2F` illustrative); every row asserts exact code AND `_assertAgentsDirEmpty` | COVERED |
| — symlink vector | same describe, L741 — symlink→outside+unresolvable → PATH_FORBIDDEN, outside target never created, dir empty | COVERED |
| — capability forgery (POST-plan, 5.5 fix) | same describe, L762 — structural forgery `{ targetFile }`: `@ts-expect-error` compile half + `as unknown as` runtime half → TOKEN_UNVERIFIED, dir empty. Satisfies the plan's forgery family; counted, not flagged | COVERED |
| 1.2 gate ordering | `TOKEN_UNVERIFIED fires first (gate ordering, AC2)` L655 — nonexistent dir, valid name, absent auth → TOKEN_UNVERIFIED; **path still nonexistent after** (`fs.access` rejects) | COVERED |
| 1.3 gate-before-containment | L673 — `../escape.md` + falsy auth → TOKEN_UNVERIFIED wins; dir empty | COVERED |
| 1.4 byte round-trip | `byte round-trip + atomicity (AC6/AC8)` L796 — `GOLD_AGENT_PAYLOAD` (frontmatter + fences + non-ASCII + **0x80 invalid-UTF-8 byte** + trailing `\n`), `Buffer.equals`, `readdir` = exactly `[filename]` (no tmp) | COVERED |
| 1.5 no trailing NL | L810 — `GOLD_PAYLOAD_NO_TRAILING_NL` (still carries 0x80), Buffer-equal | COVERED |
| 1.6 CRLF + double NL | L822 — `GOLD_PAYLOAD_CRLF`, Buffer-equal | COVERED |
| 1.7 overwrite existing | L834 — pre-seeded old bytes → fully new bytes, no tmp | COVERED |
| 1.8 WRITE_FAILED | L850 — `chmod 0o555` (frozen §7.2 zero-mock, same technique as the writeTriageRecord atomicity suite) → WRITE_FAILED, original bytes survive, no tmp | COVERED |
| 1.9 existing corpus untouched | `git diff --numstat c242d25..HEAD` = **335 added / 0 deleted** — purely additive (AC9) | COVERED |
| AC3 union code | `WriteFirewallError — TOKEN_UNVERIFIED code (AC3)` L882 (matches existing type-contract pattern) | COVERED |

In-file: 60 tests pass (verified by orchestrator gate).

### S5c-2 repo — `patchSidecar.test.ts` NEW (6/6 COVERED, 13 tests)

| Plan | Shipped | Status |
|---|---|---|
| 2.1 path convention | L83 + bonus exact-name-match negative L96 | COVERED |
| 2.2 raw-bytes pass-through | L113 — `GOLD_AGENT_PAYLOAD` with **0x80** + CRLF + no trailing NL, `payload.equals(...)` + length | COVERED |
| 2.3 missing → sentinel | L133 (file missing) + L141 (patches/ dir missing) | COVERED |
| 2.4 unreadable → sentinel | L152 (path is a directory; plan allowed "directory OR chmod") | COVERED |
| 2.5 zero-byte → blank | L169 | COVERED |
| 2.6 whitespace blank + untrimmed ×2 | L180 (`" \n\t\n"` → blank) + L191 (`"\n content \n"` → found, UNTRIMMED Buffer-equal) | COVERED |
| — extra (not planned, not excluded) | composed-name guards §3.3 L211–243: traversal/separator/NUL findingId + adversarial cardId → `missing`, decoy outside `patches/` never served. Freeze-sanctioned defensive rows | OK |

### S5c-2 service — `triageActions.test.ts` (2.7–2.18: 10 COVERED, 2 PARTIAL)

| Plan | Shipped | Status |
|---|---|---|
| 2.7 target table ×7 | `S5c-2 strict gold-target validation (AC5/AC6 edge table)` L1394 — 5 refusal rows (decorated OBS-1 verbatim, rules/, contexts/ nesting, uppercase, absolute; each: BAD_REQUEST ≠ CONFIRM_REQUIRED = frozen no-mint proof §7.3a, card byte-identical, `_expectAgentsDirUnchanged`, **sidecar present so refusal is provably target-based**) + 1 positive pass row L1427 + illustrative trailing-space row L1441 (documented as parser-unrepresentable — honest realization of the plan's "illustrative" row) = 7 | COVERED |
| 2.8 project dispatch | `S5c-2 project apply: transition-only, agents/ byte-identical (AC12)` L1638 — seeded agent file (non-vacuous), NO sidecar, transition + `_expectAgentsDirUnchanged` | COVERED |
| 2.9 no token → ConfirmRequired | L866 block EVOLVED in place — sidecar fixture added to all 3 its; no-write test snapshots agents/ too | COVERED |
| 2.10 valid token → gold apply | L931 block EVOLVED — sidecar bytes `Buffer.equals` on `agents/y.md`, `date:` preserved, **every untouched card line byte-compared** (only the `| P2 |` line may change) | COVERED |
| 2.11 sidecar missing → PATCH_MISSING | L1472 — typed `PatchMissing` sentinel, card byte-identical, `_expectAgentsDirUnchanged` | COVERED |
| 2.12 zero-byte blank | L1487 — sentinel + card unchanged, **but no agents-dir-unchanged assertion** | PARTIAL |
| 2.13 whitespace blank | L1501 — same omission | PARTIAL |
| — flow-integrity (constraint 5 fallback) | L1515 — after PATCH_MISSING, mint flow intact (frozen §7.3c behavioral proof) | COVERED |
| 2.14 RL-5 beats missing sidecar | L1533 — CONFLICT (not PATCH_MISSING), S5b-2 sentinel shape asserted | COVERED |
| 2.15 gold-write failure | L1566 — `chmod 0o555` (frozen §7.1, plan's preferred zero-mock): WRITE_FAILED propagates, card byte-identical, `verifyConfirmToken(...) === "OK"` (token NOT consumed) | COVERED (merged with 2.16 in one `it` — acceptable, all plan assertions present) |
| 2.16 crash-window retry | same `it` (retry with SAME token → applied + gold Buffer-equal + token USED) + idempotent re-land test L1608 (§5.3) | COVERED |
| 2.17 RL-5 regression on happy fixture | L1047 block passes evolved (fixture-only diffs; full gate green) | COVERED |
| 2.18 RL-6 invariant | Grep re-run at validation: `spawn|execFile|exec\b|mount` in `triageActions.ts` → **0 hits**; runtime half = 2.8 | COVERED |

Diff discipline: 6 deleted lines total — 3 import-line extensions, 1 comment, 2 fixture-setup lines in the valid-token block. Fixture evolution only; no envelope edits.

### S5c-2 route — `routes/triage.test.ts` (2.19–2.24: 6/6 COVERED)

| Plan | Shipped | Status |
|---|---|---|
| 2.19 400 PATCH_MISSING | L1402 — asserts `TRIAGE_ERROR_PATCH_MISSING` **constant** + no `confirm_token` in detail (§7.3b no-mint proof); + HTTP flow-integrity test L1418 | COVERED |
| 2.20 400 malformed target | L1438 — decorated LIVE OBS-1 cell verbatim, `TRIAGE_ERROR_BAD_REQUEST` constant, sidecar present (target-based refusal), no token in detail | COVERED |
| 2.21 TOKEN_UNVERIFIED mapping | `handleWriteError — S5c-2 TOKEN_UNVERIFIED mapping (defense-in-depth, unit seam)` L1498 — exported-mapper seam (frozen option a), 403 + `TRIAGE_ERROR_TOKEN_UNVERIFIED` constant; + PATH_FORBIDDEN/WRITE_FAILED arms byte-identical L1520 + re-throw contract L1543 | COVERED |
| 2.22 e2e round-trip | L1558 — 403 mint (target_file echoed) → re-POST `{finding_id, confirm_token}` → 200 `TriageActionResponse.safeParse`; gold `Buffer.equals` on temp target; **sidecar bytes UNCHANGED** (read-only invariant, Excluded #10 honored) | COVERED |
| 2.23 real-vault untouched | L1602 — snapshots `process.env["KURAKA_VAULT"]` `agents/*.md` **mtimes** before, re-stats after the confirmed apply. Genuinely the REAL vault: app gets the temp vault by **injection** (`createApp({ vaultRoot: tempVaultRoot })`, L173) and the suite never writes `KURAKA_VAULT`. Caveat below. | COVERED |
| 2.24 envelope regression | 5 deleted lines = 2 imports, 2 server-lifecycle hoists, 1 comment — no envelope edits; evolved corpus green in full gate | COVERED |

### S5c-3 (2 COVERED, 1 MISSING)

| Plan | Shipped | Status |
|---|---|---|
| 3.1 modal copy | `ConfirmApplyModal.test.tsx` L77 — new copy asserted verbatim, names BOTH effects (gold write + card mark). Grep gate re-run: `grep -rn "mark the finding as applied"` in components → **0 hits**. Diff = +9/−0: shipped as an ADDED test, not an in-place evolution — no pre-existing copy expectation existed to evolve, so this is the correct realization; no stale/parallel expectation remains | COVERED (note) |
| 3.2 suites green with one expectation change | Full gate 597+97 green (orchestrator); frontend diff is exactly the one copy test | COVERED |
| 3.3 `SMOKE-S5c.md` | `docs/process/smoke-tests/` ends at `SMOKE-S5b-2.md`; no S5c smoke doc anywhere under `docs/` | **MISSING** |

POST-plan additive block (counted, sanctioned): `confirmToken.test.ts` +62 — `ConfirmTokenVerified.attest — capability factory (S5c-1)` (5 tests: OK/INVALID/EXPIRED/SCOPE_MISMATCH/USED). This tests the NEW freeze-frozen capability class (SCHEMA-FROZEN-S5c §2), not a redesign of frozen token internals; every pre-existing block untouched (only an import extended). Not a violation of Excluded #9.

---

## 2. Green-test integrity spot-checks

| Check | Verdict | Evidence |
|---|---|---|
| (a) Negative/guard tests assert refusal AND nothing-on-disk | **PASS** | Battery rows: code + `_assertAgentsDirEmpty` per row; gate-ordering: path-still-nonexistent; target table: card byte-identical + `_expectAgentsDirUnchanged`; PATCH_MISSING (missing variant): card + agents snapshot. Exception: 2.12/2.13 blank variants skip the agents snapshot → the PARTIAL above |
| (b) Byte round-trip incl. invalid-UTF-8 byte | **PASS** | All three `GOLD_AGENT_PAYLOAD` fixtures (writeFirewall, triageActions, patchSidecar) embed a literal `0x80` byte via `Buffer.concat`; every round-trip asserts `Buffer.equals` (repo, service 2.10, e2e 2.22) |
| (c) No sibling-breakable absolute counts | **PASS** | The only absolute counts (`toHaveLength(0)`, `readdir toEqual([filename])`, line-count equality in 2.10) operate on per-test `mkdtemp` dirs / per-test fixtures created in `beforeEach` — no shared state a sibling can grow |
| (d) Real-vault guard reads the REAL vault | **PASS (caveat)** | 2.23 stats `process.env["KURAKA_VAULT"]/agents/*.md` mtimes; the temp vault reaches the app by constructor injection, and the suite never assigns `KURAKA_VAULT` (header contract, verified by grep). Caveat: if `KURAKA_VAULT` is unset or its `agents/` missing, the assertion passes **vacuously** (explicitly documented in-test; same class as the pre-existing Phase 6.8 mechanism it extends) |

## 3. Isolation-run list — title drift (4 of 8)

Verified by grep against shipped describe/it names (`vitest -t` matches test names, not comments). Not re-run (orchestrator ran the critical ones green).

| # | Pinned `-t` filter | Status | Working filter |
|---|---|---|---|
| 1 | `"writeFrameworkPatch refusal vectors"` | OK | — |
| 2 | `"TOKEN_UNVERIFIED fires first"` | OK | — |
| 3 | `"project apply leaves agents untouched"` | **DRIFT** (0 matches) | `-t "S5c-2 project apply"` |
| 4 | `"PATCH_MISSING"` | OK (matches both S5c-2 service describes) | — |
| 5 | `"gold target validation"` | **DRIFT** (shipped title hyphenates: "gold-target validation") | `-t "strict gold-target validation"` |
| 6 | `"gold write failure"` | **DRIFT** (shipped: "gold write FIRST; failure leaves…") | `-t "gold write FIRST"` |
| 7 | `"real vault untouched"` | **DRIFT** (phrase exists only in comments at L34/L717) | `-t "NEVER touch the real vault"` |
| 8 | `"TOKEN_UNVERIFIED mapping"` | OK | — |

If the 4 pinned commands were run verbatim they matched zero tests (vitest reports "no test found" and fails) — anyone re-running the plan's table should use the working filters above.

## 4. Gaps (actionable-MINOR)

1. **MISSING — 3.3 manual smoke doc.** `docs/process/smoke-tests/SMOKE-S5c.md` was a planned NEW file (S5c-3 AC7/AC8) and does not exist. Required content: temp-vault UI round-trip script (403 → modal shows NEW copy → confirm → gold bytes = sidecar bytes; real-vault checksum before/after) with the never-real-vault header, structure per `SMOKE-S5b-2.md`. Not an automated-coverage hole (plan classed it manual), but it is the Phase 6.8 smoke's script and blocks that step until authored.
2. **PARTIAL — 2.12/2.13 blank-sidecar variants** (`triageActions.test.ts` L1487, L1501) assert the sentinel + card-unchanged but omit the plan's "nothing written to agents/" half ("same assertions as 2.11"). One-line fix per test: `const agentsBefore = await _snapshotAgentsDir();` in Arrange + `await _expectAgentsDirUnchanged(agentsBefore);` in Assert. Low risk (blank collapses into the same pre-token refusal branch 2.11 fully guards), but the assertion is what makes the guard self-evident.

## 5. Exclusion scan (13 categories) — clean

No firewall blank-payload vectors (Excl. 1); no successful writes to `rules/`/`contexts/` (refusal-only, per AC7); no staleness test (Excl. 6); no meta-sidecar test (Excl. 7); no mount/fan-out test (Excl. 8); no token-internals redesign tests — the `attest` block tests the NEW frozen capability surface additively (Excl. 9, see note above); sidecars written only by test-side `fs` helpers, and 2.22 asserts sidecar bytes unchanged (Excl. 10); no new modal-flow tests (Excl. 11); no patch-preview test (Excl. 12); no S5c-3 backend tests (Excl. 13).

## 6. Count reconciliation

- Plan ~48 (architect ~55) → shipped NEW/evolved automated: S5c-1 **21** (2 gate + 14 vectors + symlink + forgery + 4 round-trip/fail + 1 AC3 — some post-freeze rows exceed the planned 20), S5c-2 repo **13**, S5c-2 service **~15** new + 3 blocks evolved, S5c-2 route **8** new (2.19×2, 2.20, 2.21×3, 2.22, 2.23) + evolved corpus, S5c-3 **1**, confirmToken attest **5** (freeze-added).
- Full gate: 597 backend + 97 frontend, exit 0 (baseline 532+96 → +65/+1, consistent with the above).

— Validation performed structurally (grep + targeted reads); no test executed by this pass.
