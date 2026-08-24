# SCHEMA-FROZEN-S5c — gold-content apply: `writeFrameworkPatch`, sidecar pipeline, dispatch flip

> **FROZEN AT 2026-07-04T00:00:00Z — NO CHANGES DURING IMPLEMENTATION**
>
> Authoritative for Phase 4 (S5c-1 → S5c-2 → S5c-3) AND the dedicated Phase 5.5
> security review. No DB in this project: this freeze covers **module contracts,
> error-code unions, ordering invariants, and the security posture** of the
> highest-blast-radius write the app performs (real vault `agents/<name>.md`).
> Any deviation requires a new architect-review cycle, not an inline edit.
>
> Extends (does NOT re-cut) `SCHEMA-FROZEN-S5b-1.md` and `SCHEMA-FROZEN-S5b-2.md`.
> Reuses verbatim: the 6-step containment pattern (S5b-1 §2), `writeTriageRecord`,
> `WRITE_CLASSES`, the confirm-token algorithm (S5b-2 §1 — mint/verify/markTokenUsed
> untouched), the RL-5 scan (S5b-2 §2), `applyTriage` steps 1–7 (S5b-2 §3), the
> route sentinel mapping (S5b-2 §5), the `ApiError` envelope.

## 0. Verification basis (GATE0 re-checked + Empirical Freeze Checklist E1–E6)

Everything below was **observed against the working tree at freeze time**, not recalled:

