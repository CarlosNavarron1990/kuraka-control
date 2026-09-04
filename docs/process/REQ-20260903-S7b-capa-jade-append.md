# REQ-20260903-S7b: La pestaña Agentes muestra la capa JADE (`.append.md`) con la procedencia del ciclo que la originó, cierra los dos espías huérfanos (FU-S7-3), cablea el detector como gate, muestra el diff de un override y renderiza markdown sin HTML crudo

> S7 entregó la mitad **gold** de la pestaña Agentes (overrides del store del vault:
> copias enteras que **congelan** el agente) y aplazó la mitad **jade** (`<proyecto>/.claude/project/agents/*.append.md`:
> fragmentos aditivos que el agente carga al arrancar y que **siguen recibiendo mejoras**).
> Para `guai-home-marketplace` la gold sale vacía y la jade tiene 11 ficheros / 1.539 líneas,
> los 11 citando un RETRO o REQ `[VERIFICADO INPUT §Superficie + re-medido este run]`. El bloqueo
> del aplazamiento (SEC-3) lo cerró S7: `readTextBounded` (`boundedRead.ts:71-86`) y el precedente de
> lectura fuera del vault `registryPathProbe.ts:48-51,73` `[VERIFICADO cat]`. Esto es reuso.
> Fases 1+2 COMBINADAS (rules/17 T3). Stories en ficheros aparte (§8): A/B/C del story-refiner; **D y E
> añadidas en el gate de Fase 3 (2026-09-03) por decisión del usuario y escritas por el architect-reviewer**
> (cuerpo actualizado primero, este encabezado al final — R-ESPEJO). Cobertura R-DERIVA en §10.
> Fuente de evidencia: `docs/process/INPUT-S7b-capa-jade-append.md` (citado `[VERIFICADO INPUT §X]`,
> no re-derivado — T1.1e). Toda cita `[VERIFICADO]` sin origen la reprodujo ESTE agente en este run
> (2026-09-03). Rama: `feat/integration-s1-s9`.

## Workflow Status

Pipeline propuesto: **1+2 combinadas · 3 · 3.9 · 4 (B → C → E → A → D, secuencial, `make check` entre stories — T6) · 5 · 5.5 (acotada a A, D y E) · 6.8 · 7**

- [x] Phase 1+2: PO Analysis + Story Refinement (combinadas, T3) — ESTE DOCUMENTO + 3 stories (A/B/C) + 2 stories del gate (D/E)
- [ ] ~~Phase 2.5~~ — **SKIPPED**: los tests van embebidos por story (fixture tmp para el walk, tabla de resolución de referencias, gemelos, calibración del gate)
- [x] Phase 3: Architect Review + freeze — `docs/process/schemas/SCHEMA-FROZEN-REQ-20260903-S7b.md` (contratos §2, dominio §3, lectores §4, LOC §5, UI §6, invariantes §7, deltas §8, CAL §9, tests §10, 5.5 §11, R-DERIVA §12)
- [ ] Phase 3.9: Baseline de gates — TODOS por workspace (T7.1), sin `--no-cache` (PF-1 resuelto), sin pipes. A preservar: **741 backend · 273 frontend · seis gates en 0** `[VERIFICADO INPUT §Línea base]`. `orphan-negatives.py` = exit 1 (2 ORPHAN) es **deuda conocida**, no regresión (N5)
- [ ] Phase 4: B (gemelos) → C (gate, nace verde porque B ya limpió) → E (LayerPreview markdown) → A (4a backend, 4b frontend) → D (4a, 4b) — SECUENCIAL
- [ ] Phase 5: Code Review (scope-check contra el set autorizado de §5; §13 del review-check corre el detector sobre los tests del diff)
- [ ] Phase 5.5: Security Review — **SÍ, acotada a A, D y E** (freeze §11): A lee `<path del registry>/.claude/project/agents/` (fuera del vault, misma clase que `layerReader.ts:84-85` y `registryPathProbe.ts`); D recibe `platform`/`path` del REQUEST (contención 5 pasos); E renderiza contenido de disco de terceros (sin HTML crudo, CAL-E). B y C no añaden camino de error (LL-019) → fuera de 5.5
- [ ] ~~Phase 6.5 / 6.7~~ — **SKIPPED**: no cambia el golden path; app local
- [ ] Phase 6.8: Runtime smoke en navegador contra el vault real (§9)
- [ ] Phase 7: Final Audit

## CLARIFY (requirement-consistency-check) — GATE0

**Status: PROCEED-WITH-NOTES** (6 decisiones con default recomendado, §6; se confirman en este gate)

