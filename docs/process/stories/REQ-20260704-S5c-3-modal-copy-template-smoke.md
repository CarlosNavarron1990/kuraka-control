# REQ-20260704-S5c-3: Confirm-surface honesty + sidecar convention + smoke doc

> Source: REQ-20260704-gold-content-apply §2 (frontend copy-only + template note),
> §8, §10.7, §13 (S5c-3). Phase 2.5 folded: AC + test expectations co-emitted.

## Description

As the operator confirming a framework apply, I want the confirm modal to honestly
state that gold content will be written onto the vault agent file (not just that a
card cell flips), so the human-confirm gate reflects the real blast radius — and I
want the sidecar convention documented where cards are authored, plus a smoke script
for the 6.8 temp-vault gold round-trip.

Three small deliverables: (1) one modal copy line + its test expectation; (2) a
"Patches" section in the vault triage template; (3) `SMOKE-S5c.md`.

## Scope

### In Scope
- `ConfirmApplyModal` subtitle copy change (ONE string) + its test expectation.
- Vault `retro-triage/_TEMPLATE.md` "Patches" convention section (doc edit).
- `docs/process/smoke-tests/SMOKE-S5c.md` (new smoke doc, existing SMOKE-S* convention).

### Out of Scope
- ANY structural/flow change to the modal or `FindingApplyControl` — the 403→modal→
  re-POST flow is CONFIRMED unchanged (G6); the mutation payload stays
  `{ finding_id, confirm_token }`.
- Any backend change (all shipped in S5c-1/S5c-2).
- A patch-preview endpoint (considered and left OUT — REQ §7; the sidecar is a local
  vault file the operator reviews directly).
- Overrides warning in the modal (REQ §12(c) — OUT, recorded as S7 follow-up).

## Authorized file set (scope fidelity — rules/17 T9)

| File | Action |
|------|--------|
| `frontend/src/components/ConfirmApplyModal.tsx` | MODIFY (copy string only) |
| `frontend/src/components/ConfirmApplyModal.test.tsx` | ALTER (the string expectation only) |
| `<vault>/retro-triage/_TEMPLATE.md` (vault: `/Users/xmn/Documents/Agentes/AgentesTrabajos/kuraka`) | MODIFY (doc — new "Patches" section) |
| `docs/process/smoke-tests/SMOKE-S5c.md` | NEW |

Implementers may NOT touch any file outside this set without flagging it first.
The REAL vault `agents/*.md` files are OFF-LIMITS (the `_TEMPLATE.md` edit is the
only real-vault write in this whole cycle, and it is a retro-triage doc, not an agent).

## Acceptance Criteria

### A. Modal copy (confirm-surface honesty)

1. [ ] **[normative]** The subtitle at `ConfirmApplyModal.tsx` line 134, currently
   exactly:

   > This will mark the finding as applied in the triage card.

   is replaced by copy that names BOTH effects of a confirmed framework apply:
   (a) the patch content is WRITTEN onto the vault `agents/<name>.md` target file,
   and (b) the finding is marked applied in the triage card. Naming the content
   write is normative; the exact wording is illustrative — recommended:

   > This will write the reviewed patch content onto the vault agent file and mark the finding as applied in the triage card.

2. [ ] **[normative]** Zero structural diff: outside that one string (and its test
   expectation), `ConfirmApplyModal.tsx` is byte-identical — in particular the
   mutationFn (lines 45–50) still sends ONLY `{ finding_id, confirm_token }`, and no
   new props/queries/fetches are introduced.
3. [ ] **[normative]** The existing string expectation in
   `ConfirmApplyModal.test.tsx` is EVOLVED IN PLACE to the new copy (no parallel
   test added, no test deleted). Grep inventory of old-copy references to evolve:
   `grep -rn "mark the finding as applied" frontend/src` → every hit updated
   (expected: the component line + its test expectation; zero hits remain afterwards).
4. [ ] All imports appear at module top — no `import` statements inside functions,
   test methods, or class bodies.

