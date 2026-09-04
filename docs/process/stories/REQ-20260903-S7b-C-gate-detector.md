# REQ-20260903-S7b-C: El detector de huérfanos como gate — diff en Phases 4/5, árbol en 3.9/7

> Fuente: `REQ-20260903-S7b-capa-jade-append.md` §6.3 (D-C1, D-C2), I-12, N4; RETRO-S7 §5.1/§5.3; LL-006/LL-018.
> Instrumento existente: `.claude/project/scripts/orphan-negatives.py` (calibrado 3 direcciones:
> sin args → exit 2 `INSTRUMENT-NO-TARGET`; limpio → 0; huérfano → 1 `[VERIFICADO cat + run]`).
> Requiere S7b-B: un gate que nace rojo se desactiva (RETRO §5.3).

## Description

Como orquestador, quiero que la clase "aserción negativa huérfana" no vuelva a colarse: el detector
corre sobre los ficheros de test del **diff** al cerrar cada story (Phase 4) y en la revisión
(Phase 5, §13 ya lo pide), y sobre el **árbol completo** como suelo de regresión en 3.9 y 7 desde
`tests/kuraka/` (7 ficheros con `vi.spyOn(`, 0,03 s `[VERIFICADO]`). El exit 2 (sin objetivo) se
reporta como N/A, nunca como verde: procedencia del exit code (rules/19 R-CONTROL 3).

## Acceptance Criteria

| # | Criterio | Verificación |
|---|---|---|
| AC1 | `tests/kuraka/test_orphan_negatives.py` NUEVO, AAA, nombres `test_should_…`: `test_should_pair_negative_spy_assertions_with_a_positive_twin` — recolecta `**/*.test.ts(x)` bajo `repo_root/backend` y `repo_root/frontend` (excluye `node_modules`) que contengan `vi.spyOn(`, ejecuta el script vía `subprocess.run([sys.executable, script, *files])` y asserta `returncode == 0` mostrando stdout en el fallo; 0 ficheros → `pytest.skip` (nunca pass) | `python3 -m pytest tests/kuraka/test_orphan_negatives.py -v` → passed sobre HEAD tras S7b-B |
| AC2 | Control positivo dentro del módulo: `test_should_flag_a_planted_orphan` escribe en `tmp_path` un `*.test.ts` con `const spy = vi.spyOn(fs, "readFileSync")` + solo `expect(spy).not.toHaveBeenCalled()` → `returncode == 1` y `ORPHAN` en stdout | passed |
| AC3 | Control del instrumento: `test_should_exit_2_when_given_no_targets` → sin args `returncode == 2`, `INSTRUMENT-NO-TARGET` en stderr | passed |
| AC4 | Gate de diff documentado como comando único en `.claude/project/conventions/green-gate-reach.md` (sección nueva "Detector de huérfanos") y referenciado desde `review-checks/code-reviewer.md` §13: `git diff --name-only <baseline_3.9>..HEAD -- '*.test.ts' '*.test.tsx' \| xargs python3 .claude/project/scripts/orphan-negatives.py; echo $?` con la tabla de veredictos: 0 = limpio · 1 = IMPORTANT (huérfano) · 2 = `N/A (sin tests en el diff)` — nunca verde. El Phase-4 developer lo pega antes de declarar green (EC-T) | `grep -c 'orphan-negatives' green-gate-reach.md` ≥ 1; `grep -c 'exit 2\|N/A' review-checks/code-reviewer.md` ≥ 1 |
| AC5 | Línea de 3.9/7 en `green-gate-reach.md`: `python3 -m pytest tests/kuraka/ -v` pasa a formar parte de "todos los gates por workspace" (T7.1) con su exit registrado; hoy la suite existente no lo incluye (`grep -c pytest green-gate-reach.md` → 0 `[VERIFICADO]`) | grep tras el cambio ≥ 1 |
| AC6 | No se toca `orphan-negatives.py`, ningún `*.test.ts`, ni `backend/`/`frontend/`; el fichero pytest no tiene efectos secundarios en el repo (solo `tmp_path`); sobrevive al mount (`tests/kuraka/` tracked, mount sin `delete` — REQ D-C2) | `git diff --stat` = 3 ficheros |

## API Contract

Sin cambio.

## Files to Create/Modify

| File | Action | Description |
|---|---|---|
| `tests/kuraka/test_orphan_negatives.py` | CREATE | 3 tests (árbol limpio, plantado → 1, sin objetivo → 2) |
| `.claude/project/conventions/green-gate-reach.md` | MODIFY | comando de diff + tabla de exits + pytest en 3.9/7 |
| `.claude/project/review-checks/code-reviewer.md` | MODIFY | §13 cita el comando y el mapeo de exit 2 |

## Dependencies

S7b-B (el árbol debe estar limpio antes de añadir el test — nunca al revés).

## Technical Notes

- `conftest.py:14-16` da `repo_root` (`parents[2]` de `tests/kuraka/`); no depende de `claude_dir`, así que el test corre en cualquier mount.
- El diff se mide contra el baseline de 3.9 (`git rev-parse HEAD` al abrir el ciclo), no contra `main`.
- Exit 2 ≠ exit 1 a propósito (script `:12-17`): 1 es veredicto, 2 es instrumento sin objetivo. El wrapper de gate NO los colapsa.
- Si el usuario confirma en GATE0 que NO quiere el suelo de árbol (C6/N4), AC1–AC3 se retiran y la story queda en AC4–AC6 (S).

## Confidence: HIGH