| # | Clase | Resultado |
|---|---|---|
| C1 | DoD / oráculo | PASS — frase-outcome §1.1; alcance = enum cerrado (5 stories: A/B/C + D/E del gate) |
| C2 | Decisión reversible sin valor | NOTA→gate — D-A2..D-A6, D-C2 llegan con default seguro |
| C3 | Traza del comportamiento actual | PASS — tab gold vivo (`AgentsTabContent.tsx:240-264`, 264 LOC `[VERIFICADO wc]`); la capa jade NO aparece en ningún tab como capa de agente |
| C4 | Trabajo ya existente | **N2** — el cuerpo de cada `.append.md` YA se sirve por `GET /projects/:name/layer/file?path=agents/<n>.append.md` (`layerReader.ts:298`, 6 pasos de contención SEC1–SEC10, auditado en S4) y se renderiza con `LayerPreview` (`LayerPreview.tsx:42-45`, props `{name, selectedRel}`, query `["layerFile", name, rel]`) `[VERIFICADO]`. El árbol de `.claude/project/` ya se lee desde `summary.path` en `projectLayer.ts:38-42` `[VERIFICADO]`. Se REUSA: A no crea un segundo lector de cuerpos |
| C5 | Asunción de forma de datos | PASS con hallazgos → **N1, N3** (medidos sobre los proyectos reales) |
| C6 | Contradicción | **N4** — el prompt pide el gate "sobre los ficheros de test del diff, no todo el árbol"; RETRO-S7 §5.3 (aprobado por el usuario) pide un gate pytest en `tests/kuraka/`, que por naturaleza es de árbol completo. Se entregan AMBOS con papeles distintos (D-C1/D-C2); confirmar en gate |
| C7 | Alcance ambiguo | PASS — "jade" = SOLO `agents/*.append.md` (INPUT §Superficie: `skills/` y `commands/` dan 0 en todos los proyectos). Ficheros NO-append en `agents/` (dbcanvas 4 agentes custom, clinica-dental `README.md` `[VERIFICADO ls]`) se IGNORAN: son agentes propios, no ajustes a un agente del framework → FU-S7b-1 |

**Notas (registradas, se procede):**

- **N1 (delta del digest — cifra viva).** INPUT tabula 4 proyectos / 31 ficheros. Medido HOY sobre las 26 rutas del registry: **5 proyectos / 36 `.append.md`** — sie-integraciones tiene 5 (194 líneas, 3 citan ciclo) `[MEDIDO ls|wc 2026-09-03 — re-medir en 3.9]`. Las cifras de los otros 4 coinciden con INPUT. 9/26 rutas muertas `[VERIFICADO test -d]`. Ninguna cifra viva entra a un AC ni a un test (instrument-calibration.md).
- **N2 (reuso, C4).** Listado + procedencia = endpoint NUEVO y ligero; cuerpo = endpoint EXISTENTE `/layer/file` + `LayerPreview`. Cero lectores de cuerpo nuevos; la nueva lectura (readdir + `readTextBounded` para extraer referencias) queda contenida en un repositorio (§5).
- **N3 (procedencia: tres estados, todos con instancia viva).** Regex sobre el cuerpo `RETRO-REQ-\d{8}[\w-]*|REQ-\d{8}[\w-]*` normalizada (sin prefijo `RETRO-`) y resuelta contra los dirnames de `<store>/cycles/`: guai-home 27 refs distintas → **19 resueltas · 7 ambiguas · 1 sin resolver** (`REQ-20260722-DD-ILG`); petsuite 11 → 8 · 3 · 0; kuraka-control 0 refs (6 ficheros sin procedencia) `[VERIFICADO grep -ohE | ls cycles]`. Instancias: `REQ-20260812` → único `REQ-20260812-media-fallback-and-replace` (resuelta); `REQ-20260901-DD-1156` → 3 dirs (ambigua) mientras `REQ-20260901-DD-1156-aviso-legal` → 1 (resuelta). La garantía de la vista es **textual + resolución por dirname**, nunca "este ciclo causó este ajuste" (D-A3). `LL-\d{3}` (clinica-dental 8 refs) se muestra como `lesson`, sin resolución.
- **N4 (dónde corre el gate, C6).** (a) Phases 4/5: el detector sobre los tests del **diff** (`git diff --name-only <baseline>..HEAD -- '*.test.ts' '*.test.tsx'`), con exit 2 = "sin objetivo" reportado como N/A, nunca como verde ni rojo. (b) `tests/kuraka/test_orphan_negatives.py`: árbol completo como suelo de regresión (7 ficheros con `vi.spyOn(`, 0,03 s `[VERIFICADO time]`), corre en 3.9 y 7. Nace verde porque B va antes (RETRO §5.3: "nunca al revés").
- **N5 (deuda conocida ≠ regresión).** `python3 .claude/project/scripts/orphan-negatives.py $(grep -rlE 'vi\.spyOn\(' … )` → exit 1, `ORPHAN boundedRead.test.ts target=fs.readFileSync neg=1 pos=0` + `ORPHAN ayllu-routes.test.ts …` `[VERIFICADO este run]`. Es el alcance de B.
- **N6 (trampa del gemelo en ayllu-routes).** El test feliz S2.39 (`ayllu-routes.test.ts:142-150`) llama ÉL MISMO a `fs.readFileSync` para calcular `expectedRaw` `[VERIFICADO sed]`: un espía instalado antes de esa línea contaría la llamada del test, no la del servidor. El gemelo se instala tras calcular `expectedRaw` y antes del `fetch` (S7b-B AC2).
- **N7 (LOC).** `routes/projects.ts` 378/400; cada ruta S7 con `withRegisteredProject` (`:40-86`) ocupa 11 líneas (`:352-362`) → 389 tras A: cabe, pero Fase 3 confirma; fallback autorizado: router hermano `routes/projectAppends.ts` montado en `index.ts:38` `[VERIFICADO]`. `AgentsTabContent.tsx` 264/300 → la sección jade es fichero NUEVO; el contenedor solo la monta. `contracts/index.ts` 359/400 → fichero nuevo `appends.ts` (criterio `cycles.ts`/`overrides.ts`).

## 1. Requirement Summary