### B. Vault template convention

5. [ ] **[normative]** `<vault>/retro-triage/_TEMPLATE.md` gains a short "Patches"
   section documenting the sidecar convention. Content requirements (all must be
   stated; prose is free):
   - Path: `retro-triage/patches/<card-id>.<finding-id>.md`, flat (no subdirs), where
     `<card-id>` = the card's filename stem and `<finding-id>` = the finding's id cell.
   - The file's raw bytes are the FULL desired content of the target file (not a
     diff), byte-exact — what you put there is exactly what lands on
     `agents/<name>.md`.
   - Authored at triage time by the human/retro pipeline; the app treats it
     READ-ONLY and refuses a framework apply whose sidecar is missing or blank.
   - The finding's Target-file cell must be EXACTLY `agents/<name>.md` — undecorated:
     no surrounding annotations like `(Rule T6)`, no `rules/` or `agents/contexts/`
     paths (refused in this cut; OBS-1 lesson).
6. [ ] **[normative]** No other section of `_TEMPLATE.md` is modified (the card format
   itself is UNTOUCHED — G7/§4: the record format gains no patch field).

### C. Smoke doc (Phase 6.8)

7. [ ] **[normative]** `docs/process/smoke-tests/SMOKE-S5c.md` exists, following the
   structure of the existing `SMOKE-S5b-2.md`, and scripts the temp-vault gold
   round-trip end to end:
   1. Build a DISPOSABLE temp vault (card with a framework-routed finding targeting
      `agents/<name>.md`, the matching sidecar under `retro-triage/patches/`, and the
      target agent file) and point the app at it (`KURAKA_VAULT=<temp>`).
   2. Drive the UI: board → finding → apply → 403 mints → `ConfirmApplyModal` (verify
      the new subtitle copy names the content write) → confirm.
   3. Assert: gold bytes on the temp-vault target `agents/<name>.md` are IDENTICAL to
      the sidecar bytes; finding cell is `applied`; card frontmatter `date` and all
      untouched lines byte-preserved (LL-013).
   4. Real-vault integrity: an explicit before/after checksum step over the REAL
      vault's `agents/` (mechanism normative, exact command illustrative — e.g.
      `shasum /Users/xmn/Documents/Agentes/AgentesTrabajos/kuraka/agents/*.md` captured
      before step 1 and re-run after step 3, byte-identical output).
8. [ ] **[normative]** The smoke doc states in its header that it must NEVER be run
   with `KURAKA_VAULT` pointing at the real vault (REQ §10.7 binding guardrail).
9. [ ] **[normative]** Green = `make check` (lint + typecheck + test — LL-014); the
   full frontend + backend suites pass with only the one copy expectation changed.

## Schema Changes

N/A — no database; no store-path changes (the `_TEMPLATE.md` edit is documentation
inside an existing vault file; `SMOKE-S5c.md` is process documentation).

## API Contract

None — no route or payload change in this story.

## Files to Create/Modify

See "Authorized file set" above (same table — single source).

## Dependencies
- Depends on: REQ-20260704-S5c-2 (the copy must not promise a write that doesn't
  exist yet; the smoke doc drives the shipped pipeline).
- Blocks: nothing (last story of the S5c cut; Phase 5.5 dedicated security review and
  the Phase 6.8 smoke run follow).

## Technical Notes
- This is the S-complexity story of the cut; resist gold-plating. Notably: do NOT add
  target-file names, sidecar previews, or override warnings to the modal — the modal's
  existing contract ("confirm only if you have reviewed the finding and its target")
  plus the honest copy line is the whole v1 confirm surface (REQ §4/§12(c)).
- The `_TEMPLATE.md` edit lives in the VAULT repo (kuraka), not in kuraka-control git.
  Commit/versioning of that edit follows the vault's own flow.
- SMOKE screenshots (if captured) go to `docs/process/smoke-tests/assets/` with the
  existing `s5c-*` naming convention.
