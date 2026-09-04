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

## 13) Negative spy assertions: run the orphan detector, do not argue it

For every test file in the diff, run the gate command frozen in
`conventions/green-gate-reach.md` §3 (**never `xargs`** — it collapses the
instrument's exit 2 into exit 0/1 on macOS, see CAL-B):

```
python3 .claude/project/scripts/orphan-negatives.py $(git diff --name-only <baseline_3.9>..HEAD -- '*.test.ts' '*.test.tsx'); echo "orphan-gate exit=$?"
```

and paste the output. Read the exit code by its own table, never by presence
of the word "clean": `0` = clean (green) · `1` = `ORPHAN` lines found
(IMPORTANT finding, gate FAILS) · `2` = `INSTRUMENT-NO-TARGET` (the diff
touched no test files — **N/A, never green**). An `ORPHAN` line means a
`not.toHaveBeenCalled*` on a spied module target with no positive
`toHaveBeenCalled*` twin on the same target — it cannot fail when the spy
binding is wrong (S7 F#2: `import * as fsp` vs default import — the SEC-3
"never reads an oversized file" test passed with any implementation). When
the twin is missing, ALSO check the import form of the spied module in the
test against the module under test (`grep -n "from \"node:fs" <src> <test>`):
default vs namespace vs named are different objects. Evidence:
`conventions/test-evidence-chain.md` EC-T.

## 14) A mitigation creates an error path — review that path as new surface

When the diff adds or changes a thrown error (a new `Error` subclass, a new
`throw`, a new `message` template), (a) grep the message templates for path
or filesystem variables (`grep -nE 'Error\(`|message.*\$\{(abs|full|path|dir|file)' <files>`)
and (b) grep every route that can catch it for `err.message`/`error.message`
echoed into the response body (`grep -rn 'message: err\|\.message' backend/src/routes/`).
A path in the message + a catch-all that echoes it = the mitigation leaked
what it was protecting. S7 (Fase 5.5 F#1): SEC-3's `FileTooLargeError`
carried `absPath` in its message and `/ayllu/map` echoed `err.message` into
the 500 — before the story an oversized file was simply read; after it the
vault's absolute path travelled to the client. Structural fix: the message
never carries the path (stderr does), so no per-route branch is needed.

## 15) User-visible literals and a11y attributes: table against the freeze, not against the implementation

For every `title=`, `aria-label=`, placeholder or rendered copy literal the diff
adds (`grep -nE 'title=|aria-label=|placeholder=' <diff .tsx files>`), fill:

| literal (verbatim) | freeze line (§6 copy table) | element | role / native semantics | test cites EC-L? |

- A literal with no freeze line is a **finding** (copy invented by the
  implementer) unless the story explicitly leaves copy free.
- `aria-label` on an element without a role or native semantics (`<span>`,
  `<div>`) is invisible to assistive tech — finding; the label goes on a
  `role="img"`/button/link or becomes visible text.
- Spanish first (PRODUCT.md): an English-only `title` is a finding; the
  bilingual form is `"<es> · <en>"` or the freeze's own text.
- The test asserts the freeze literal (EC-L), never `expect(el.title).toBe(<what
  the component renders>)` copied from the implementation. S7b F#2: the test
  fixed the English deviation; fixing it surfaced two more English-only
  tooltips in the same file — a missing instrument, not a slip.