La pestaña Agentes del detalle de proyecto muestra, además de los overrides gold, la capa jade: los
`agents/*.append.md` del proyecto registrado, uno por agente del framework, con tamaño, títulos de
sección y las referencias a ciclos (`REQ-…`/`RETRO-REQ-…`) que contiene, cada una resuelta contra los
ciclos archivados del store (resuelta / ambigua / sin resolver). El cuerpo se abre bajo demanda por el
endpoint de layer existente. Las dos capas se etiquetan con su color de gobernanza y su consecuencia
(override = congela; append = sigue recibiendo mejoras). Además se cierran los dos espías huérfanos
(FU-S7-3) y se cablea el detector como gate de diff (4/5) y de árbol (`tests/kuraka`, 3.9/7).

### 1.1 Outcome sentence (verbatim — Phase 6.8 verifica exactamente esta frase)

> Al abrir `/projects/guai-home-marketplace` y pulsar **Agentes**, veo una sección jade "Ajustes del
> proyecto" con 11 agentes; `final-auditor` muestra `RETRO-REQ-20260812` como referencia resuelta al
> ciclo `REQ-20260812-media-fallback-and-replace` y al desplegarlo veo el cuerpo del fichero; debajo,
> la sección gold dice "Este proyecto no tiene overrides". En `/projects/kuraka-control` la sección jade
> lista 6 agentes sin referencias y la cabecera sigue avisando de la rama `test/overrides-drift-badge`.
> En un proyecto con ruta muerta la sección jade dice "La ruta registrada no existe en disco".

## 2. Scope

### In Scope

- I-1 `GET /api/projects/:name/agent-appends` — readdir de `<summary.path>/.claude/project/agents/`, solo `*.append.md` con `isFile()`; lectura acotada de cada uno (`readTextBounded`); guard `isAbsolute(summary.path)` como `registryPathProbe.ts:48`.
- I-2 Contrato zod `ProjectAppendsResponse` en fichero NUEVO `packages/contracts/src/appends.ts` (re-export en `index.ts`).
- I-3 Por append: `agent` (stem), `rel_path` (`agents/<n>.append.md`, apto para `/layer/file`), `size_bytes`, `lines`, `headings` (H2, ≤ 20), `refs`, `framework_agent_exists` (stat `<vault>/agents/<n>.md`), `readable`.
- I-4 Procedencia: `refs[]` = `{ ref, kind: req|retro|lesson, first_line, occurrences, resolution: resolved|ambiguous|unresolved|not_applicable, cycle: string|null }` (D-A3). Extracción y resolución en `domain/` puro; los dirnames de `cycles/` los aporta el repositorio.
- I-5 Estado de la fuente: `state ∈ ok | no_agents_dir | path_missing | unverified` (app-owned) + `empty` (⇔ 0 entries) + `truncated` (`MAX_APPEND_ENTRIES = 200`).
- I-6 Estados de ausencia de primera clase con instancia viva: ruta muerta (9/26), proyecto sin `agents/` (adela), sin refs (kuraka-control), `framework_agent_exists=false` (MECANISMO: 36/36 mapean hoy `[VERIFICADO]`).
- I-7 UI: componente NUEVO `AppendsSection.tsx` montado por `AgentsTabContent` con query lazy `["project-appends", name]`, `staleTime: Infinity` (mismo criterio que overrides). Orden: jade primero, gold después (D-A6).
- I-8 Fila por agente: nombre (mono) · `GovernanceDot`/badge jade · líneas · chips de referencias (color por `resolution`, `title` = dirname del ciclo o motivo) · badge `warning` si `!framework_agent_exists` · `<details>` que al abrir monta `LayerPreview` con `selectedRel = rel_path` (cuerpo bajo demanda, cache compartida con el tab Project Layer).
- I-9 Cabecera de dos capas: cada sección con su etiqueta de gobernanza y su consecuencia (jade: "fragmento aditivo: el agente sigue recibiendo mejoras del framework"; gold: texto S7 intacto). Nota de fuente: "leído de `<registered_path>`" + aviso si `RegistryPathCheck.status ≠ ok` reusando la query `["registry-path", name]` (sin fetch extra).
- I-10 Copy bilingüe español-primero, WCAG 2.2 AA, teclado (`<details>` nativo), **cero acciones**.
- I-11 FU-S7-3: gemelo positivo `fs.readFileSync` en `boundedRead.test.ts` (camino sync) y en `ayllu-routes.test.ts` (camino 200), calibrado con binding roto → exactamente 1 rojo.
- I-12 Gate del detector: (a) invocación de diff para Phases 4/5 (`green-gate-reach.md` + §13, con mapeo de exit 2 → N/A); (b) `tests/kuraka/test_orphan_negatives.py` (árbol completo, con control positivo plantado y control de exit 2) en 3.9 y 7.
- I-13 **(Story D, decidida por el usuario en el gate de Fase 3)** Diff por hunks de un override `divergent`, calculado en el BACKEND (`diff@9` en `domain/`, cotas 4000/2000 líneas) y servido por `GET /api/projects/:name/overrides/diff?platform=&path=`; la fila `divergent` se despliega y muestra `+` solo en el override / `−` solo en el vault; `no_baseline`/`not_comparable` → `hunks: []` (no hay contra qué diffear). Freeze §1 D7/D8.
- I-14 **(Story E, decidida por el usuario en el gate de Fase 3)** `LayerPreview` renderiza los `.md` con `react-markdown` (+`remark-gfm`), sin HTML crudo ni `dangerouslySetInnerHTML` (seguro por construcción); no-`.md` sigue en `<pre>`. Cubre los `.append.md` y el resto del layer de una vez. Freeze §1 D6/D8.

