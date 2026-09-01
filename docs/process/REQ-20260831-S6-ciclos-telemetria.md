# REQ-20260831-S6: Los tabs RETRO y Telemetría muestran la historia real del proyecto

> El usuario entra al detalle de `guai-home-marketplace` y "no ve el avance, retros
> ni nada": el proyecto tiene **62 ciclos archivados** en el vault y los tabs RETRO
> y Telemetría son literalmente inertes — **nunca se implementaron**
> (`ProjectDetailShell.tsx:21` `INERT_TAB_LABELS`, `:87-102` render sin onClick
> [VERIFICADO este run]). Este ciclo entrega ambos tabs, backend incluido: hoy
> **ningún endpoint sirve `cycles/`** (§GATE0 C4). El tab Agentes queda FUERA
> (decisión del usuario).
> Fase 1+2 COMBINADAS (rules/17 T3). Stories embebidas en §8. Tabla de cobertura
> R-DERIVA (rules/19) en §10 — una fila por elemento enumerable del digest §A–§F.
> Fuente de evidencia: `docs/process/DIGEST-S6-ciclos-telemetria.md`. Toda cita
> `[VERIFICADO]` sin origen fue reproducida por ESTE agente este run; las cifras
> del digest se citan como `[VERIFICADO digest §X]` (T1.1e — no se re-derivan).
> Rama de trabajo: `feat/integration-s1-s9`.

## Workflow Status

Pipeline propuesto: **1+2 combinadas · 3 · 3.9 · 4a · 4b · 5 · 6.8 · 7**

- [x] Phase 1+2: PO Analysis + Story Refinement (combinadas, T3) — ESTE DOCUMENTO
- [ ] ~~Phase 2.5: Test Planning~~ — **SKIPPED**: los tests van embebidos en cada story (tolerancia de contrato, degradación por ciclo, agregación pura, estados vacíos); no hay plan transversal nuevo que justifique un agente aparte
- [ ] Phase 3: Architect Review + freeze — **SÍ va**: congela el contrato zod (§6.2), la forma del endpoint (§6.1), el mecanismo de resolución `:name`→dir SIN interpolación (§6.5), el orden/degradación por ciclo y el render de campos ausentes (§6.2/§6.3)
- [ ] Phase 3.9: Baseline de gates — orquestador, TODOS los gates por workspace (T7.1), `--no-cache` (PF-1), nunca pipeados
- [ ] Phase 4a: Backend (Story A)
- [ ] Phase 4b: Frontend (Stories B → C, secuenciales tras A)
- [ ] Phase 5: Code Review (scope-check contra el set autorizado de §5)
- [ ] ~~Phase 5.5: Security Review~~ — **SKIPPED**: endpoint 100% read-only, cero writes/spawn (WriteFirewall/ScriptRunner intactos), y el diseño elimina la interpolación de `:name` en paths (§6.5) — la superficie de ataque que justificaría 5.5 se elimina por construcción; Phase 5 verifica los ACs de contención igual
- [ ] ~~Phase 6.5: E2E~~ — **SKIPPED**: no cambia el golden path (login no existe, navegación intacta); el smoke 6.8 en navegador cubre el flujo del tab
- [ ] ~~Phase 6.7: Deploy verify~~ — **SKIPPED**: app local, sin deploy (v1 = localhost)
- [ ] Phase 6.8: Runtime smoke en navegador (contra el vault real)
- [ ] Phase 7: Final Audit

## CLARIFY (requirement-consistency-check) — GATE0

**Status: PROCEED-WITH-NOTES**

| # | Clase | Resultado |
|---|---|---|
| C1 | DoD / oráculo de aceptación | PASS — la frase-outcome de §1.1 es el oráculo; el alcance es un enum cerrado (2 tabs) |
| C2 | Decisión reversible sin valor | NOTA→gate — D1 ya la decidió el usuario (cargar todo en una lectura, digest §D); D2–D5 llegan como recomendaciones con default seguro (§6) y se confirman en este gate |
| C3 | Traza del comportamiento actual | PASS — verificado este run: los tabs RETRO/Telemetría/Agentes se renderizan como `<div>` inertes sin handler (`ProjectDetailShell.tsx:87-102`), `ActiveTab = "config" \| "layer"` (`:14`); el patrón lazy-fetch por tab ya existe (`LayerTabContent`, `:227-229`) |
| C4 | Trabajo ya existente | PASS — `grep -rn "cycles" backend/src frontend/src packages/contracts/src` (sin tests) → solo 2 comentarios de prosa (`backend/src/index.ts:5`, `frontend/src/App.tsx:50`), cero código; control positivo: mismo patrón vs el digest → 2 hits (regla 19 R-CONTROL). Falta backend Y frontend |
| C5 | Asunción de forma de datos | PASS — la forma se midió sobre el vault real (digest §C, 187 ciclos / 992 runs) y ESTE run abrió instancias vivas de cada opcionalidad (ver §10, filas 9–14). **Hallazgo nuevo de este run** → N1 |
| C6 | Contradicción | PASS — cargar 2,19 MB en una lectura podría chocar con instinto de performance, pero `adr-003` (el vault es el store, lectura fresca por request) + la medición (54 ms) lo resuelven a favor de una lectura; no hay regla del proyecto en contra |
| C7 | Alcance ambiguo | PASS — "los tabs RETRO y Telemetría" queda acotado por la tabla §10; Agentes / limpiar registro / estados vacíos de Config-Layer explícitamente FUERA (§2) |

**Notas (registradas, se procede):**

