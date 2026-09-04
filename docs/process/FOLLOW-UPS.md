# FOLLOW-UPS — ledger de aplazamientos condicionados (kuraka-control)

Regla: `.claude/project/conventions/conditional-deferrals.md`. Cada fila lleva un
COMANDO de caducidad; el orquestador corre todos en 3.9 y al cerrar cada story;
`po-analyst` abre el ciclo leyéndolo; Fase 7 reconcilia (valor + ciclos
arrastrados). Fila que flipa → re-evaluación de alcance EN el ciclo.
Sembrado en Fase 7 de S7b (2026-09-04); valores medidos ese día.

| id | ítem | condición de desbloqueo | comando de caducidad | hoy | ciclos | estado |
|----|------|-------------------------|----------------------|-----|:---:|--------|
| FU-S7b-1 | Agentes propios de proyectos (dbcanvas, clinica-dental README) en la pestaña Agentes | Decisión de usuario: "agente nuevo" ≠ "ajuste a agente existente" (S7b gate 1+2 los dejó FUERA) | `find <vault>/projects/dbcanvas/overrides -path '*agents*' -name '*.md' \| wc -l` | 2 `[SIN VERIFICAR — el REQ contó 4; ruta del store por confirmar]` | 1 | DIFERIDO |
| FU-S7b-2 | `orphan-negatives.py` no mira mocks `vi.fn`/`vi.stubGlobal` | Story de extensión aprobada (o disposición explícita) | `grep -rlE 'vi\.fn\(' backend/src backend/tests frontend/src --include='*.test.ts' --include='*.test.tsx' \| xargs grep -L 'vi\.spyOn' \| wc -l` | 26 | 1 | DIFERIDO |
| FU-S7b-3 | Colisión `EEXIST` en `~/.npm/_cacache` (3 rondas en Fase 3, reaparece en Story E) | Gate de entorno en 3.9 (FP-2) o cache saneada | `npm cache verify >/dev/null 2>&1; echo $?` | sin correr en Fase 7 | 1 | ABIERTO — correr en 3.9 de S8 |
| FU-S7-2 | "congelado desde" no computable sin git en el store | git disponible en `<vault>/projects/` — **decisión cerrada del usuario: sigue gitignored**; la condición es OTRA fuente de fecha (`backup.yaml last_backup`) | `grep -c last_backup <vault>/projects/kuraka-control/backup.yaml` | por medir | 2 | DIFERIDO |
| FU-S9C-1 | `kind` en `AylluEdge` para `.edge.cond` | Story que toque el contrato del mapa | `grep -c "kind" packages/contracts/src/index.ts` (hoy 5 hits en el fichero; ninguno en `AylluEdge` `[SIN VERIFICAR]`) | 5 | 3 | DIFERIDO |
| FU-S9C-2 | Fila CPU/jank en el próximo smoke de /ayllu | Próximo smoke que abra /ayllu | `grep -il 'jank\|cpu' docs/process/smoke-tests/SMOKE-*.md \| wc -l` | 0 | 3 | DIFERIDO |
| FU-8a | /ayllu bajo el shell de la app | Story de shell | `grep -rl '"/ayllu"' frontend/src --include='*.tsx' \| wc -l` `[SIN VERIFICAR — ajustar al router real]` | por medir | 3 | DIFERIDO |
| LOC-GATE | `max-lines-per-function` (50 / 120 tsx) en `frontend/eslint.config.js` | Nunca nace rojo: primero bajar `ConfirmApplyModal.tsx` (267) | `grep -c max-lines-per-function frontend/eslint.config.js` | 0 | 3 | ABIERTO |
| STASH | `stash@{0} int-merge-typescript-md-wip` sin dropear | Acción de usuario: `git stash drop stash@{0}` | `git stash list \| grep -c int-merge` | 1 | 4 | **ESCALADO** (≥3 ciclos) |
| LOC-DEBT | `ConfirmApplyModal.tsx` 267 · `useCanvasView.ts` 168 (S7 ledger decía 110) · `GraphCanvas.test.tsx` 465 · `AppendsSection.tsx` 297/300 · `OverridesSection.tsx` 280/300 | Story que toque cada fichero baja su LOC o lo parte | `wc -l frontend/src/components/ConfirmApplyModal.tsx frontend/src/lib/useCanvasView.ts frontend/src/components/graph/GraphCanvas.test.tsx frontend/src/components/AppendsSection.tsx frontend/src/components/OverridesSection.tsx` | 267/168/465/297/280 | 3 | ABIERTO — AppendsSection a 3 líneas del cap |
| PROJECTS-GITIGNORE | `projects/` del vault gitignored | — | — | — | — | **CERRADO por decisión del usuario (S7b). No reabrir** |
