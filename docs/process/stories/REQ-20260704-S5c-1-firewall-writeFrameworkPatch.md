# REQ-20260704-S5c-1: Firewall `writeFrameworkPatch` + ACTIVE token refusal (the reserved BLOCKER)

> Source: REQ-20260704-gold-content-apply §2, §5, §10.1–10.2, §13 (S5c-1).
> Phase 2.5 folded: this story co-emits the AC + test matrix (same posture as S5b-1/S5b-2).

## Description

As the control-plane operator, I want the write firewall to expose a second public
write primitive for gold `agents/<name>.md` content that **itself refuses to write
without a verified-token assertion**, so that a gold write can never reach disk on the
service's word alone (defense in depth — the S5b-2 reserved BLOCKER, REQ §5).

Deliverable: a fully-tested, **unreachable-from-HTTP** write primitive in
`writeFirewall.ts`. No service, route, contracts, or frontend change in this story.
The `WRITE_CLASSES["framework_patch"]` entry (currently INERT — G1, "write path
RESERVED for next cut") becomes read/ACTIVE.

## Scope

### In Scope
- NEW exported `writeFrameworkPatch(...)` in `backend/src/repositories/writeFirewall.ts`.
- NEW distinct `WriteFirewallError` code `TOKEN_UNVERIFIED` (REQ §5).
- 6-step containment pattern of `writeTriageRecord` re-instantiated over `<vault>/agents/`
  (flat, parent-equality).
- Refusal-vector + byte-round-trip unit tests against temp directories.

### Out of Scope
- Sidecar resolution/read, `applyTriage` dispatch, route mapping, contracts constants
  (all S5c-2). Blank-payload refusal is S5c-2's **pre-token service guard**, not a
  firewall obligation (the firewall MAY additionally refuse blank bytes if the Phase-3
  freeze says so — do not implement it here unprompted).
- `rules/`, `agents/contexts/**`, `project_patch` targets (REQ §2 Out).
- Any change to `writeTriageRecord`, `confirmToken.ts`, or any route/service file.

## Authorized file set (scope fidelity — rules/17 T9)

| File | Action |
|------|--------|
| `backend/src/repositories/writeFirewall.ts` | MODIFY |
| `backend/src/repositories/writeFirewall.test.ts` | ALTER (add suites) |

Implementers may NOT touch any file outside this set without flagging it first.

## Acceptance Criteria

1. [ ] **[normative]** `writeFirewall.ts` exports a new async function `writeFrameworkPatch`
   that accepts (at minimum): the target basename, the full payload bytes, and a
   **verified-token assertion argument**. The exact assertion shape (plain boolean per
   the RETRO's own example vs a capability object) is frozen in Phase 3 per
   REQ §12(d)(ii) — this AC binds the BEHAVIOR (ACs 2–3), not one signature.
2. [ ] **[normative]** Token refusal fires FIRST — before ANY fs call (no read, no
   `realpath`, no mkdir, no tmp file): when the assertion is absent/falsy,
   `writeFrameworkPatch` throws `WriteFirewallError` with the NEW code
   `TOKEN_UNVERIFIED` and nothing is created/modified on disk. A test proves ordering
   by passing a fully VALID basename + payload with the assertion absent/false and
   asserting `TOKEN_UNVERIFIED` (not `PATH_FORBIDDEN`) and an untouched target dir.
   Binding shape (refusal-first ordering + code name normative; parameter name
   illustrative pending Phase-3 freeze):

   ```ts
   export async function writeFrameworkPatch(/* signature frozen in Phase 3 */): Promise<void> {
     if (tokenVerified !== true) {
       // FIRST statement — gate before ANY fs call (REQ §5, S5b-2 RETRO §7 BLOCKER)
       throw new WriteFirewallError(
         "TOKEN_UNVERIFIED",
         "framework_patch write requires a verified confirm token"
       );
     }
     // ... 6-step containment, identical pattern to writeTriageRecord ...
   }
   ```

3. [ ] **[normative]** The `WriteFirewallCode` union (currently
   `"PATH_FORBIDDEN" | "WRITE_FAILED"`, `writeFirewall.ts` line 31) is extended to
   exactly:

   ```ts
   export type WriteFirewallCode = "PATH_FORBIDDEN" | "WRITE_FAILED" | "TOKEN_UNVERIFIED";
   ```

   so tests (and S5c-2's route mapping) can distinguish "gate refused" from
   "containment refused" from "fs failed".
4. [ ] **[normative]** `writeFrameworkPatch` reads its filename rule from
   `WRITE_CLASSES["framework_patch"].filenameRegex` (the constant — no duplicated
   regex literal), making the inert entry ACTIVE. The stale comment "write path
   RESERVED for next cut" (near line 56) is updated; the module header comment now
   documents TWO public write functions.
5. [ ] **[normative]** The 6-step containment pattern of `writeTriageRecord` is
   re-instantiated over `<vault>/agents/`: pre-resolve guards (same guard list:
   empty, path separator, `..` traversal, NUL byte, absolute path, Windows drive
   prefix, hidden separator) → `framework_patch.filenameRegex` → realpath of the
   agents dir → candidate join → **parent-equality (flat: the written file's parent
   must equal the resolved agents dir — any nesting refused)** → atomic
   tmp-file + rename in the same directory. All refusals throw
   `WriteFirewallError("PATH_FORBIDDEN", ...)` with NO write.
6. [ ] **[normative]** Byte pass-through (LL-013, REQ §10.3): the payload bytes are
   written EXACTLY as received — no `matter.stringify`, no `JSON.stringify`, no
   `yaml.stringify`, no trim, no newline normalization, no encoding round-trip that
   could alter bytes. Test: write a payload containing frontmatter, ` ``` ` fences,
   trailing newline variations, and non-ASCII; assert
   `readFileSync(target)` equals the payload byte-for-byte (Buffer equality).
7. [ ] **[normative]** Refusal-vector test battery — each row asserts the thrown code
   AND that nothing exists on disk afterwards (no target, no tmp remnant):

   | Vector | Expected | Tag |
   |---|---|---|
   | assertion absent | `TOKEN_UNVERIFIED` | [normative] |
   | assertion `false` | `TOKEN_UNVERIFIED` | [normative] |
   | `../escape.md` | `PATH_FORBIDDEN` | [normative] |
   | `sub/dir.md` (separator) | `PATH_FORBIDDEN` | [normative] |
   | `contexts/x.md` (nesting — flat by design) | `PATH_FORBIDDEN` | [normative] |
   | `/etc/x.md` (absolute) | `PATH_FORBIDDEN` | [normative] |
   | `x.md` (NUL) | `PATH_FORBIDDEN` | [normative] |
   | `C:\x.md` (Windows drive — SEC2 precedent) | `PATH_FORBIDDEN` | [normative] |
   | `Backend-Developer.md` (uppercase, regex) | `PATH_FORBIDDEN` | [normative] |
   | `_TEMPLATE.md` (uppercase `_TEMPLATE`-style, regex) | `PATH_FORBIDDEN` | [normative] |
   | `foo` (no `.md` extension, regex) | `PATH_FORBIDDEN` | [normative] |
   | `""` (empty filename) | `PATH_FORBIDDEN` | [normative] |
   | agents dir replaced by a symlink pointing outside the vault | `PATH_FORBIDDEN` (parent-equality after realpath) | [normative] |
   | `x%2F..%2Fescape.md` (encoded separator survives as literal, regex refuses `%`) | `PATH_FORBIDDEN` | [illustrative] |

8. [ ] **[normative]** Happy path: valid flat basename matching the regex + true
   assertion → file exists with `readBack === payload` bytes, write was atomic
   (tmp+rename), and NO `*.tmp*` (or whatever tmp naming the `writeTriageRecord`
   pattern uses) remnant remains in `agents/` after success. On a simulated fs
   failure (e.g. rename fails), `WriteFirewallError("WRITE_FAILED", ...)` is thrown
   and the tmp file is cleaned up (same failure hygiene as `writeTriageRecord`).
9. [ ] **[normative]** Left untouched: `writeTriageRecord`'s signature, behavior, its
   hardcoded `WRITE_CLASSES["triage_record"]` read, `TRIAGE_RECORD_DIR`, and
   `TRIAGE_FILENAME_REGEX` are all unchanged; every pre-existing test in
   `writeFirewall.test.ts` passes WITHOUT modification.
10. [ ] **[normative]** Single-writer invariant holds: `writeFirewall.ts` remains the
    ONLY production module calling fs write/rename/mkdir/rm. Verification grep (run
    by reviewer):
    `grep -rE "writeFile|rename|mkdir|rm\b|unlink" backend/src --include='*.ts' -l | grep -v test` → only `repositories/writeFirewall.ts`.
11. [ ] **[normative]** Unreachable-from-HTTP: no service/route file changes;
    `grep -rn "writeFrameworkPatch" backend/src frontend/src packages --include='*.ts*'`
    matches ONLY `writeFirewall.ts` and `writeFirewall.test.ts`.
12. [ ] **[normative]** All tests run against disposable temp directories (`mkdtemp`)
    — the REAL vault `agents/*.md` is never read from or written to by this suite
    (REQ §10.7).
13. [ ] All imports appear at module top — no `import` statements inside functions,
    test methods, or class bodies.
14. [ ] **[normative]** Green = `make check` (lint + typecheck + test — LL-014).

## Schema Changes

N/A — no database (`orm: none`; the vault filesystem is the store). Store paths touched:

| Store path | Action | Writer |
|---|---|---|
| `<temp-vault>/agents/<name>.md` (tests only) | WRITE (new primitive) | `writeFrameworkPatch` ONLY |

The REAL vault `agents/*.md` is NOT touched by this story (no caller exists yet).

## API Contract

None — no route change in this story (the primitive is unreachable from HTTP by design).

## Files to Create/Modify

| File | Action | Description |
|------|--------|-------------|
| `backend/src/repositories/writeFirewall.ts` | MODIFY | New `writeFrameworkPatch`, `TOKEN_UNVERIFIED` code, ACTIVE `framework_patch` class, updated header/RESERVED comments |
| `backend/src/repositories/writeFirewall.test.ts` | ALTER | New describe block(s): token-refusal ordering, refusal vectors, byte round-trip, atomicity, single-writer/left-untouched assertions |

## Dependencies
- Depends on: none (S5b-1/S5b-2 shipped; `framework_patch` entry already declared — REQ §10.2).
- Blocks: REQ-20260704-S5c-2 (the service dispatch flip calls this function).

## Technical Notes
- REQ §10.2 is binding: **reuse the S5b-1/S5b-2 write template, do NOT re-invent it.**
  The containment steps should read line-for-line like `writeTriageRecord` with only
  the directory (`agents/` vs `retro-triage/`) and class (`framework_patch` vs
  `triage_record`) swapped, plus the token gate prepended.
- Import-path hint (verified against the colocated pattern of
  `backend/src/repositories/writeFirewall.test.ts`, which already imports from
  `"./writeFirewall"` — keep the same relative import for the new symbols).
- Phase 5.5 will replay the refusal table adversarially; write the vectors as
  data-driven cases so 5.5 can extend the table cheaply.