- **N1 (`verdict` es prosa libre, no enum)** — verificado este run sobre los 62
  meta.yaml de guai-home-marketplace: `verdict: ""` en 36/62, `"HIGH"` en 20, y el
  resto son fragmentos largos de prosa arrastrados por el backup (p. ej.
  `verdict: "run \`detect-patterns\` now.** It is not optional…"`). El contrato lo
  modela como `z.string()` libre; la UI muestra **solo la primera línea truncada**
  y `""` → "Sin veredicto". Ningún código hace `enum(verdict)`.
- **N2 (cifra del prompt re-medida)** — el prompt decía "16 de 26 proyectos sin
  historia"; medido este run: **15 de 26** registrados no tienen `cycles/`
  (instancia viva: `<vault>/projects/parplus/` — registry.md sin `cycles/`). Se usa
  la cifra medida; ambas confirman que el estado vacío es primera clase (D4).
- **N3 (claves desconocidas en telemetry)** — instancias vivas con claves fuera
  del contrato: top-level `alembic_head_at_start`, run-level `gate0`, `note`
  (`REQ-20260602-perito-informe-persistence-telemetry.json` [VERIFICADO]). El
  parse zod las **descarta en silencio** (strip por defecto), nunca rechaza.

## 1. Requirement Summary

El avance de un proyecto no vive en su config: vive en sus ciclos archivados en
`<vault>/projects/<slug>/cycles/<REQ>/` (meta.yaml + RETRO + telemetría), y hoy la
app no los sirve ni los muestra — los tabs RETRO y Telemetría del detalle de
proyecto son inertes desde S2. Este ciclo añade `GET /api/projects/:name/cycles`
(una sola lectura con todo, decisión del usuario) y activa ambos tabs: RETRO como
lista de ciclos con veredicto y cuerpo expandible; Telemetría como agregados y
budget bars por fase sobre los runs (build order S6: *"parse `*-telemetry.json`,
budget bars"*).

### 1.1 Outcome sentence (verbatim — Phase 6.8 verifica exactamente esta frase)

> **Cuando este ciclo cierre, el usuario abre `guai-home-marketplace`, pulsa RETRO
> y ve sus 62 ciclos del más nuevo al más viejo con fecha y veredicto, expande uno
> y lee el RETRO completo; pulsa Telemetría y ve cuántos runs y tokens gastó cada
> ciclo con barras por fase coloreadas según el presupuesto; y en un proyecto sin
> historia ambos tabs dicen, en español primero, que no hay ciclos archivados —
> sin error.**

## 2. Scope

### In Scope

1. **Contrato**: schemas zod `CycleRun` / `CycleTelemetry` / `Cycle` /
   `ProjectCyclesResponse` en `packages/contracts`, tolerantes a TODA la
   opcionalidad medida (§6.2).
2. **Backend**: `GET /api/projects/:name/cycles` — repositorio de lectura
   (`cyclesReader`), curación pura (`domain/cycles`), servicio y ruta dentro de
   `createProjectsRouter` (§6.1); degradación por ciclo, nunca por respuesta;
   `empty: true` con colección vacía (§6.4); resolución `:name`→dir sin
   interpolación (§6.5).
3. **Tab RETRO**: lista de ciclos (req, fecha, veredicto 1ª línea, indicador de
   telemetría), cuerpo del RETRO expandible en la misma carga (§6.3).
4. **Tab Telemetría**: resumen (ciclos con telemetría, runs, tokens, % budget_ok)
   + budget bars de tokens por fase del ciclo seleccionado, con agregación en
   helper puro (`lib/telemetryStats.ts`) (§6.3).
5. Activación de ambos tabs en `ProjectDetailShell` (Agentes sigue inerte).
6. Tests de todo lo anterior con fixtures propias — **ningún conteo del vault
   real** (62/187/689/26) fijado en aserciones.

### Out of Scope

- **Tab Agentes** — decisión del usuario; sigue en `INERT_TAB_LABELS`.
- **Limpiar el registro** (9 entradas con path muerto, digest §B).
- **Estados vacíos de Config/Layer** (digest §F).
- **Índice + invalidación por watcher** — palanca futura explícitamente NO
  construida; `adr-003` la deja anotada (digest §D).
- **Render markdown del RETRO** — v1 muestra texto plano preformateado; el render
  rico es FU-S6-1 (§7.1).
- **Escrituras / spawn**: cero. `WriteFirewall` y `ScriptRunner` no se tocan.

## 3. Table Inventory

N/A — sin base de datos (`adr-003`: el vault + filesystem ES el store). Sin cambios.

## 4. Affected Endpoints

| Method | Path | Action | Auth |
|--------|------|--------|------|
| GET | `/api/projects/:name/cycles` | CREATE — todos los ciclos del proyecto en una lectura (meta + cuerpo RETRO + telemetría) | N/A (app local single-user, como el resto) |

Los endpoints existentes (`/projects`, `/projects/:name`, `…/layer`, `…/layer/file`,
`/ayllu/*`, `/triage`) no cambian en ruta, método ni payload.

## 5. Affected Services & Repositories (set autorizado — siembra el scope-check de Phase 5)

| Archivo | Acción | Story | Por qué |
|---|---|---|---|
| `packages/contracts/src/index.ts` | MODIFY | A | schemas `CycleRun`/`CycleTelemetry`/`Cycle`/`ProjectCyclesResponse` (§6.2). Hoy 349 LOC [VERIFICADO `wc -l`]; +~45 ≈ 394 < cap 400 (R4) |
| `backend/src/repositories/projectRegistry.ts` | MODIFY | A | nuevo export `findProjectDirByName(name, {vaultRoot})` → path absoluto del dir del proyecto o null, reusando el walk existente (§6.5); `listProjects` intacto |
| `backend/src/repositories/cyclesReader.ts` (+`.test.ts`) | CREATE | A | lee `<projectDir>/cycles/*/` vía readdir (dirents, symlinks excluidos), parsea meta.yaml/RETRO/telemetry con degradación por ciclo; nunca throw por ciclo corrupto |
| `backend/src/domain/cycles.ts` (+`.test.ts`) | CREATE | A | curación pura (sin fs/env): normaliza meta, filtra runs sin phase/agent, ordena desc, arma `Cycle[]` |
| `backend/src/services/projectCycles.ts` (+`.test.ts`) | CREATE | A | `getProjectCycles(name, opts)` → `"NOT_FOUND" \| ProjectCyclesResponse` (patrón `projectDetail.ts`/`projectLayer.ts`) |
| `backend/src/routes/projects.ts` | MODIFY | A | `GET /projects/:name/cycles` dentro de `createProjectsRouter` con el guard y el mapeo de errores existentes (`projects.ts:56-61, 88-100`). Hoy 241 LOC; +~45 < 400 |
| `frontend/src/api/projectCycles.ts` | CREATE | B | fetch + parse zod (espejo de `api/projectDetail.ts:23-42`) |
| `frontend/src/components/RetroTabContent.tsx` (+`.test.tsx`) | CREATE | B | tab RETRO: lista + expansión del cuerpo (§6.3); lazy `useQuery` clave `["project-cycles", name]` (patrón `LayerTabContent`) |
| `frontend/src/lib/telemetryStats.ts` (+`.test.ts`) | CREATE | C | agregación pura: tokens por fase, totales, % budget_ok, runs sin tokens (§6.3) |
| `frontend/src/components/TelemetryTabContent.tsx` (+`.test.tsx`) | CREATE | C | tab Telemetría: resumen + budget bars; misma query key (react-query dedupe → UNA petición para ambos tabs) |
| `frontend/src/routes/ProjectDetailShell.tsx` | MODIFY | B, C | `ActiveTab` gana `"retro" \| "telemetry"`; RETRO/Telemetría salen de `INERT_TAB_LABELS` (Agentes se queda); render condicional de los dos componentes. Hoy 234 LOC [VERIFICADO `wc -l`]; +~15 ≈ 250 < cap 300 |

`WriteFirewall`, `ScriptRunner`, `aylluRepository.ts`, `layerReader.ts`,
`LayerTabContent.tsx`, `theme/tokens.css`, el resto de `backend/src`,
`frontend/src` y el vault: **intactos**. Cualquier archivo fuera de esta tabla ⇒
BLOCKER de scope en Phase 5. Nota: no existe `backend/src/routes/projects.test.ts`
en el repo [VERIFICADO `find backend/src -name "*.test.ts"` — 14 archivos, ninguno
de projects en routes/]; la cobertura de ruta sigue el patrón vigente (tests a
nivel servicio/repositorio, como `projectDetail.test.ts`).

## 6. Las cinco decisiones — recomendación por decisión

### 6.1 D1 — Forma del endpoint: UNO solo, `GET /projects/:name/cycles`, con todo embebido

**Recomendación: un único endpoint que devuelve la colección completa** — meta,
cuerpo del RETRO y telemetría por ciclo — ejecutando la decisión ya tomada por el
usuario (cargar todo en una lectura; 54,3 ms y 2,19 MB medidos en el peor proyecto
[VERIFICADO digest §D]). Razones sobre la forma:

- **Un endpoint, no dos** (`…/retros` + `…/telemetry`): ambos tabs consumen el
  mismo árbol de directorios; dos endpoints duplicarían el walk y la resolución de
  proyecto, y la UI los pediría casi siempre juntos. Con react-query y una sola
  query key (`["project-cycles", name]`), ambos tabs comparten UNA petición y el
  cache — el segundo tab abre instantáneo.
- **Lazy como Layer**: la petición se dispara la primera vez que uno de los dos
  tabs se activa (`enabled`), igual que `LayerTabContent`
  (`ProjectDetailShell.tsx:227-229` [VERIFICADO]) — entrar al detalle no paga los
  2,19 MB si el usuario no abre los tabs.
- **Sin paginación ni sub-recursos en v1**: contradiría la decisión del usuario y
  `adr-003`; la palanca futura (índice + watcher) queda anotada, NO construida
  (digest §D).
- Respuesta: `{ name, cycles: Cycle[], empty: boolean }`, ciclos ordenados por
  `archived_at` desc (desempate: `req` desc; sin fecha → al final).

### 6.2 D2 — Contrato tolerante: requerido SOLO lo medido al 100%; todo lo demás nullable/optional; un ciclo corrupto degrada, la respuesta nunca se rechaza

**Recomendación** (Phase 3 lo congela):

```ts
export const CycleRun = z.object({
  phase: z.string(),                      // 992/992  [VERIFICADO digest §C]
  agent: z.string(),                      // 992/992
  total_tokens: z.number().optional(),    // 990/992
  tool_uses: z.number().optional(),       // 989/992
  duration_ms: z.number().optional(),     // 977/992
  budget_ok: z.boolean().optional(),      // 936/992
  produced: z.string().optional(),        // 905/992
  mode: z.string().optional(),            // 878/992
  status: z.string().optional(),          // 626/992
});
export const CycleTelemetry = z.object({
  req_name: z.string().optional(),
  mode: z.string().optional(),
  runs: z.array(CycleRun),
});
export const Cycle = z.object({
  req: z.string(),                        // SIEMPRE: es el nombre del directorio
  archived_at: z.string().nullable(),
  verdict: z.string(),                    // prosa libre; "" = sin veredicto (N1)
  has_telemetry: z.boolean(),
  branch: z.string().nullable(),          // 158/187
  suite_version: z.string().nullable(),   // 102/187
  retro: z.string().nullable(),           // cuerpo completo; null si ilegible
  telemetry: CycleTelemetry.nullable(),   // null en 97/187 ciclos
});
export const ProjectCyclesResponse = z.object({
  name: z.string(),
  cycles: z.array(Cycle),
  empty: z.boolean(),                     // true ⇔ cycles.length === 0
});
```

- **Único campo requerido de origen externo: ninguno.** `req` se deriva del
  dirname (readdir, no del yaml); `verdict`/`has_telemetry`/`archived_at` se
  curan con default (`""`/`false`/`null`) si el meta.yaml falta, no parsea o trae
  tipos raros — la curación en `domain/cycles.ts` construye campo a campo (patrón
  `curateProjectConfig`, `projectReader.ts:81-98`), **nunca `.parse()` directo
  sobre el yaml**.
- **Runs**: un run sin `phase` o `agent` se descarta (con log a stderr); un campo
  opcional de tipo inválido se omite, el run sobrevive. Claves desconocidas
  (`gate0`, `note`, `alembic_head_at_start` — N3) se descartan por el strip por
  defecto de zod.
- **Degradación por ciclo, jamás por respuesta**: un `meta.yaml` corrupto o un
  JSON de telemetría que no parsea afecta SOLO a ese ciclo (campos null), los
  otros 61 se sirven — espejo del "per-entry faults are skipped" de
  `projectRegistry.ts:5` [VERIFICADO].
- **UI cuando falta**: `branch`/`suite_version`/`archived_at` ausentes → "—";
  `verdict: ""` → "Sin veredicto" (badge neutro); `telemetry: null` → el ciclo no
  aparece en el selector de Telemetría; run sin `total_tokens` → cuenta como run,
  excluido de las barras, sumado al rótulo "N runs sin tokens"; `budget_ok`
  ausente → color neutro (ni verde ni alerta).

### 6.3 D3 — Qué muestra cada tab

**RETRO** (`RetroTabContent`):
- Cabecera: "N ciclos" (relativo al payload, nunca cableado).
- Lista, más nuevo primero: `req` en mono · `archived_at` (o "—") · badge de
  veredicto (**primera línea truncada** — N1; `""` → "Sin veredicto") · punto
  indicador si `has_telemetry` · `branch` si existe.
- Cada fila es un disclosure accesible (`<button aria-expanded>`): expandir
  muestra el cuerpo del RETRO completo como texto preformateado
  (`white-space: pre-wrap`, fuente mono, scroll propio). Sin fetch extra: el
  cuerpo ya vino en la carga única (D1). Teclado: Enter/Space expande, foco
  visible con outline de token.

**Telemetría** (`TelemetryTabContent` + `lib/telemetryStats.ts`):
- Franja resumen (reutiliza `MetricCard`): ciclos con telemetría · runs totales ·
  tokens totales · % de runs con `budget_ok: true` (calculado SOLO sobre runs que
  traen el campo, con el denominador visible: "87% de 936 runs").
- Selector de ciclo (solo ciclos con `telemetry`; default: el más reciente).
- **Budget bars** (build order S6): tokens agregados **por fase** del ciclo
  seleccionado, barra horizontal con ancho relativo al máximo de ese ciclo;
  color: alguna run de la fase con `budget_ok: false` → `var(--accent)`; todas
  `true` → `var(--jade)`; sin dato → `var(--border)`. Cada barra rotula fase,
  agente(s), tokens y nº de runs. Barras = divs con tokens CSS, sin librería de
  charts, sin animación (o con `prefers-reduced-motion` respetado si se anima el
  ancho).
- Rótulo "N runs sin tokens" cuando aplique (instancia viva:
  `REQ-20260602-…-telemetry.json` run[6] sin `total_tokens` [VERIFICADO]).
- Toda la agregación en `telemetryStats.ts` (puro, testeable con fixture).

### 6.4 D4 — Proyecto sin ciclos: `200` + `cycles: []` + `empty: true`, estado vacío de primera clase

**Confirmado** contra `conventions/api-contract.md:15-17` [VERIFICADO]: *"Empty is
not an error"*. Backend: proyecto registrado sin `cycles/` (o con `cycles/` vacío)
→ `200 { name, cycles: [], empty: true }`. Solo un `:name` que no está en el
registro da `404 NOT_FOUND` (mismo mensaje/envelope que `/projects/:name`,
`projects.ts:75-84`). Hoy **15 de 26** proyectos registrados no tienen `cycles/`
[VERIFICADO este run — instancia viva: `<vault>/projects/parplus/`] — este estado
es la ruta común, no un edge case. UI (ambos tabs, bilingüe español-primero):
**"Este proyecto no tiene ciclos archivados"** + subtítulo *"This project has no
archived cycles"* + pista: "Los ciclos se archivan al cerrar Phase 7
(`kuraka-backup.py`)". Sin botón, sin spinner, sin error.

### 6.5 D5 — Contención: NO se interpola `:name` — se resuelve por enumeración del registro; el patrón S9 no se copia porque su precondición desaparece

**Recomendación: eliminar el problema en vez de mitigarlo.** El patrón de S9
(`aylluRepository.ts:105-159`: regex → realpath ambos lados → lstat symlink) existe
porque ahí el input SÍ se interpola en el path. Aquí no hace falta interpolar:

- El registro YA es el árbol que contiene los ciclos: `ProjectSummary.name` sale
  del frontmatter de `<vault>/projects/<slug>/registry.md`
  (`projectRegistry.ts:63-74` [VERIFICADO]) y `cycles/` es hermano de ese
  `registry.md`.
- `findProjectDirByName` (nuevo, en `projectRegistry.ts`) recorre los dirents de
  `projects/` (symlinks excluidos — el walk ya lo hace, `:56-58`), lee cada
  `registry.md` y devuelve el dir cuyo frontmatter `name` es **estrictamente
  igual** al `:name` pedido. El path resultante se compone SOLO de strings que
  entregó `readdir` — **el input del usuario se compara, nunca se concatena**.
  Es la doctrina ya escrita del módulo vecino: *"the request-level `:name` param
  is NEVER interpolated into a fs path"* (`projectReader.ts:12-14` [VERIFICADO]).
- Dentro del dir del proyecto, `cyclesReader` también enumera: dirents de
  `cycles/` (skip symlink — la lección S4: un dirent symlink no reporta ni
  `isFile()` ni `isDirectory()`), y por ciclo lee solo nombres provistos por
  readdir (`meta.yaml`, `RETRO-*.md`, `*-telemetry.json`). Cero segmentos de path
  derivados del request.
- **Defensa en profundidad**: la ruta conserva el guard de `:name` en blanco o
  con `/`/`\` (`projects.ts:56-61`, mismo bloque).
- **rules/18**: NO se propone extraer el 7-step de `aylluRepository.readDoc` a un
  helper compartido — este ciclo no lo consume (no hay interpolación) y `readDoc`
  queda con un solo consumidor: no se cumple el umbral de 2+ consumidores. Si un
  ciclo futuro necesita interpolar input en paths del vault, esa extracción se
  propone entonces (registrado como FU-S6-2 condicional, §7.1).

## 6bis. Dependencies

- Cero dependencias npm nuevas; **sin `npm install`** (PF-1 sigue abierto,
  digest §G). `yaml` y `gray-matter` ya están en backend
  (`projectReader.ts:17`, `projectRegistry.ts:11` [VERIFICADO]).
- Baseline declarado: **804 tests (604 backend + 200 frontend), 4 gates exit 0**
  `[SIN VERIFICAR - origen: digest §G]` — el orquestador re-baseline en Phase 3.9
  (T7.1), todos los gates, por workspace, `--no-cache`, sin pipes.
- Sin variables de configuración nuevas: el endpoint usa el `vaultRoot` ya
  inyectado en `createProjectsRouter` (`projects.ts:23-27`).
- rules/18: único análisis de duplicación es §6.5 (sin propuesta de extracción).

## 7. Risk Assessment

| # | Riesgo | Severidad | Mitigación |
|---|---|---|---|
| R1 | El contrato rechaza payloads reales por opcionalidad no prevista (la clase de defecto más cara del histórico) | Alta | §6.2: curación campo a campo en dominio (nunca `.parse()` del yaml crudo), TODO opcional salvo lo medido 992/992, strip de claves desconocidas (N3), degradación por ciclo; tests con fixtures que reproducen CADA ausencia viva citada en §10 |
| R2 | `verdict` con prosa multilínea rompe el layout del badge (N1) | Media | Solo 1ª línea + truncado CSS (`text-overflow`) + `title` con la línea completa; test con el fixture de prosa larga |
| R3 | 2,19 MB parseados por zod + render de 62 cuerpos degrada la UI | Media | Los cuerpos NO se montan en DOM hasta expandir (disclosure); parse una sola vez (react-query cache compartido entre tabs); si el smoke 6.8 muestra jank, FU-S6-3 (colapsar render) — no preventivo |
| R4 | `packages/contracts/src/index.ts` roza el cap de 400 LOC (349 + ~45) | Media | Schemas compactos, comentarios de una línea; si excede, PRE-AUTORIZADO extraer `packages/contracts/src/cycles.ts` re-exportado desde `index.ts` — sin re-abrir scope |
| R5 | Un ciclo corrupto (yaml/JSON roto) tumba la respuesta entera | Media | AC explícito: fixture con ciclo corrupto entre dos sanos → 200 con 3 ciclos, el corrupto degradado a nulls; catch por ciclo con stderr (patrón `projectRegistry.ts:75-86`) |
| R6 | Tests que fijan conteos del vault real (62/187/689/26) — la quemadura de adr-003 | Media | AC-T4 con instrumento grep; todo relativo a la fixture |
| R7 | Nombres duplicados en frontmatter de dos registry.md → dir ambiguo | Baja | `findProjectDirByName` devuelve el primero en orden readdir + log stderr si hay duplicado; mismo comportamiento que `findProjectByName` (find first, `projectReader.ts:34-35`) |
| R8 | Colisión del puerto `:5174` en el smoke 6.8 (recurrente, 5 ciclos) | Baja | `BACKEND_PORT=5184 make dev` |

### 7.1 Follow-ups (registrados, OUT de este ciclo)

| ID | Qué | Estado |
|---|---|---|
| FU-S6-1 | Render markdown rico del cuerpo del RETRO (v1 = pre-wrap plano) | Nuevo — ciclo aparte |
| FU-S6-2 | Extraer el 7-step de contención de `aylluRepository.readDoc` a helper compartido — SOLO si un consumidor futuro interpola input en paths (§6.5, rules/18) | Condicional |
| FU-S6-3 | Virtualizar/colapsar el render si el smoke muestra jank con 62 ciclos | Condicional (R3) |
| PF-1 | `npm install` roto → gates con `--no-cache` | Abierto (heredado, 4º ciclo) |

## 8. Proposed Stories (embebidas — orden: A → B → C, secuenciales; gate por story corrido por el ORQUESTADOR, T5 — el developer NO auto-verifica)

**Transversales (Phase 5 los verifica por inspección de diffs):**

- **AC-T1 (una sola escritura de fs: ninguna)**: `grep -n "writeFile\|mkdir\|rm("`
  sobre los archivos nuevos de backend → 0 matches (control positivo: mismo patrón
  vs `writeFirewall.ts` matchea).
- **AC-T2 (colores)**: ningún hex literal en los `.tsx` nuevos — todo
  `var(--…)`. Instrumento: `grep -nE "#[0-9a-fA-F]{3,8}" <tsx tocados>` → 0
  (control positivo: vs `theme/tokens.css` matchea).
- **AC-T3 (PRODUCT.md)**: textos bilingües español-primero; disclosure y selector
  operables por teclado con `:focus-visible` visible; `aria-expanded` correcto;
  sin animación o con `prefers-reduced-motion` respetado.
- **AC-T4 (conteos)**: ninguna aserción con 62/187/689/992/26/15 del vault real;
  todo relativo a la fixture. Instrumento: `grep -nE "\b(62|187|689|992)\b" <tests
  nuevos>` → 0 matches (control positivo: vs este REQ matchea).
- **AC-T5 (caps)**: backend ≤400 LOC/archivo, frontend ≤300, funciones ≤50;
  medidos en §5 los dos MODIFY grandes (241 y 234 hoy).
- **AC-T6 (tests)**: `import fs from "node:fs"` / `"node:fs/promises"` como
  namespace en módulos nuevos de backend, o `vi.spyOn` no intercepta (digest §E).

### Story A — El backend sirve los ciclos: contrato + `GET /projects/:name/cycles` (4a)

**Complejidad**: M · **Dependencias**: ninguna · **Gate**: gates backend +
typecheck de contracts en verde (orquestador).

| AC | Criterio |
|---|---|
| A1 | `packages/contracts` exporta `CycleRun`/`CycleTelemetry`/`Cycle`/`ProjectCyclesResponse` EXACTAMENTE como §6.2 (Phase 3 congela nombres y opcionalidades); tipos inferidos exportados |
| A2 | `findProjectDirByName(name, {vaultRoot})` en `projectRegistry.ts`: match estricto contra el frontmatter `name`, path compuesto solo de dirents de readdir, symlinks excluidos, null si no existe; duplicado → primero + stderr (R7). Test: nombre de frontmatter ≠ dirname resuelve al dir correcto |
| A3 | `cyclesReader.readProjectCycles(projectDir)`: enumera `cycles/*/` (skip symlink dirents), por ciclo lee `meta.yaml` (parser `yaml`, curación campo a campo — nunca parse directo), el primer `RETRO-*.md` (cuerpo completo) y el primer `*-telemetry.json`; cualquier archivo ausente/corrupto → null en ese campo, el ciclo sobrevive, la respuesta también (R5) |
| A4 | `domain/cycles.ts` puro (sin fs/spawn/env): runs sin `phase`/`agent` descartados con stderr; campo opcional de tipo inválido omitido sin matar el run; claves desconocidas descartadas (N3); orden `archived_at` desc, desempate `req` desc, sin fecha al final |
| A5 | Ruta `GET /projects/:name/cycles` dentro de `createProjectsRouter` (vaultRoot inyectado): guard de `:name` en blanco/`/`/`\` (mismo bloque `projects.ts:56-61`), no registrado → `404 NOT_FOUND` (mismo envelope), vault ilegible → `500 VAULT_UNREADABLE`, registrado sin ciclos → `200 {cycles: [], empty: true}` (D4) |
| A6 | Tests (fixtures en tmp dir, patrón de los readers existentes): ciclo completo; ciclo sin telemetría con `has_telemetry: false`; meta sin `branch` y sin `suite_version`; run sin `total_tokens` y run sin `status`; meta.yaml corrupto entre dos sanos; `verdict` multilínea (N1); proyecto sin `cycles/`; symlink dentro de `cycles/` ignorado; nombre no registrado → NOT_FOUND. Conteos relativos a fixture (AC-T4) |

### Story B — El tab RETRO se enciende: la historia del proyecto, legible (4b)

**Complejidad**: M · **Dependencias**: A · **Gate**: gates frontend en verde
(orquestador).

| AC | Criterio |
|---|---|
| B1 | `api/projectCycles.ts`: fetch + `ProjectCyclesResponse.parse` + `NotFoundError` (espejo `projectDetail.ts:23-42`) |
| B2 | `ProjectDetailShell`: `ActiveTab = "config" \| "layer" \| "retro" \| "telemetry"`; RETRO y Telemetría pasan a `INTERACTIVE_TABS` con su estilo activo; **Agentes permanece en `INERT_TAB_LABELS`**; Config y Layer intactos (tests existentes en verde) |
| B3 | `RetroTabContent` con `useQuery(["project-cycles", name])` lazy (enabled al activar el tab, patrón `LayerTabContent`): loading, error (envelope), y estado vacío D4 bilingüe cuando `empty: true` |
| B4 | Lista más-nuevo-primero: `req` mono · fecha (o "—") · badge veredicto = 1ª línea truncada con `title` completo, `""` → "Sin veredicto" · indicador de telemetría · `branch` o "—" (D2/N1) |
| B5 | Disclosure accesible por fila: `<button aria-expanded>` con teclado y `:focus-visible`; expandir monta el cuerpo del RETRO en `pre-wrap` mono con scroll propio; NO montar cuerpos colapsados (R3); sin fetch adicional |
| B6 | Tests: orden relativo a fixture; badge de las 3 variantes de verdict (vacío/HIGH/prosa multilínea); campos ausentes → "—"; vacío D4; `aria-expanded` alterna y el cuerpo aparece/desaparece |

### Story C — El tab Telemetría se enciende: budget bars por fase (4b)

**Complejidad**: M · **Dependencias**: A, B (B2 activa el tab; misma query) ·
**Gate**: gates frontend en verde (orquestador).

| AC | Criterio |
|---|---|
| C1 | `lib/telemetryStats.ts` puro: agrega tokens/runs por fase de un ciclo; totales de proyecto (ciclos con telemetría, runs, tokens); % `budget_ok` SOLO sobre runs que traen el campo, exponiendo el denominador; cuenta de runs sin `total_tokens` (excluidos de barras, incluidos en runs) |
| C2 | `TelemetryTabContent` usa la MISMA query key que RETRO (una sola petición para ambos tabs — D1); loading/error/vacío D4 idénticos a B3 |
| C3 | Franja resumen con `MetricCard`: ciclos con telemetría · runs · tokens · "% de N runs" con budget_ok (C1) |
| C4 | Selector de ciclo accesible (solo ciclos con `telemetry`; default el más reciente; teclado + foco visible); si ningún ciclo tiene telemetría → mensaje bilingüe propio (distinto del vacío D4) |
| C5 | Budget bars por fase del ciclo seleccionado: divs con ancho relativo al máximo del ciclo, color por presupuesto (`--accent` si alguna run `budget_ok: false`, `--jade` si todas true, `--border` sin dato); rótulo fase · agente(s) · tokens · nº runs; rótulo "N runs sin tokens" cuando aplique |
| C6 | Tests con fixture: agregación por fase; % con denominador correcto cuando faltan `budget_ok`; run sin tokens excluido de barras; colores por token CSS (aserción de clase/var, no de hex); selector cambia el ciclo; estados vacíos |

### Verificación 6.8 (no es story — la corre el orquestador en navegador)

Con el vault real (`BACKEND_PORT=5184 make dev` si `:5174` colisiona):
`/projects/guai-home-marketplace` → RETRO lista los ciclos (más nuevo primero,
badges de veredicto, "Sin veredicto" donde `""`), expandir
`20260530-hardening-cliente-auth` muestra el cuerpo y NO tiene indicador de
telemetría; Telemetría muestra la franja resumen y las barras por fase de un
ciclo con telemetría; Tab recorre filas y selector con foco visible;
`/projects/parplus` → ambos tabs muestran el vacío bilingüe D4; Agentes sigue
inerte. La ruta golpeada en el log del smoke debe ser
`/api/projects/<name>/cycles` (T9).

## 9. Assumptions

- D1 ya está decidida por el usuario (digest §D); D2–D5 asumen las recomendaciones
  de §6 y se confirman en este gate. Un cambio en D3 (qué agregar en Telemetría)
  es delta local de Story C; en D2, delta de A1/A6.
- El esquema de archivado (`meta.yaml` + `RETRO-*.md` + `*-telemetry.json` por
  dir de ciclo) es el que produce `kuraka-backup.py` y no cambia durante el ciclo.
- La app sigue siendo local single-user sin auth (consistente con todos los
  endpoints existentes).

## 10. Cobertura R-DERIVA — digest §A–§F → este REQ (rules/19)

Enum cerrado: **INCLUIDO(story/AC)** · **EXCLUIDO(decisión citada)** ·
**DIFERIDO(FU-id)** · **MECANISMO(sin instancia viva hoy)**. Corrección vigente
aplicada: todo INCLUIDO que depende de datos cita una **instancia viva** abierta
este run — no basta contar filas.

| # | Elemento del digest | Disposición |
|---|---|---|
| 1 | §A tab RETRO nunca implementado | INCLUIDO(Story B) — viva: `ProjectDetailShell.tsx:21,87-102` renderiza el label inerte [VERIFICADO] |
| 2 | §A tab Telemetría nunca implementado | INCLUIDO(Story C) — misma evidencia viva |
| 3 | §A tab Agentes nunca implementado | EXCLUIDO(decisión del usuario — prompt + digest §F; B2 lo deja en `INERT_TAB_LABELS`) |
| 4 | §A Config vacío = la app funciona (falta el archivo) | EXCLUIDO(digest §F: mejorar estados vacíos Config/Layer fuera de alcance) |
| 5 | §A Project Layer funciona | EXCLUIDO(sin defecto; fuera del set autorizado §5) |
| 6 | §B 9 entradas de registro con path muerto | EXCLUIDO(digest §F: limpiar el registro fuera de alcance) |
| 7 | §B proyectos sin historia (16 según prompt; **15/26 medido este run**, N2) | INCLUIDO(D4; A5/B3/C2 estados vacíos) — viva: `<vault>/projects/parplus/` sin `cycles/` [VERIFICADO] |
| 8 | §C meta.yaml claves 187/187 (`project,req,archived_at,source_retro,has_telemetry,verdict`) | INCLUIDO(A1/A3 — contrato `Cycle`; `source_retro`/`project` no viajan: redundantes con el contexto) — viva: `cycles/20260530-hardening-cliente-auth/meta.yaml` abierto este run [VERIFICADO] |
| 9 | §C `branch` opcional (158/187) | INCLUIDO(A1 nullable; B4 "—") — viva: `HOR-FU1-disable-taken-slots/meta.yaml` sin `branch` [VERIFICADO] |
| 10 | §C `suite_version` opcional (102/187) | INCLUIDO(A1 nullable; B4 "—") — viva: `20260530-hardening-cliente-auth/meta.yaml` sin `suite_version` [VERIFICADO] |
| 11 | §C `RETRO-<REQ>.md` 187/187 | INCLUIDO(A3 cuerpo; B5 render) — viva: `RETRO-20260530-hardening-cliente-auth.md` listado este run [VERIFICADO] |
| 12 | §C telemetry ausente en 97/187, `has_telemetry` lo declara | INCLUIDO(A1 `telemetry` nullable; C4 selector filtra) — viva: ciclo `20260530-hardening-cliente-auth` con `has_telemetry: false` y sin `*-telemetry.json` [VERIFICADO] |
| 13 | §C run.`phase`/`agent` 992/992 — únicos universales | INCLUIDO(A1 requeridos; A4 descarta runs sin ellos) — viva: run0 de `REQ-20260602-…-telemetry.json` los trae [VERIFICADO] |
| 14 | §C run: 7 claves opcionales (`total_tokens…status`) | INCLUIDO(A1 opcionales; A6/C1 fixtures de ausencia) — vivas: `REQ-20260602-…` run[6] sin `total_tokens`; `REQ-20260623-payment-capture-mode-…` run[0] sin `status` [VERIFICADO] |
| 15 | §C volumen guai: 62 ciclos / 50 telemetrías / 689 runs | MECANISMO(dato de dimensionamiento; ningún test lo fija — AC-T4) |
| 16 | §D medición 54,3 ms / 2,19 MB | MECANISMO(fundamento de D1; no es instancia en código) |
| 17 | §D decisión del usuario: cargar TODO en una lectura | INCLUIDO(D1 §6.1 — un endpoint, cuerpos embebidos, una query compartida B3/C2) |
| 18 | §D palanca futura (índice + watcher) NO construida | EXCLUIDO(adr-003 la anota; digest §D la declara fuera) |
| 19 | §E ningún endpoint sirve `cycles/` — falta backend | INCLUIDO(Story A) — verificado este run con control positivo (GATE0 C4) |
| 20 | §E patrón de contención de paths (aylluRepository) | INCLUIDO(§6.5/A2-A3 — el PRINCIPIO se cumple con un mecanismo más fuerte: cero interpolación; skip-symlink y guard de ruta sí se reutilizan tal cual; extracción NO propuesta, rules/18 → FU-S6-2 condicional) |
| 21 | §E router factory `createXRouter({vaultRoot})` inyectable | INCLUIDO(A5 — la ruta vive en `createProjectsRouter`, que ya inyecta `projects.ts:23-27` [VERIFICADO]) |
| 22 | §E `import fs` namespace o `vi.spyOn` no intercepta | INCLUIDO(AC-T6) |
| 23 | §F bilingüe español-primero · WCAG 2.2 AA · teclado · foco · reduced-motion | INCLUIDO(AC-T3; B5/C4 disclosure y selector accesibles; D4 textos bilingües) |
| 24 | §F nunca codificar un color | INCLUIDO(AC-T2; C5 colores solo por token) |
| 25 | §F conteos relativos a fixture (nunca 62/187/689) | INCLUIDO(AC-T4 con instrumento y control positivo) |
| 26 | §F caps 400/300/50 LOC | INCLUIDO(AC-T5; medidos este run: shell 234, contracts 349, projects.ts 241 — §5) |
| 27 | §F fuera de alcance: Agentes · registro · vacíos Config/Layer | EXCLUIDO(§2 Out of Scope — consolida filas 3, 4, 6) |
| 28 | **estructura:** capas `route → service → repository → domain` (dominio puro), degradación sin throw, envelope de error uniforme, `empty: true` | INCLUIDO por PRESERVACIÓN — cada módulo nuevo de §5 cae en su capa; A4 puro; A5 usa el envelope existente; no se re-implementa nada transversal |

**Conteo: 28 filas = 27 elementos enumerables de §A–§F + 1 fila `estructura:`.
20 INCLUIDO · 6 EXCLUIDO (3, 4, 5, 6, 18, 27) · 0 DIFERIDO · 2 MECANISMO (15,
16). Los 8 INCLUIDO que dependen de datos (filas 7–14) citan instancia viva
abierta ESTE run — ninguno es nominal.** §G (estado base) no genera filas: es
baseline del orquestador (re-medido en 3.9, §6bis).

---

**Gate de Fase 1+2**: ¿Este REQ captura fielmente el requerimiento? Decisiones a
confirmar: **D1** (un solo `GET /projects/:name/cycles` con todo — ejecuta tu
decisión de una lectura, §6.1), **D2** (contrato todo-tolerante: solo
`phase`/`agent` requeridos en runs, curación campo a campo, degradación por ciclo
— §6.2), **D3** (RETRO = lista + cuerpo expandible; Telemetría = resumen + budget
bars por fase con % budget_ok — §6.3), **D4** (vacío = `200` + `empty: true` +
mensaje bilingüe; hoy 15/26 proyectos — §6.4), **D5** (cero interpolación de
`:name`: resolución por enumeración del registro; el 7-step de S9 no se copia ni
se extrae — FU-S6-2 condicional, §6.5).

## Confidence: HIGH
