# Green-gate reach, tree cleanliness & smoke preflight (kuraka-control)

Born from REQ-20260831-S6: three green gates (lint 0 · typecheck 0 · test 0)
with a byte-identical duplicate `frontend/src_RetroTabContent_backup.tsx` in
the tree, and a stale backend (pid launched before the cycle's route existed)
one step away from producing a false diagnosis in the browser smoke.

## 1. A green gate proves only what its reach covers — tree-clean is a LISTING

Pinned reach of this repo's gates (re-verify if configs change):
- `eslint src` — `frontend/package.json:11` → files outside `frontend/src/` are
  never linted.
- tsconfig `include: ["src", "tests"]` — `frontend/tsconfig.json:9` → a `.tsx`
  at `frontend/` root is never type-checked.

Therefore, BEFORE declaring any Phase 4/5/6 gate green, the orchestrator runs
at 0 tokens:

```
git status --porcelain    # modified AND untracked
```

and compares the FULL list against the story-authorized file set. Any extra
file (scratch, backup, generated) = **BLOCKER**: delete it or justify it in the
gate note before green. The changed-files listing — not the gates — is the
tree-clean instrument.

## 2. Smoke preflight — a listening pid is not the current code

Before any browser smoke, prove the live process serves THIS cycle's code:
`curl -s -o /dev/null -w '%{http_code}'` against a route that exists ONLY in
this cycle's diff must return 2xx. A 404 there means stale server: restart in
watch mode before opening the browser. (S6: pid 33000 predated the route and
served Express's default 404 — the smoke would have chased a nonexistent bug.)

## 3. Detector de huerfanos — dos papeles, tres exit codes que nunca se colapsan

`.claude/project/scripts/orphan-negatives.py` (RETRO-S7 F#2, calibrado en 3
direcciones — `SCHEMA-FROZEN-REQ-20260903-S7b.md` §9 CAL-B) tiene DOS papeles
en el pipeline, cada uno con su reach:

- **Diff (Phases 4/5)** — corre sobre los `*.test.ts`/`*.test.tsx` que la
  story TOCA, al cerrar cada story y en la revisión (`code-reviewer.md` §13).
  Comando unico — **nunca `xargs`**, siempre sustitucion de comando (`xargs`
  con stdin vacio sale 0 en macOS y colapsa el exit 2 del instrumento en 1 —
  medido, ver CAL-B):

  ```
  python3 .claude/project/scripts/orphan-negatives.py $(git diff --name-only <baseline_3.9>..HEAD -- '*.test.ts' '*.test.tsx'); echo "orphan-gate exit=$?"
  ```

- **Arbol completo (Phases 3.9/7)** — suelo de regresion vía
  `tests/kuraka/test_orphan_negatives.py`, parte de "todos los gates por
  workspace" (T7.1):

  ```
  python3 -m pytest tests/kuraka/ -v
  ```

Los tres exit codes del script NUNCA son intercambiables — el wrapper de gate
los distingue y lo dice en su salida:

| Exit | Significado | Veredicto del gate |
|---|---|---|
| `0` | Miro ficheros, ninguno huerfano | LIMPIO — verde |
| `1` | Miro ficheros, hallo huerfanos (`ORPHAN` en stdout) | IMPORTANT — gate FALLA |
| `2` | `INSTRUMENT-NO-TARGET` (0 ficheros — el diff no toco tests) | **N/A — nunca verde, nunca rojo** |

Un `2` leido como `0` es un falso verde (un diff sin tests de por medio
pasaria desapercibido); leido como `1` es un falso rojo que empuja a alguien
a desactivar el gate (el riesgo que esta seccion existe para evitar — un gate
que nace roto se apaga, RETRO §5.3).

## 4. Fix-run self-reports carry their own file delta and their numbers' provenance

- Every fix-run's final report includes its `git status --porcelain` output
  **verbatim** — every file touched OR created, scratch included. An unreported
  residue is a finding against the run even if later deleted.
- Every live-data number in any agent self-report carries the command that
  produced it, pasted — or the mark `[SIN VERIFICAR]`. The orchestrator treats
  an unmarked number without a command as `[SIN VERIFICAR]` and reproduces it
  before forwarding (rules/19: reenvío = afirmación; S6: "689 runs" crossed
  digest → REQ → freeze and became a frozen instrument's false literal).