### Out of Scope

- Agentes custom en `agents/` que no son `.append.md` (dbcanvas 4, clinica README) — **FU-S7b-1**.
- Navegar del chip de referencia al tab RETRO (requiere `onTabChange` en `AgentsTabContent`) — **FU-S7b-2**.
- Saber si el agente está MONTADO en el proyecto (`<path>/.claude/agents/<n>.md`) — **FU-S7b-3** (segunda lectura fuera del vault; hoy 36/36 existen en el vault).
- Reconciliar la copia registrada con la real (kuraka-control 6 vs 7 `[VERIFICADO ls]`) — sigue siendo **FU-S7-3-registry** (objetos git/`spawn`); la vista DECLARA qué copia lee (I-9), no reconcilia.
- "Congelado desde", acciones sobre overrides — FU-S7-1/2, sin cambio. (El diff SALE del follow-up: es I-13 / Story D.)

## 3. Table Inventory

| Table | Action | Justification | In Jira? |
|---|---|---|---|
| — | NONE | Sin BD (adr-003); `.append.md`, `cycles/` y `agents/` del vault se leen frescos por request | N/A |

## 4. Affected Endpoints

| Method | Path | Action | Auth |
|---|---|---|---|
| GET | `/api/projects/:name/agent-appends` | NUEVO — `ProjectAppendsResponse`; `200` (incl. `empty: true`), `404 NOT_FOUND`, `500 VAULT_UNREADABLE` (mapa de `withRegisteredProject`, `routes/projects.ts:40-86` `[VERIFICADO]`) | No |
| GET | `/api/projects/:name/layer/file?path=agents/<n>.append.md` | SIN CAMBIO — reusado por `LayerPreview` para el cuerpo | No |
| GET | `/api/projects/:name/registry-path` | SIN CAMBIO — reusado por la nota de fuente | No |
| GET | `/api/projects/:name/overrides/diff?platform=&path=` | NUEVO (Story D) — `OverrideDiffResponse`; `400 BAD_REQUEST` (zod) · `403 PATH_FORBIDDEN` · `404 NOT_FOUND` · `500 VAULT_UNREADABLE` · `200` (incl. `empty: true` cuando no hay hunks) | No |

## 5. Affected Services & Repositories (set autorizado — siembra el scope-check de Fase 5)

| File | Action | Story | Description |
|---|---|---|---|
| `packages/contracts/src/appends.ts` | CREATE | A | `AppendRefKind`, `AppendRefResolution`, `AppendRef`, `AgentAppend`, `AppendsState`, `ProjectAppendsResponse` |
| `packages/contracts/src/index.ts` | MODIFY | A | `export * from "./appends.js"` |
| `backend/src/domain/appends.ts` (+ test) | CREATE | A | puro: `isAppendFile`, `agentFromFile`, `extractHeadings`, `extractRefs`, `resolveRef`, `sortAppends` |
| `backend/src/repositories/appendsReader.ts` (+ test) | CREATE | A | `isAbsolute` guard, readdir `agents/`, `readTextBounded`, stat baseline del vault, `listCycleDirNames(projectDir)` |
| `backend/src/services/projectAppends.ts` (+ test) | CREATE | A | `findProjectByName` (path) + `findProjectDirByName` (store) → reader → domain |
| `backend/src/routes/projects.ts` | MODIFY | A | SOLO `export` en `withRegisteredProject` (`:40`); las rutas nuevas van al router hermano (freeze ENMIENDA-R1: 378 + A + D > 400) |
| `backend/src/routes/projectAgents.ts` (+ `backend/tests/projectAgents.test.ts`) · `index.ts` | CREATE · MODIFY | A, D | router hermano con `/agent-appends` (A) y `/overrides/diff` (D); montado en `index.ts` |
| `packages/contracts/src/overrideDiff.ts` · `index.ts` (`PATH_FORBIDDEN`) | CREATE · MODIFY | D | contrato del diff |
| `backend/src/domain/overrideDiff.ts` · `repositories/overrideDiffReader.ts` · `services/overrideDiff.ts` (+ tests) | CREATE | D | `diffTexts` + contención 5 pasos + lectura del par |
| `backend/src/repositories/overridesReader.ts` | MODIFY | D | `_hash12` → `export function hash12` |
| `backend/package.json` · `frontend/package.json` · `package-lock.json` | MODIFY | D, E | `diff@^9` · `react-markdown@^10.1`, `remark-gfm@^4` |
| `frontend/src/components/OverridesSection.tsx` (+ test) | CREATE (A) · MODIFY (D) | A, D | extracción obligatoria de la sección gold (freeze ENMIENDA-F1); D añade `<details>` en filas `divergent` |
| `frontend/src/api/overrideDiff.ts` · `components/OverrideDiffView.tsx` (+ test) | CREATE | D | fetch + vista de hunks |
| `frontend/src/components/LayerPreview.tsx` (+ test) · `theme/tokens.css` | MODIFY | E | rama `.md` con `react-markdown`; `.md-body` por tokens |
| `frontend/src/components/RegistryPathBadge.tsx` (+ test) | MODIFY | A | texto de consecuencia incluye la sección jade (freeze ENMIENDA-A2) |
| `frontend/src/api/projectAppends.ts` | CREATE | A | `fetchProjectAppends` (patrón `api/projectOverrides.ts:13-28`) |
| `frontend/src/components/AppendsSection.tsx` (+ test) | CREATE | A | sección jade (≤ 300 LOC; render ≤ 120), display-map de `resolution` exportado (LL-009) |
| `frontend/src/components/AgentsTabContent.tsx` (+ test) | MODIFY | A | monta `AppendsSection` antes de la sección gold; etiqueta de gobernanza en ambas; ≤ 300 LOC |
| `backend/src/repositories/boundedRead.test.ts` | MODIFY | B | gemelo positivo `fs.readFileSync` (camino sync) |
| `backend/tests/ayllu-routes.test.ts` | MODIFY | B | gemelo positivo `fs.readFileSync` (camino 200, tras `expectedRaw`, N6) |
| `tests/kuraka/test_orphan_negatives.py` | CREATE | C | 3 tests: árbol limpio, huérfano plantado → 1, sin objetivo → 2 |
| `.claude/project/conventions/green-gate-reach.md` · `review-checks/code-reviewer.md` §13 | MODIFY | C | invocación de diff + mapeo de exit 2; línea de 3.9 |

