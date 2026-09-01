# Review checks — code-reviewer (kuraka-control)

Project-specific checks appended to the framework code-reviewer. Seeded by arki;
grow from retros.

## 1. Vault/fs safety (BLOCKER)
- [ ] No `fs.write*`/`rm`/`mkdir` outside `WriteFirewall`.
- [ ] No `spawn`/`exec` outside `ScriptRunner`; args passed as arrays, not shell strings.
- [ ] No reference to `sync-obsidian.sh` anywhere (C3).
- [ ] Writes hit only the allowlist (triage, agents-with-token, project-layer); no consumer `backend/`/`frontend/` path (C4).
- [ ] Every fs path passes through the path-containment resolver.

## 2. No silent failure (BLOCKER)
- [ ] Every script run surfaces exit code + stdout + stderr.
- [ ] Every read error returns a typed error envelope; nothing swallowed.
- [ ] Empty collections return an explicit empty state, not a 404/throw.

## 3. Contract integrity
- [ ] Request validated by a `packages/contracts` zod schema at the route.
- [ ] No hand-redeclared type that duplicates a contract.

## 4. Governance correctness
- [ ] Framework write (`agents/*.md`) requires the human-confirm token (RL-4).
- [ ] Apply blocked when a sibling triage card targets the same file (RL-5).
- [ ] Catalog count uses `agents/*.md` (16); budget bars only for `BUDGETS` agents (13).

## 5. Layering
- [ ] Routes don't touch fs/subprocess directly; only repositories do I/O.
- [ ] `domain/` is pure (no fs/spawn/env).

## 6. Frontend design tokens
- [ ] Every CSS custom property a component references (`var(--x)`) is defined in
      `frontend/src/theme/tokens.css` — a `var(--x, fallback)` silently relying on the
      fallback because `--x` is undefined is a token-hygiene gap (MINOR). [S3 `--radius-card`]

## 7. Filesystem walks (symlink classification) [LL-012]
- [ ] An fs-walk that classifies entries (file vs dir) resolves symlinks via explicit
      `stat`/`lstat`, NEVER via dirent type bits — on modern Node a symlink dirent reports
      `isFile()===false && isDirectory()===false`, so a two-predicate filter double-emits or
      drops it. Confirm no dirent can match both/neither classification branch. [S4 `walkLayerTree`]

## 8. Frontend type-only imports [recurrence S4+S5a]
- [ ] React types are imported by name as type-only — `import type { KeyboardEvent, ReactNode }
      from "react"` — NEVER via the `React.X` namespace (`React.KeyboardEvent`, `React.ReactNode`).
      Grep changed `.tsx`/`.ts` for `React\.[A-Z]` in type position; flag as MINOR.

## 9. Structured-doc writes preserve bytes [LL-013]
- [ ] Any code path that WRITES a structured document (frontmatter, markdown table, JSON, YAML)
      mutates via a surgical raw-line/region edit and does NOT round-trip through
      `matter.stringify` / `JSON.stringify` / `yaml.stringify` (or any serializer that re-emits the
      whole doc — they coerce/reflow untouched fields, e.g. `matter.stringify` turns a YAML date into
      a `Date` and reflows arrays). Grep the write path for `.stringify(`; a hit on the document = BLOCKER. [S5b-1 `matter.stringify`]

## 10. Calibrated instruments + merge-falsified comments [RETRO-INT]

- Every frozen grep/verification AC in the freeze ships its CAL pair
  (`conventions/instrument-calibration.md`): a pasted run that FIRES on a
  planted violation and a pasted run showing the clean state on the tree it
  gates. Missing pair, or a target tree that diverged since authoring
  (merge, large diff) without re-calibration = finding. Evidence: I-7 and
  U-2 — two dead gates frozen across two consecutive freezes, the second
  written WHILE fixing the first (e207fe5).
- On merge cycles: comments asserting cardinality or uniqueness ("the only
  file that…", "N agents") in conflicted or adjacent files are re-verified
  against the UNION tree. A merge falsifies comments that were true on each
  branch in isolation (`backend/src/routes/ayllu.ts:4` after 6f4ba83 — an
  R-CUERPO trap aimed at every future reader).

## 11) Freeze behavior claims carry their body citation (the `readSkillRaw` class)

Grep the freeze for behavior claims ("X wraps/validates/throws/handles…")
that lack a `file:start-end` citation or an explicit `[SIN VERIFICAR]` mark.
An unmarked behavior claim in the freeze is a FINDING: open the body and
verify it, or demand the mark. Evidence: S9B's freeze asserted `readSkillRaw`
wraps errors in types — it is a bare `fs.readFileSync` (raw ENOENT); the claim
survived into Phase 4 because nobody had to cite the body
(SMOKE-REQ-20260825-S9B.md section 5; rules/19 "Reenvio = afirmacion").

## 12) Sort/classify functions over free-form labels: demand a mixed-class fixture

When the diff contains any function that orders, buckets or classifies
free-form labels (phase names, version strings, status tags), check its tests
for a fixture that mixes EVERY label class observed in the real data —
numeric (`3`, `6.8`), suffixed (`4a`, `5-fix`), and hybrids together in one
input. A fixture drawn from a single class is a FINDING regardless of
coverage numbers. Evidence: S6 `telemetryStats.ts` `phaseSortKey` sent every
non-numeric label to `Infinity`, so `4a`/`4b` rendered after `6.8`; 233 tests
were green because no fixture mixed the classes (S6-SMOKE-1 — caught only by
the Phase 6.8 browser smoke).