- **E1 — byte round-trip RUN, not reasoned** (REQ §10.3 obligation). Executed against
  real vault agent-file bytes (`agents/architect-reviewer.md`, which contains non-ASCII
  and ` ``` ` fences) plus an appended invalid-UTF-8 byte (`0x80`), CRLF, and a
  missing trailing newline:
  - Buffer end-to-end (`fs.readFile` no-encoding → `fs.writeFile(tmp, buf)` → rename):
    **byte-equal** (`Buffer.equals === true`).
  - `utf-8` **string** round-trip (the `writeTriageRecord` signature style):
    **CORRUPTS** — 10 061 bytes in, 10 063 out (invalid byte → U+FFFD replacement).
  - Consequence frozen in §1.2/§3.2: the payload is a **`Buffer` end-to-end**; a
    `content: string` parameter is a freeze violation. The round-trip test fixture
    MUST include one invalid-UTF-8 byte so a string-decode regression fails loudly.
- **E1b — WRITE_FAILED injection mechanism already exists in-tree**:
  `backend/src/repositories/writeFirewall.test.ts:468–507` already uses
  `chmod 0o555` on the target dir to force `WRITE_FAILED` (no mocks). Frozen as the
  sanctioned mechanism (§7.2).
- **Single-writer grep re-run** (role-contract rule 9): the story's AC10 command
  (`grep -rE "writeFile|rename|mkdir|rm\b|unlink" …`) returns **5 files** — false
  positives (`rm\b` matches the word "confirm…"; comments match "writeFile"). The
  corrected strict grep
  `grep -rEl "fs\.(writeFile|rename|mkdir|rm|unlink)\(" backend/src --include='*.ts' | grep -v test`
  returns **exactly `backend/src/repositories/writeFirewall.ts`** today. Frozen as the
  normative verification command (§8 row P7).
- **`writeFrameworkPatch` blast radius**: `grep -rn "writeFrameworkPatch"` matches only
  comments (`writeFirewall.ts:52`, `triageActions.ts:15,276`) — no caller exists.
- **Mint observability**: `mintConfirmToken` has exactly ONE production call site —
  `backend/src/routes/triage.ts:338` inside `handleConfirmRequired`, reachable only on
  the `CONFIRM_REQUIRED` sentinel. The service does not import `mintConfirmToken`.
  → "no token minted" is structurally provable (§7.3).
- **`listTriageDocs`** filter (`triageReader.ts:42–47`) keeps only `e.isFile()` entries
  → the new `retro-triage/patches/` subdir is invisible to the board. Confirmed.
- **Modal anchors**: `ConfirmApplyModal.tsx` line 134 carries the exact S5c-3 AC1
  string; mutationFn (lines ~45–50) sends only `{ finding_id, confirm_token }`. Confirmed.
- **E6 — LOC census at freeze** (`conventions.max_file_loc: 400`, `max_function_loc: 50`;
  precedent shows the caps do not apply to `*.test.ts`):

  | File | Now | Est. delta | Verdict |
  |---|---|---|---|
  | `repositories/writeFirewall.ts` | 171 | +~85 | ~256 — OK |
  | `services/confirmToken.ts` | 236 | +~22 (additive class) | ~258 — OK |
  | `services/triageActions.ts` | 327 | +~55 net | ~382 — OK, **tight**; helpers mandatory (§5.4) |
  | `services/triageActions.ts::applyTriage` | 50 (at cap) | any inline growth breaks cap | **helper extraction FROZEN (§5.4)** |
  | `routes/triage.ts` | **413 (already over cap)** | +~30 mapping | **extraction FROZEN (§6.3)** — lands at ~378 |
  | `packages/contracts/src/index.ts` | 255 | +3 | OK |
  | `repositories/patchSidecar.ts` | NEW | ~90 | OK |

- E2 (nullable-as-adversarial) → §3.3/§4; E3 (fail-open factories) → N/A, no mock/live
  factory on this surface; E4 (state machine / idempotent re-apply) → §5.3; E5
  (migrations) → N/A, no DB.

---

## 1. Firewall — `writeFrameworkPatch` (FROZEN — `backend/src/repositories/writeFirewall.ts`)

Binds: S5c-1 AC1–AC12. Resolves REQ §12(d)(ii).

### 1.1 Signature (FROZEN — resolves test-plan risk #1: temp-routable, hard requirement)

```ts
/** Subdirectory name inside the vault root where gold agent files live (flat). */
export const AGENTS_DIR = "agents" as const;

export async function writeFrameworkPatch(
  agentsDirAbsPath: string,          // caller builds path.join(vaultRoot, AGENTS_DIR) — same
                                     // temp-routing mechanism as writeTriageRecord's dir arg
  filename: string,                  // basename only ("backend-developer.md")
  payload: Buffer,                   // raw bytes — see §1.2; NEVER a string
  auth: ConfirmTokenVerified,        // capability — see §2; NEVER a boolean
): Promise<void>
```

*Rationale:* the explicit `agentsDirAbsPath` argument is exactly how the existing test
suite already routes `writeTriageRecord` into `mkdtemp` dirs — the 20 planned S5c-1
tests are writable with zero new plumbing. Binds S5c-1 AC1, AC12; test-plan
Testability constraint 1.

### 1.2 Byte pass-through (FROZEN — LL-013, empirically verified §0/E1)

- `payload: Buffer`; STEP 6 writes `await fs.writeFile(tmp, payload)` — **no encoding
  argument**, no `toString`, no trim, no newline normalization, no serializer.
- The S5c-2 sidecar read (§3.2) is `fs.readFile(p)` with **no encoding** → the same
  `Buffer` flows read → write untouched. No serializer exists anywhere on the path
  (verified: nothing sits between `readPatchSidecar` and `writeFrameworkPatch`).
- **Freeze-level round-trip obligation**: tests 1.4–1.7 / 2.2 / 2.10 / 2.22 assert
  `Buffer.equals` (written bytes === sidecar raw bytes), with a fixture containing
  frontmatter, ` ``` ` fences, non-ASCII, CRLF, trailing-newline variants **and one
  invalid-UTF-8 byte (e.g. `0x80`)** — the byte that empirically distinguishes the
  Buffer path from a string path (E1). Binds S5c-1 AC6; S5c-2 AC2; REQ §10.3.

### 1.3 Gate + containment order (FROZEN)

```
STEP 0a — token gate FIRST (before ANY fs call):
          if (!(auth instanceof ConfirmTokenVerified))
            → WriteFirewallError("TOKEN_UNVERIFIED", …)
STEP 0b — target binding (still before any fs call):
          if (auth.targetFile !== `${AGENTS_DIR}/${filename}`)
            → WriteFirewallError("TOKEN_UNVERIFIED", …)
STEP 1  — assertFilenamePreResolveGuards(filename)      (existing helper, reused verbatim)
STEP 2  — WRITE_CLASSES["framework_patch"].filenameRegex.test(filename)
          (read from the constant — the inert entry becomes ACTIVE; no duplicated literal)
STEP 3  — realpath(agentsDirAbsPath)  → PATH_FORBIDDEN if unresolvable
STEP 4  — candidate = join(realDir, filename)
STEP 5  — parent-equality: dirname(candidate) === realDir  (flat; contexts/ refused)
STEP 6  — atomic tmp (`filename + ".tmp"`, same dir) + rename; on fs error:
          best-effort rm(tmp) then WriteFirewallError("WRITE_FAILED", …)
```

- STEP 0b is the defense-in-depth upgrade over a bare assertion: the firewall enforces
  that **the token that was verified authorized THIS file** (the token scope
  cryptographically binds `target_file`; the capability carries it forward — §2).
  Without it, a capability minted for `agents/a.md` could write `agents/b.md` within
  the TTL, i.e. the write would still partially rest "on the service's word".
  New refusal vector (added to the S5c-1 AC7 battery): capability attested for
  `agents/a.md` + `filename = "b.md"` → `TOKEN_UNVERIFIED`, nothing on disk.
- STEPs 1–6 are the S5b-1 §2 pattern verbatim with `agents/` + `framework_patch`
  substituted (REQ §10.2 "do not re-invent"). Binds S5c-1 AC2, AC5, AC7, AC8.

### 1.4 Error-code union (FROZEN)

```ts
export type WriteFirewallCode = "PATH_FORBIDDEN" | "WRITE_FAILED" | "TOKEN_UNVERIFIED";
```

Exactly these three. `TOKEN_UNVERIFIED` = "gate refused"; `PATH_FORBIDDEN` =
"containment refused"; `WRITE_FAILED` = "fs failed". Binds S5c-1 AC3.

### 1.5 Left untouched

`writeTriageRecord` (signature, behavior, hardcoded `triage_record` read),
`TRIAGE_RECORD_DIR`, `TRIAGE_FILENAME_REGEX`, `assertFilenamePreResolveGuards`
behavior. The module header + the stale "RESERVED for next cut" comment (line ~70)
are updated to document two public write functions. Binds S5c-1 AC4, AC9.

---

## 2. The token-verified assertion — capability class (FROZEN — resolves REQ §12(d)(ii))

**Decision: capability object, NOT a plain boolean.** A `tokenVerified: true` literal
is forgeable by ANY caller typing `true` — precisely the casual future-code-path
bypass the S5b-2 reserved BLOCKER exists to prevent; grep review would be the only
defense. The capability makes honest acquisition *require* a cryptographically valid
token, and LL-014's no-`as`-cast rule plus a runtime `instanceof` check close the
type-system escape hatches.

### 2.1 Where it lives — `backend/src/services/confirmToken.ts`, ADDITIVE export

The class must be construction-private to the module that owns verification —
`confirmToken.ts` is the only possible home. Its frozen surface is untouched:
`mintConfirmToken`, `verifyConfirmToken`, `markTokenUsed`, `tokenReplayKey`,
`TokenScope`, `VerifyResult`, `CONFIRM_TOKEN_TTL_MS` all zero-diff. This is the
additive-only amendment the S5b-2 freeze permits.

```ts
/**
 * Capability proving a confirm token was verified "OK" for a specific scope.
 * The ONLY constructor call site is ConfirmTokenVerified.attest below.
 * S5c-1 (SCHEMA-FROZEN-S5c §2). Additive — the S5b-2 frozen surface is untouched.
 */
export class ConfirmTokenVerified {
  readonly targetFile: string;                    // scope.target_file, carried to the firewall (§1.3 STEP 0b)
  private constructor(targetFile: string) {
    this.targetFile = targetFile;
  }
  /** Returns a capability ONLY when verifyConfirmToken(...) === "OK"; null otherwise. */
  static attest(token: string, scope: TokenScope, now: number): ConfirmTokenVerified | null {
    return verifyConfirmToken(token, scope, now) === "OK"
      ? new ConfirmTokenVerified(scope.target_file)
      : null;
  }
}
```

- **Single-construction-site greps (Phase 5 code-reviewer, replacing the boolean-era
  grep in S5c-2 AC11):**
  - `grep -rn "new ConfirmTokenVerified" backend/src --include='*.ts'` → 1 hit, inside
    `attest` (the private constructor also enforces this at compile time).
  - `grep -rn "ConfirmTokenVerified.attest" backend/src --include='*.ts' | grep -v test`
    → 1 hit, inside the framework branch of `applyTriage` (§5.2).
- **Layering exception (FROZEN, named invariant):** `writeFirewall.ts` (repository)
  imports the class **value** from `services/confirmToken.js` — one deliberate
  repository→service edge, justified because the capability's unforgeability requires
  co-location with the verifier and a boolean alternative fails the threat model.
  Guard invariant: **`confirmToken.ts` must never import any app module** (today it
  imports only `node:crypto`) — this keeps it a leaf and makes a cycle impossible.
  Phase 5 verifies: `grep -n "^import" backend/src/services/confirmToken.ts` → only
  `node:crypto`.
- **Tests**: the `attest` factory gets an additive `describe` block in
  `confirmToken.test.ts` (valid token → instance with `targetFile === scope.target_file`;
  each non-OK verify outcome → `null`). Existing blocks untouched. S5c-1 firewall tests
  acquire capabilities honestly via a local helper:
  `mintConfirmToken(scope)` → `ConfirmTokenVerified.attest(token, scope, Date.now())`.

### 2.2 Authorized-set expansion (explicit, additive-only)

| Story | File gained | Why |
|---|---|---|
| S5c-1 | `backend/src/services/confirmToken.ts` | the capability class + `attest` factory (additive export; zero diff to existing lines) |
| S5c-1 | `backend/src/services/confirmToken.test.ts` | additive `describe` for `attest` (existing blocks untouched) |

S5c-2's AC21 ("confirmToken.ts — zero diff") is re-read as **zero diff relative to the
post-S5c-1 baseline**; likewise test-plan Excluded #9. No other story file set changes
except §6.3 below.

---

## 3. Sidecar reader (FROZEN — `backend/src/repositories/patchSidecar.ts`, NEW module)

Binds: S5c-2 AC1–AC4. The reader is its own repository module (not colocated): it has
its own containment obligation (§3.3) and its own test file, mirroring `writeFirewall`.

### 3.1 Path convention (FROZEN — REQ §4, LL-011)

`<vault>/retro-triage/patches/<card-id>.<finding-id>.md`, flat. `<card-id>` = card
filename stem (route `:id`); `<finding-id>` = the finding's id cell. No parsing is ever
done on the composed name — it is joined, guarded (§3.3), and read.

```ts
export const PATCH_SIDECAR_DIR = "patches" as const;  // under TRIAGE_RECORD_DIR

export type PatchSidecarResult =
  | { kind: "found"; payload: Buffer }     // raw bytes, untouched (§1.2)
  | { kind: "missing" }                     // ENOENT — or composed-name guard refusal (§3.3)
  | { kind: "unreadable" }                  // any other fs error; raw error never escapes
  | { kind: "blank" };                      // §3.4

export async function readPatchSidecar(
  vaultRoot: string,                        // same root the service already threads (temp-vault ready)
  cardId: string,
  findingId: string,
): Promise<PatchSidecarResult>
```

Discriminated union, app-owned (LL-008); no throw of raw fs errors (AC4); no `as` cast
needed to consume it (LL-014).

### 3.2 Read mechanism (FROZEN)

`fs.readFile(p)` with **no encoding** → `Buffer`, returned untouched. The app never
writes under `retro-triage/patches/` (read-only surface — S5c-2 AC2; test 2.22's
sidecar-bytes-unchanged assertion guards it).

### 3.3 Composed-name guards (FROZEN — E2: closes a hole the stories missed)

`findingId` comes from a **vault-authored card cell** (externally-owned, adversarial
per E2) and `cardId` reaches the service unvalidated when `applyTriage` is called
directly (the route's `:id` guard does not protect service-level callers). Without a
guard, `findingId = "/../../../etc/x"` composes a path that escapes `patches/`
(read-side traversal → arbitrary local file becomes the gold payload).

Frozen guard, BEFORE any fs call, on the composed basename
`name = cardId + "." + findingId + ".md"`:

- refuse if `name` contains `/`, `\`, `..`, NUL, or `path.basename(name) !== name`
  (the STEP-1 guard list re-applied on the read side; a shared non-exported helper or a
  local copy — either is compliant);
- parent-equality after join: `path.dirname(path.join(patchesDir, name)) === patchesDir`.

A guard refusal returns `{ kind: "missing" }` — indistinguishable from an absent
sidecar by design (the service answers the same `PATCH_MISSING` 400; no oracle).
Test rows added to `patchSidecar.test.ts`: traversal `findingId`, separator
`findingId`, NUL — each → `missing`, no fs access outside `patches/`.

### 3.4 Blank detection (FROZEN — S5c-2 AC3 mechanism)

`payload.length === 0 || payload.toString("utf-8").trim().length === 0` → `blank`.
The decode exists ONLY for this predicate; the returned `payload` is always the
original Buffer. (Empirically checked: an invalid-UTF-8 payload decodes to
replacement chars → non-blank → unaffected. §0/E1.)

---

## 4. Strict gold-target validation (FROZEN — service, REQ §6.2 / OBS-1)

Binds: S5c-2 AC5–AC6.

```ts
// triageActions.ts — module-level private helper (§5.4 extraction plan)
// Returns the validated basename, or null → caller answers "BAD_REQUEST".
function validateGoldTarget(targetFile: string): string | null {
  const prefix = AGENTS_DIR + "/";                       // imported constant (§1.1)
  if (!targetFile.startsWith(prefix)) return null;
  const basename = targetFile.slice(prefix.length);
  const rule = WRITE_CLASSES["framework_patch"];         // imported constant — no duplicated regex
  if (!rule || !rule.filenameRegex.test(basename)) return null;
  return basename;
}
```

- Accepts exactly `agents/<basename>.md` with basename per the `framework_patch`
  regex; refuses the OBS-1 decorated live cell, `rules/…`, `agents/contexts/…`
  (contains `/` in basename → regex refuses), uppercase, absolute paths, trailing
  space. The AC6 edge table stands as written.
- Runs on the framework branch only, positioned per §5.1. Failure → `"BAD_REQUEST"`
  sentinel (same 400 envelope as the frozen null-target precedent), no token minted,
  no write.

---

## 5. `applyTriage` dispatch (FROZEN — `backend/src/services/triageActions.ts`)

Binds: S5c-2 AC7–AC12. Confirms REQ §6.3 with one clarification and an E6-mandated
extraction plan.

### 5.1 Guard order (FROZEN — RL-5-first, S5b-2 envelopes byte-identical)

Existing steps 1–6 unchanged (finding_id → read → parse/find → routing → null-target →
**RL-5 scan**). New guards, framework branch only, AFTER RL-5 and BEFORE the token
branch, in this order:

```
6a. validateGoldTarget(targetFile)            → null ⇒ "BAD_REQUEST"        (no mint)
6b. readPatchSidecar(vaultRoot, id, findingId) → non-"found" ⇒ PatchMissing  (no mint)
7.  token branch (checkToken → ConfirmTokenVerified | ConfirmRequired | null)
```

*Rationale:* a sibling conflict still answers 409 with the byte-identical S5b-2
envelope (test 2.14: conflict + missing sidecar ⇒ 409, not PATCH_MISSING); no mint or
verify cost is ever paid for a malformed target or absent sidecar (REQ §4). Target
validation precedes the sidecar read because it is cheaper and its failure makes the
sidecar irrelevant.

New service sentinel (extends `ActionResult`):

```ts
export interface PatchMissing { kind: "PATCH_MISSING"; detail: { id: string; finding_id: string } }
```

(`missing` / `unreadable` / `blank` all collapse to it — S5c-2 AC9. The detail never
carries a path — SEC5/SEC10 posture.)

### 5.2 Token branch + write ordering (FROZEN — confirms REQ §6.3)

`checkToken` evolves in place: the framework branch calls
`ConfirmTokenVerified.attest(confirm_token, scope, Date.now())` (replacing its direct
`verifyConfirmToken` call — still exactly one verification per request) and returns
`ConfirmTokenVerified | ConfirmRequired | null`. Then, framework branch only:

```
W1. writeFrameworkPatch(path.join(vaultRoot, AGENTS_DIR), basename, payload, auth)
      failure → WriteFirewallError propagates (500/403 at route); card NOT
      transitioned, token NOT consumed (retryable)
W2. card transition — existing frozen setFindingCell(raw, findingId, 5, "applied")
      + writeTriageRecord (mechanics untouched; the card never claims a write
      that didn't land)
W3. markTokenUsed (framework only, post-success — existing step 9, unchanged)
W4. disk-truth re-read → 200 (existing step 10, unchanged)
```

Project branch: byte-for-byte unchanged — no token, no sidecar read, no `agents/`
access (RL-6). Binds S5c-2 AC10–AC12.

### 5.3 Crash-window + idempotency (E4 — reasoning confirmed at freeze)

Gold written, card not transitioned, process dies: retry with the SAME token (within
TTL — token unconsumed) re-runs RL-5 (self is excluded by the S5b-2 `isSelf` rule and
self's status is still not `applied` → no self-conflict), rewrites identical bytes
(full-content ⇒ idempotent), completes the transition. After TTL, the retry 403-mints
a fresh token — a re-confirm, not a stuck state. The existing "already `applied`"
no-op branch (`newText === raw` + status `applied`) now sits AFTER the gold write, so
an idempotent re-apply still re-lands identical gold bytes then no-ops the card —
correct, and distinguishes "already advanced" (200) from "never reached" (the
NOT_FOUND arm is untouched). No compensating rollback (REQ §6.3 accepted).

### 5.4 Function-cap extraction plan (FROZEN — E6 BLOCKER-avoidance)

`applyTriage` is at exactly 50 lines (the `max_function_loc` cap) **today**. The flip
MUST land as module-level private helpers, not inline:

- `validateGoldTarget(targetFile)` (§4);
- `executeFrameworkGoldWrite(vaultRoot, basename, payload, auth)` — W1 wrapper
  (§5.2), so `applyTriage` gains ≤ ~8 lines and stays under 50.

Header/fn-doc invariant delta per S5c-2 AC7 (RL-6 line kept verbatim). File lands
~382 LOC — under the 400 cap, no slack for extras.

---

## 6. Contracts + route mapping (FROZEN)

Binds: S5c-2 AC13–AC15. Resolves REQ §12(d)(iii).

### 6.1 Contracts (`packages/contracts/src/index.ts`, additive)

```ts
// ---- S5c: gold-content apply --------------------------------------------------
export const TRIAGE_ERROR_PATCH_MISSING = "PATCH_MISSING" as const;
export const TRIAGE_ERROR_TOKEN_UNVERIFIED = "TOKEN_UNVERIFIED" as const;
```

No value collision with the existing constant set (verified lines 234–255). No zod
schema change; `RetroState` stays `z.enum`, vault vocab stays `z.string()` (LL-008).

### 6.2 HTTP mapping (FROZEN)

| Condition | Status | `error.code` | Rationale |
|---|---|---|---|
| target fails §4 | **400** | `BAD_REQUEST` | same class as the frozen unrouted/null-target precedent |
| sidecar missing/unreadable/blank | **400** | `PATCH_MISSING` | request-precondition failure, distinct code so the operator knows *what* to fix; 409 stays reserved for RL-5 state conflicts (decision per §12(d)(iii)) |
| `WriteFirewallError("TOKEN_UNVERIFIED")` | **403** | `TOKEN_UNVERIFIED` | gate refusal; unreachable via HTTP by construction — the mapping exists so a regression fails loudly, not silently 500s (today an unknown firewall code would fall through `handleWriteError` to the Express 500 default) |

`PATH_FORBIDDEN`→403, `WRITE_FAILED`→500, 403 CONFIRM_REQUIRED mint payload, 409, 404,
200 — all byte-identical to S5b-2.

### 6.3 Route-layer extraction (FROZEN — resolves test-plan risk #4 AND the E6 file cap)

`routes/triage.ts` is **already 413 LOC (over the 400 cap)** and `handleWriteError`
lives in a closure — untestable for an HTTP-unreachable branch. One move solves both:

- NEW `backend/src/routes/triageApplyErrors.ts` (route layer): relocate the five
  closure-free helpers verbatim — `handleWriteError` (gains the `TOKEN_UNVERIFIED`
  arm), `sendApplyNotFound`, `sendApplyBadRequest`, `handleConfirmRequired`,
  `handleConflict` — all **exported**. They use only their parameters (verified),
  so the extraction is mechanical.
- Test 2.21 becomes a direct unit call:
  `handleWriteError(new WriteFirewallError("TOKEN_UNVERIFIED", "…"), id, res)` with a
  stub `res` — no HTTP contrivance, no module mocking. It lives in
  `routes/triage.test.ts` per the plan.
- LOC after move: `triage.ts` ≈ 378 (< 400); the new module ≈ 110.

**Authorized-set expansion (explicit):** S5c-2 gains
`backend/src/routes/triageApplyErrors.ts` (NEW). Justified: mandated by the E6 cap
(pre-existing overage + this story's delta) and by the frozen test seam; behavior is a
verbatim relocation, asserted by the unchanged-envelope regression suite (test 2.24).

---

## 7. Test mechanisms (FROZEN — the four seams the test plan deferred to this freeze)

1. **Gold-write-failure injection (risk #2): `chmod 0o555` — zero-mock, NORMATIVE.**
   Precedent already in-tree and green (`writeFirewall.test.ts:468–507` uses exactly
   this for `WRITE_FAILED`). S5c-2 test 2.15: chmod the temp vault's `agents/` to
   0o555 before the confirmed apply → `WRITE_FAILED`; assert card untransitioned +
   token unconsumed; `chmod 0o755`; retry same token → 200 (test 2.16).
   **Portability decision (risk #5):** normative for the supported platform (dev/CI is
   macOS/POSIX — same basis the shipped S5b-1 suite already stands on); NOT
   platform-guarded with skips. If Windows CI ever lands, swapping to a one-shot
   module mock is a test-only change requiring no freeze amendment (recorded here as
   the sanctioned fallback). The firewall suite's tests must run non-root (root
   ignores 0o555) — same implicit assumption the existing suite already makes.
2. **S5c-1 WRITE_FAILED (test 1.8):** same chmod technique, same cleanup hygiene
   (`finally { chmod 0o755 }`) as the existing suite — "reuse the exact technique"
   constraint is satisfiable as written.
3. **"No token minted" proof (risk #3): structural + behavioral, NO new seam.**
   Minting has exactly one production call site (route `handleConfirmRequired`,
   §0) and the service cannot mint (no import). Frozen assertion set for 2.7/2.11–2.13:
   (a) service result kind is `"PATCH_MISSING"`/`"BAD_REQUEST"` — NOT
   `"CONFIRM_REQUIRED"` (the only sentinel that triggers a mint);
   (b) route-level: the 400 envelope `detail` carries no `confirm_token`;
   (c) flow-integrity: a subsequent tokenless apply on a valid fixture still
   403-mints normally. `confirmToken.ts` needs no observation seam.
4. **TOKEN_UNVERIFIED route seam (risk #4):** exported `handleWriteError` (§6.3) —
   option "exported error-mapper" chosen; module-mocking rejected (the backend test
   corpus is mock-free; keep it that way).
5. **Fixtures:** `GOLD_AGENT_PAYLOAD` must be a `Buffer` fixture (captured real agent
   bytes + the §1.2 invalid-UTF-8 byte appended in at least one variant).
   Capability acquisition helper for S5c-1:
   `makeAuth(basename)` = `mintConfirmToken(scope)` + `ConfirmTokenVerified.attest(...)`
   with `scope.target_file = "agents/" + basename`.
6. **New vectors added by this freeze** (extend the planned batteries):
   - S5c-1 AC7 battery: capability/target mismatch → `TOKEN_UNVERIFIED` (§1.3 STEP 0b);
     `Object`-literal-shaped forgeries are unrepresentable without `as` (compile-time
     assertion comment, not a runtime test).
   - `patchSidecar.test.ts`: 3 composed-name guard rows (§3.3).
   - `confirmToken.test.ts`: additive `attest` describe (§2.1).
   Revised estimate: ~55 automated (+1 manual smoke).

---

## 8. Attack / property table (Phase 5.5 contract — "where" = enforcement point)

| # | Attack / property | Enforced at | Answer |
|---|---|---|---|
| P1 | Gold write without any token verification (service bug / future caller) | `writeFirewall.ts` STEP 0a (§1.3) | `TOKEN_UNVERIFIED`, pre-fs |
| P2 | Forged assertion (`true`, `{}`, `as`-cast literal) | type system + LL-014 no-`as` lint/review + private constructor + runtime `instanceof` (§2) | unrepresentable / refused |
| P3 | Valid capability replayed against a DIFFERENT agent file within TTL | STEP 0b target binding (§1.3) | `TOKEN_UNVERIFIED` |
| P4 | Traversal / nesting / absolute / NUL / Windows-drive / symlinked `agents/` | STEPs 1–5 (§1.3), S5c-1 AC7 battery | `PATH_FORBIDDEN`, nothing on disk |
| P5 | Byte corruption of gold content (serializer / encoding round-trip) | Buffer end-to-end (§1.2/§3.2), invalid-UTF-8 fixture byte | Buffer-equal, empirically run (E1) |
| P6 | Read-side traversal via adversarial finding-id/card-id in the composed sidecar name | `patchSidecar.ts` guards (§3.3) | `missing` → 400, no fs access outside `patches/` |
| P7 | Second fs-writer module appears | strict grep `fs\.(writeFile|rename|mkdir|rm|unlink)\(` (§0) — replaces the story's broken AC10 command | only `writeFirewall.ts` |
| P8 | Token minted/consumed on a pre-token refusal path | single mint site `routes/triage.ts:338`; W3 mark-after-success (§5.2/§7.3) | structurally impossible / asserted |
| P9 | Gold written but card claims nothing / card claims a write that failed | W1-before-W2 ordering (§5.2), crash-window idempotency (§5.3) | card never lies; retry converges |
| P10 | Project-routed apply touches `agents/` (RL-6) | project branch unchanged (§5.2); test 2.8 byte-identical `agents/`; RL-6 grep | 0 matches / byte-identical |
| P11 | Tests or smoke touch the real vault | `mkdtemp` everywhere; real-vault checksum guard (tests 2.23 / SMOKE-S5c §C) | read-only comparison only |
| P12 | Layering regression: `confirmToken.ts` grows app imports (would let the §2 exception metastasize) | Phase-5 grep `^import` in `confirmToken.ts` → `node:crypto` only | leaf preserved |

## 9. Scope boundary (what S5c must NOT do)

Unchanged from the stories, restated: no `rules/`/`contexts/`/`project_patch` writes;
no base-hash staleness mechanism (decision §12(d)(i): **OMIT in v1** — RL-5 + human
sidecar review suffice; adding a meta sidecar later is a new cut, and nothing frozen
here obstructs it); no confirmToken redesign (the §2 class is additive); no modal
structure change; no mounts (RL-6); no new env vars.

## 10. Approval

- [x] All BLOCKER-class gaps resolved inside this freeze (broken AC10 grep → §0/P7;
      string-signature corruption → §1.2; sidecar composed-name traversal → §3.3;
      E6 caps → §5.4/§6.3)
- [x] Empirical checks run (E1 round-trip, grep re-runs, LOC census) — §0
- [ ] User approval — after this, NO contract changes during implementation