Prohibido en este ciclo: `writeFirewall.ts`, cualquier `spawn`/`writeFile`/`mkdir`/`rm` en ficheros nuevos, `fs.readFile` directo (CAL-A del freeze, con control positivo), `layerReader.ts` (se consume, no se toca) y `dangerouslySetInnerHTML`/`rehype-raw` en `frontend/src`. `LayerPreview.tsx` SÍ se toca (Story E) bajo la lista "qué no se rompe" del freeze §1 D6. Ninguna función existente se elimina; único rename: `_hash12` → `hash12` (D).

## 6. Decisiones — recomendación por decisión

### 6.1 Story A

- **D-A1 Fuente y filtro:** `path.join(summary.path, LAYER_ROOT_REL, "agents")` (`layerReader.ts:46` `[VERIFICADO]`); solo dirents `isFile()` cuyo nombre cumple `^[A-Za-z0-9_-]+\.append\.md$`; nombres del `readdir`, nunca del request. Symlinks fuera (ni `isFile` ni `isDirectory`, trampa S4).
- **D-A2 Cuerpo bajo demanda, no en el listado.** El listado lee cada fichero (necesario para extraer refs y H2) pero NO lo devuelve: 1.539 líneas de guai-home no viajan hasta que el usuario abre un agente; el cuerpo lo sirve `/layer/file` (N2). Divulgación progresiva = `<details>` + `LayerPreview`.
- **D-A3 Procedencia = hecho textual + resolución por dirname.** Regex anclada por token (`\bRETRO-REQ-\d{8}[\w-]*|\bREQ-\d{8}[\w-]*|\bLL-\d{3}\b`), refs deduplicadas por texto normalizado (sin `RETRO-`), `first_line` y `occurrences`. `resolveRef(ref, cycleDirs)`: 1 dir igual o con prefijo `ref + "-"` → `resolved` + `cycle`; > 1 → `ambiguous` (`cycle: null`); 0 → `unresolved`; `lesson` → `not_applicable`. La UI NUNCA dice "causado por": dice "cita el ciclo X (archivado)". Instancias vivas en N3.
- **D-A4 `headings`:** líneas `^## ` sin el prefijo, en orden, cap 20 (máximo real 12, `test-engineer.append.md` `[VERIFICADO grep -c]`). Es el resumen del ajuste sin abrir el cuerpo.
- **D-A5 Categoría cerrada:** `state`, `kind`, `resolution` son enums app-owned (LL-004); `agent`, `ref`, `cycle`, `headings` son `z.string()` (texto externo, LL-008).
- **D-A6 Orden y etiquetado:** jade PRIMERO (es la capa que el usuario buscaba y la que existe en su proyecto de referencia), gold después con su copy S7 intacto; ambas con `GovernanceBadge` y una frase de consecuencia. La nota de fuente dice de qué ruta se leyó y reusa `["registry-path", name]` para avisar de deriva (precedente `crossTabQuerySharing.test.tsx`).

### 6.2 Story B (FU-S7-3)

- **D-B1** Mismo fichero, mismo objetivo (`fs.readFileSync`, default import — pin F-2 `aylluRepository.ts:3-6`, `boundedRead.ts:22-26` `[VERIFICADO]`): `boundedRead.test.ts` gana "should call readFileSync exactly once for a file under the cap" (`toHaveBeenCalledTimes(1)`); `ayllu-routes.test.ts` gana un `toHaveBeenCalled()` en el camino 200 instalado DESPUÉS de `expectedRaw` (N6). Calibración pegada en el reporte: import roto → exactamente 1 test rojo (el gemelo), el negativo sigue verde (LL-018).

### 6.3 Story C (gate)

- **D-C1 Diff (Phases 4/5):** `git diff --name-only <baseline_3.9>..HEAD -- '*.test.ts' '*.test.tsx' | xargs python3 .claude/project/scripts/orphan-negatives.py`; sin ficheros → exit 2 → se registra `N/A (sin tests en el diff)`, nunca verde (procedencia del exit, R-CONTROL 3).
- **D-C2 Árbol (3.9 y 7):** `tests/kuraka/test_orphan_negatives.py` sobre todos los `*.test.ts(x)` con `vi.spyOn(` bajo `backend/` y `frontend/`, usando `repo_root` (`conftest.py:14-16` `[VERIFICADO]`). Calibrado dentro del módulo: test que planta un huérfano en tmp → exit 1; test sin args → exit 2. `tests/kuraka/` es tracked (`git check-ignore` → exit 1) y el mount copia sin borrar (`grep -c delete kuraka-mount.py` → 0; control positivo `kuraka-merge-project.py` → 1) `[VERIFICADO]`.

### 6.4 Story D (decidida en el gate)

- **D-D1 Backend, no navegador:** el backend ya lee ambos ficheros para el hash; devuelve hunks (`diff@9` `structuredPatch`, contexto 3), nunca los dos ficheros enteros. `domain/` puro envuelve la librería.
- **D-D2 Cotas medidas:** input ≤ 4000 líneas (suma) y output ≤ 2000 (vivo máx. 906 / 365; 3000 vs 3000 = 692 ms) → `truncated: true`, nunca bloqueo.
- **D-D3 Sin baseline, sin diff:** `no_baseline`/`not_comparable`/`identical`/`unreadable` → `200`, `hunks: []`, `empty: true`; `not_comparable` sigue sin leer el vault (S7 D1.a).
- **D-D4 Path del request contenido:** `platform` comparado con dirents; `path` por los 5 pasos de `readLayerFile` contra `<store>/overrides/<platform>`.

### 6.5 Story E (decidida en el gate)

- **D-E1 `react-markdown` sin HTML crudo:** ejecutado en el freeze — `<script>`/`<img onerror>` → texto escapado; `javascript:`/`data:` → `href=""`. Rechazado `dangerouslySetInnerHTML` (y `marked`+DOMPurify, que acaba ahí).
- **D-E2 Imágenes no se cargan** (único nodo activo del render por defecto): placeholder de texto.
- **D-E3 Solo `.md`** entra por markdown; `.py`/`.gitkeep`/`.yaml` siguen en `<pre>`.
- **D-E4 Huella medida:** +84 paquetes `react-markdown`, +18 `remark-gfm` (tablas existen en el corpus), +1 `diff`; +20,7 % del lock. Decisión y alternativa (retirar gfm) en el freeze §1 D8.

## 6bis. Dependencies

- Dependencias npm nuevas (medidas, freeze §1 D8): `diff@^9.0.0` (backend, 0 transitivas), `react-markdown@^10.1.0` (frontend, 84 transitivas), `remark-gfm@^4.0.1` (frontend, +18). `npm install` viable (PF-1 resuelto). Reuso: `readTextBounded`, `findProjectByName`/`findProjectDirByName`, `withRegisteredProject`, `readLayerFile` vía `/layer/file`, `LayerPreview`, `GovernanceBadge`/`GovernanceDot`, `Badge`, `RegistryPathCheck` query.
- Orden **B → C → E → A → D** (C nace verde solo si B ya limpió; E antes de A para que el smoke de A vea markdown; D después de A porque comparte `routes/projectAgents.ts` y `OverridesSection.tsx`).
- rules/18: no se propone extracción — `listCycleDirNames` tiene 1 consumidor (el reader de S6 lee meta+telemetría, otra necesidad); < 10 LOC.

## 7. Risk Assessment

| Risk | Impact | Mitigation |
|---|---|---|
| R1 La lectura de proyectos hereda la deriva del registry (kuraka-control 6 vs 7) y la vista parece "mentir" | Medium | I-9 declara la ruta leída y reusa el aviso de deriva; nunca reconcilia (FU) |
| R2 Refs ambiguas mostradas como resueltas (afirmación falsa de causa) | High | D-A3: tres estados con instancia viva cada uno; test de tabla con los dirnames reales de guai (`REQ-20260901-DD-1156` ×3) |
| R3 `routes/projects.ts` supera 400 LOC | Low | N7: router hermano autorizado |
| R4 `AgentsTabContent.tsx` supera 300 LOC | Medium | Sección jade en fichero propio; el contenedor cambia ≤ 20 líneas; si no cabe, extraer `OverridesSection.tsx` (autorizado en la story) |
| R5 Gate pytest nace rojo | High | B antes que C (T6 secuencial); AC de C exige `exit 0` sobre HEAD tras B |
| R6 Fichero `.append.md` > 1 MiB o FIFO plantado | Low | `readTextBounded` (throw antes del read); fila `readable:false` conservada |
| R7 El espía del gemelo cuenta la llamada del propio test (N6) | Medium | AC2 de B fija el orden de instalación; calibración pegada |
| R8 (D) Un par patológico de overrides bloquea el proceso (Myers O(ND)) | Medium | Cotas de input/output medidas (freeze CAL-D); `truncated`, nunca timeout |
| R9 (D) `path`/`platform` vienen del request (primera vez en el tab) | High | Contención 5 pasos + dirents (freeze §4.2, I-D1/I-D2); Fase 5.5 sobre D |
| R10 (E) Un `.md` de un proyecto ejecuta HTML/JS en la app | High | `react-markdown` por construcción; CAL-E; tests con payloads (I-E1..E3) |
| R11 (E) El tab Project Layer se rompe (misma `LayerPreview`) | Medium | Lista "qué no se rompe" (freeze §1 D6); 4 tests intactos + `.py` en `<pre>` |

### 7.1 Follow-ups (registrados, OUT de este ciclo)

| ID | Qué | Condición |
|---|---|---|
| FU-S7b-1 | Agentes custom (no-append) en `agents/` del proyecto | Decisión de producto: ¿son "ajustes"? |
| FU-S7b-2 | Chip de referencia → tab RETRO del mismo proyecto | `onTabChange` en `AgentsTabContent` |
| FU-S7b-3 | `mounted` por agente (`<path>/.claude/agents/<n>.md`) | 5.5 sobre segunda lectura fuera del vault |

## 8. Proposed Stories

| # | Title | Complexity | Dependencies | Fichero |
|---|---|---|---|---|
| S7b-B | FU-S7-3 — gemelos positivos para los dos espías huérfanos | S | None | `docs/process/stories/REQ-20260903-S7b-B-gemelos-huerfanos.md` |
| S7b-C | El detector de huérfanos como gate de diff (4/5) y de árbol (3.9/7) | S | S7b-B | `docs/process/stories/REQ-20260903-S7b-C-gate-detector.md` |
| S7b-E | `LayerPreview` renderiza `.md` con `react-markdown`, sin HTML crudo | S (4b) | None | `docs/process/stories/REQ-20260903-S7b-E-render-markdown.md` |
| S7b-A | La pestaña Agentes muestra la capa jade con procedencia | L (4a + 4b) | S7b-E (visual) | `docs/process/stories/REQ-20260903-S7b-A-capa-jade-procedencia.md` |
| S7b-D | La fila `divergent` muestra qué difiere (diff por hunks en el backend) | M (4a + 4b) | S7b-A | `docs/process/stories/REQ-20260903-S7b-D-diff-overrides.md` |
| S7b-F | Completa el render de markdown en los 3 sitios restantes (RETRO, PromptViewer, triage rationale) | S (4b) | S7b-E | `docs/process/stories/REQ-20260903-S7b-F-markdown-restantes.md` |

## 9. Verificación 6.8 (la corre el orquestador en navegador contra el vault real)

1. `/projects/guai-home-marketplace` → Agentes: sección jade con 11 filas; `final-auditor` con chip `RETRO-REQ-20260812` resuelto (`title` = `REQ-20260812-media-fallback-and-replace`) y chip `REQ-20260901-DD-1156` ambiguo; abrir `final-auditor` → cuerpo (270 líneas) vía `LayerPreview`; sección gold vacía debajo.
2. `/projects/kuraka-control` → 6 filas jade, 0 chips; nota "leído de `/Users/xmn/Desarrollos/kuraka-control`" + aviso de rama; gold "no tiene overrides".
3. Proyecto con `path` en `/private/tmp/kuraka-*` → sección jade `path_missing`: "La ruta registrada no existe en disco".
4. `/projects/adela` (sin `agents/`) → `no_agents_dir`: "Este proyecto no tiene ajustes de agente".
5. `curl /api/projects/guai-home-marketplace/agent-appends | jq '.entries | length'` = 11; ningún `content` en la respuesta.
6. `python3 -m pytest tests/kuraka/test_orphan_negatives.py -v` → 3 passed; el detector sobre el árbol → exit 0 "clean".
7. (D) `/projects/sie-integraciones` → Agentes → fila `agents/story-refiner.md` `divergent` → desplegar → hunks con `+`/`−` en texto y color; `curl …/overrides/diff?platform=claude&path=agents/story-refiner.md` → `comparison: divergent`, `hunks.length ≥ 1`, sin ruta absoluta en el body; `?path=../x` → 403.
8. (E) Abrir `final-auditor` en guai → el cuerpo tiene `<h2>` reales (no `<pre>`); en Project Layer, un `.py` sigue en `<pre>`; un `.md` de prueba con `<img onerror>` (fixture en test, no en disco) → 0 `<img>`.

## 10. Cobertura R-DERIVA

### 10.1 Prompt del orquestador + INPUT → este REQ

| # | Ítem de la fuente | Disposición | Evidencia |
|---|---|---|---|
| 1 | Objetivo: ajustes jade con la procedencia del ciclo | INCLUIDO | §1, I-4, D-A3 — instancia `final-auditor.append.md:52` → `REQ-20260812-…` |
| 2 | A: leer `.append.md` y mostrarlos junto a los overrides | INCLUIDO | I-1, I-7 |
| 3 | A: no confundir las dos capas (tabla semántica) | INCLUIDO | I-9, D-A6 |
| 4 | A: la UI no los presenta igual (deuda vs mejora) | INCLUIDO | I-9 (frase de consecuencia por sección) |
| 5 | A: decidir si se extrae la procedencia y con qué garantía | INCLUIDO | D-A3 (textual + dirname; tres estados con instancia viva, N3) |
| 6 | B: gemelo en `boundedRead.test.ts` (sync) | INCLUIDO | I-11, D-B1 — instancia `boundedRead.test.ts:131-138` |
| 7 | B: gemelo en `ayllu-routes.test.ts` | INCLUIDO | I-11, N6 — instancia `:168-175` |
| 8 | C: dónde se ejecuta el detector | INCLUIDO | D-C1/D-C2 (4/5 diff; 3.9/7 árbol) |
| 9 | C: sobre qué (tests del diff, no todo el árbol) | INCLUIDO con nota | D-C1 diff; D-C2 árbol como suelo — C6/N4, confirmar en gate |
| 10 | adr-003 sin BD, lectura fresca | INCLUIDO | §3; `staleTime` solo en cliente |
| 11 | Capas estrictas, domain puro | INCLUIDO | §5 (`domain/appends.ts` sin fs) |
| 12 | Solo lectura: cero write/spawn | INCLUIDO | §5 prohibidos; AC grep con control positivo |
| 13 | Toda lectura por `readTextBounded` | INCLUIDO | I-1, §5 prohibido `fs.readFile` |
| 14 | Contención: ruta del registry + `isAbsolute` | INCLUIDO | I-1, D-A1 |
| 15 | Vacío no es error (`200` + `empty: true`) | INCLUIDO | I-5, I-6 |
| 16 | PRODUCT.md bilingüe / WCAG / teclado | INCLUIDO | I-10 |
| 17 | Caps LOC (264/300, 359/400) | INCLUIDO | N7, R3, R4 |
| 18 | Trampa 1: la ruta del registry puede mentir — reconciliar o declarar | INCLUIDO | I-9 declara; reconciliar EXCLUIDO → FU-S7-3-registry (decisión S7 del usuario, REQ-S7 §2) |
| 19 | Trampa 2: 9/26 rutas muertas es estado normal | INCLUIDO | I-5 `path_missing`, §9.3 |
| 20 | Trampa 3: solo `agents/` | INCLUIDO | C7 |
| 21 | Trampa 4: ficheros grandes — cuerpo/resumen/divulgación | INCLUIDO | D-A2 (H2 como resumen + cuerpo bajo demanda) |
| 22 | PF-1 resuelto; línea base 741/273 | INCLUIDO | Workflow Status 3.9 |
| 23 | `orphan-negatives.py` exit 1 = deuda de B, no regresión | INCLUIDO | N5 |
| 24 | Forma: fichero REQ | INCLUIDO | este fichero |
| 25 | Forma: 3 stories ≤ 100 líneas, AC en tabla | INCLUIDO | §8 (las 3 del prompt: 62/48/50; D/E del gate: 61/55 — fila 29-30) |
| 26 | R-DERIVA con auditoría de filas | INCLUIDO | §10 (filas con instancia citada; MECANISMO en 10.2 I-6) |
| 27 | R-CUERPO marcas de confianza | INCLUIDO | todo el documento |
| 28 | No escribir código, no commit | INCLUIDO | solo `docs/process/` tocado |
| 29 | (gate Fase 3) D: diff en backend — contrato, algoritmo, cota, sin baseline | INCLUIDO | I-13, §6.4, Story D, freeze §1 D7 — instancia `sie-integraciones agents/story-refiner.md` (divergent, 1 hunk / 365 líneas) |
| 30 | (gate Fase 3) E: `react-markdown` sin HTML crudo; medir huella | INCLUIDO | I-14, §6.5, Story E, freeze §1 D6/D8 — payloads ejecutados |
| 31 | (gate Fase 3) Agentes propios fuera (FU-S7b-1) | EXCLUIDO (decisión del usuario, 2026-09-03) | C7 |

Conteo: 28 ítems enumerables del prompt original + 3 del gate de Fase 3 = 31 filas.

### 10.2 REQ (I-1..I-12) → stories

| # | Ítem del REQ | Disposición | Evidencia |
|---|---|---|---|
| I-1 | Endpoint + walk acotado | INCLUIDO | S7b-A AC1, AC3 |
| I-2 | Contrato `appends.ts` | INCLUIDO | S7b-A AC2 |
| I-3 | Campos por append | INCLUIDO | S7b-A AC2, AC4 |
| I-4 | Procedencia extraída y resuelta | INCLUIDO | S7b-A AC5–AC6 |
| I-5 | `state`/`empty`/`truncated` | INCLUIDO | S7b-A AC7 |
| I-6 | Estados de ausencia | INCLUIDO (`framework_agent_exists=false` = MECANISMO: 36/36 mapean; fixture en AC4; el smoke NO debe esperarlo) | S7b-A AC4, AC7 |
| I-7 | `AppendsSection` + query lazy + orden | INCLUIDO | S7b-A AC9 |
| I-8 | Fila + chips + `LayerPreview` | INCLUIDO | S7b-A AC10–AC11 |
| I-9 | Dos capas etiquetadas + nota de fuente | INCLUIDO | S7b-A AC12 |
| I-10 | Copy / a11y / cero acciones | INCLUIDO | S7b-A AC13 |
| I-11 | Gemelos FU-S7-3 | INCLUIDO | S7b-B AC1–AC3 |
| I-12 | Gate diff + árbol | INCLUIDO | S7b-C AC1–AC5 |
| I-13 | Diff de overrides | INCLUIDO | S7b-D AC1–AC10 (instancia viva: 16 `divergent` claude) |
| I-14 | Render markdown | INCLUIDO | S7b-E AC1–AC9 (instancia viva: 36 `.append.md`; payloads hostiles = MECANISMO fixture-tested, 0 en disco hoy — el smoke no debe esperarlos) |
| I-14b | Render markdown en los 3 sitios restantes | INCLUIDO | S7b-F AC1–AC7 (añadida tras el freeze por hallazgo del usuario; NO reabre contratos: `retro`, `rationale` y `raw` ya existían) |

Conteo: 14 ítems In Scope = 14 filas.

## Confidence: HIGH
