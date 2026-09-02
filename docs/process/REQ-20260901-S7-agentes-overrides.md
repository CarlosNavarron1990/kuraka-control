# REQ-20260901-S7: La pestaña Agentes muestra los overrides del proyecto (mitad GOLD), acota las lecturas (SEC-3) y delata la deriva del registry

> La pestaña **Agentes** del detalle de proyecto es hoy un `<div>` inerte
> (`ProjectDetailShell.tsx:25` `INERT_TAB_LABELS = ["Agentes"]`, `:91-106` render
> sin handler `[VERIFICADO este run]`). Este ciclo la enciende con la mitad **GOLD**:
> los overrides del store del vault (`<vault>/projects/<slug>/overrides/<plataforma>/`),
> que son copias ENTERAS de un agente/skill/command y por tanto **congelan** ese
> fichero (deja de recibir mejoras del framework mientras el override exista —
> digest §"Las dos fuentes"). Además entrega **SEC-3** (lectura acotada, aplazada en
> 4 ciclos) como story propia y **detecta y muestra la deriva del `path:` del registry**.
> Fases 1+2 COMBINADAS (rules/17 T3). Stories en ficheros aparte (§8). Tabla de
> cobertura R-DERIVA en §10. Fuente de evidencia:
> `docs/process/DIGEST-S7-agentes-overrides.md` (citado como `[VERIFICADO digest §X]`,
> no re-derivado — T1.1e). Toda cita `[VERIFICADO]` sin origen la reprodujo ESTE
> agente en este run. Rama: `feat/integration-s1-s9`.

## Workflow Status

Pipeline propuesto: **1+2 combinadas · 3 · 3.9 · 4 (B → A → C, secuencial, `make test` entre stories — T6) · 5 · 5.5 (solo B y C) · 6.8 · 7**

- [x] Phase 1+2: PO Analysis + Story Refinement (combinadas, T3) — ESTE DOCUMENTO + 3 stories
- [ ] ~~Phase 2.5: Test Planning~~ — **SKIPPED**: los tests van embebidos en cada story (walk con fixture temporal, mapeo de baseline, comparación por hash, cota de tamaño, probe del path); no hay plan transversal
- [ ] Phase 3: Architect Review + freeze — congela los contratos zod (§4/§6.1–6.3), el mapeo override→baseline (§6.1 D-A2), la constante y el comportamiento al exceder (§6.2), el probe del path (§6.3)
- [ ] Phase 3.9: Baseline de gates — TODOS por workspace (T7.1), `--no-cache` (PF-1), sin pipes. Línea base a preservar: **234 frontend · 656 backend · lint/typecheck/test en 0** `[VERIFICADO digest §Línea base]`
- [ ] Phase 4: B (bounded reader) → A (backend 4a, frontend 4b) → C — SECUENCIAL
- [ ] Phase 5: Code Review (scope-check contra el set autorizado de §5)
- [ ] Phase 5.5: Security Review — **SÍ, acotado a B y C**: B toca cada sitio de `readFile` del backend; C hace `stat` + lee `.git/HEAD` en la ruta registrada (fuera del vault, misma clase de acceso que `readLockVersion`, §6.3). A es solo-vault y su `:name` nunca se interpola (reusa `findProjectDirByName`)
- [ ] ~~Phase 6.5: E2E~~ — **SKIPPED**: no cambia el golden path; el smoke 6.8 cubre el tab
- [ ] ~~Phase 6.7: Deploy verify~~ — **SKIPPED**: app local
- [ ] Phase 6.8: Runtime smoke en navegador contra el vault real (§9)
- [ ] Phase 7: Final Audit

## CLARIFY (requirement-consistency-check) — GATE0

**Status: PROCEED-WITH-NOTES** (4 decisiones con default recomendado, §6, se confirman en este gate)

| # | Clase | Resultado |
|---|---|---|
| C1 | DoD / oráculo | PASS — frase-outcome §1.1; alcance = enum cerrado (3 stories) |
| C2 | Decisión reversible sin valor | NOTA→gate — D-A1..D-A3, D-B1..D-B2, D-C1..D-C2 (§6) llegan con default seguro |
| C3 | Traza del comportamiento actual | PASS — tab inerte `ProjectDetailShell.tsx:25,91-106`; patrón lazy-query por tab existe (`RetroTabContent.tsx:1-22`, `staleTime: Infinity`) `[VERIFICADO]` |
| C4 | Trabajo ya existente | PASS — `grep -rn "overrides" backend/src frontend/src packages/contracts/src` → 0 hits de código (control positivo: mismo patrón sobre el digest → >10 hits). Cota de tamaño: existe SOLO en `layerReader.ts:33` `LAYER_FILE_MAX_BYTES = 1_048_576` (stat-before-read, `:355-370`) `[VERIFICADO]`; el resto de lecturas es ilimitado (§6.2) |
| C5 | Asunción de forma de datos | PASS — forma del store medida sobre el vault real (§6.1, instancias vivas por estado). **Hallazgos de este run → N1–N4** |
| C6 | Contradicción | **N2** — el prompt pedía "desde cuándo congelado" comparando snapshot vs última modificación del baseline; corrección vinculante del orquestador: NO computable sin `spawn` (git) y `mtime` miente (24 agentes comparten 2026-08-29 por reescritura en bloque de frontmatter). Se entrega hash + fecha de snapshot; lo otro es FU-S7-2 |
| C7 | Alcance ambiguo | PASS — "mitad GOLD" = `overrides/` del store; JADE (`.append.md`) EXCLUIDO por decisión del usuario (S7b) |

**Notas (registradas, se procede):**

- **N1 (unidad de override y cifras del inventario).** El digest cuenta `agents 8 · skills 104 · commands 5`. Medido este run con la unidad que usará la vista — **fila de `MANIFEST.md`** — hay **99 filas** en 9 stores (`grep -c '^| \`' MANIFEST.md`: adela 3, bol-cert-no-deudor 3, camisassis 64, dbcanvas 2, petsuite 3, sie-integraciones 12, sie-v2 10, trackingunidades 1, wacertificadonodeudor 1) `[VERIFICADO]`; agents 8 y commands 5 coinciden con el digest, skills da 86 vs 104. No se re-deriva la cifra del digest: la diferencia es de unidad de conteo, y la vista usa ficheros del walk (que coinciden 1:1 con las filas del MANIFEST hoy). Fase 3 fija el conteo con la fuente abierta.
- **N2 (corrección del orquestador — Story A).** Ver C6. Story A afirma SOLO hechos de fs puro: (1) `comparison` por sha256 del override almacenado vs baseline actual del vault, (2) `snapshot` verbatim del MANIFEST. NUNCA "congelado desde X" ni "te pierdes N mejoras".
- **N3 (multi-plataforma: MECANISMO).** El prompt dice que petsuite tiene `claude` y `antigravity` a la vez; eso es cierto del MOUNT (CLAUDE.md del vault), pero en el STORE de overrides hoy **ningún proyecto tiene dos plataformas**: petsuite solo `antigravity/` (`ls projects/petsuite/overrides/` → `antigravity`) `[VERIFICADO]`. La agrupación por plataforma se entrega y se testea con fixture, con **0 instancias vivas de 2 plataformas** — fila `MECANISMO` en §10; el smoke 6.8 NO debe esperar un proyecto con dos secciones.
- **N4 (baseline no comparable en plataformas no-claude).** Para `antigravity`/`codex`/`cursor` el baseline del mount es un RENDER (`kuraka_common.render_for_platform`, `:370`), no el fichero del vault; hashear el fichero del vault daría "divergente" siempre (falso). La app no reproduce el render → `comparison: "not_comparable"` para `platform !== "claude"`. Instancias vivas: camisassis (64) y petsuite (3), ambas `antigravity` `[VERIFICADO]`.
- **N5 (la ruta muerta hoy se traga en silencio).** `getProjectDetail` ya lee `<path>/kuraka.lock` y `<path>/kuraka.config.yaml` desde la ruta del registry (`projectDetail.ts:39-41`, `projectReader.ts:12-14` doctrina "path del registry = fuente confiable") y degrada ENOENT a `null` sin distinguir "no hay lock" de "no hay proyecto" `[VERIFICADO]`. Story C no abre una clase de acceso nueva: hace explícito lo que ya se lee.

## 1. Requirement Summary

La pestaña Agentes del detalle de proyecto lista los overrides GOLD del store del vault
(por plataforma y categoría) con, por cada uno, su comparación contra el baseline actual
(idéntico / divergente / sin baseline / no comparable) y la fecha de snapshot. Toda
lectura de ficheros del backend pasa por un lector acotado (SEC-3: 1 MiB, error tipado,
nunca truncado). El detalle muestra si el `path:` del registry existe y desde qué rama
está; nunca reescribe el registry.

### 1.1 Outcome sentence (verbatim — Phase 6.8 verifica exactamente esta frase)

> Al abrir `/projects/sie-integraciones` y pulsar **Agentes**, veo una sección
> `claude · snapshot 2026-09-01` con 12 overrides agrupados en agents (2) / skills (8)
> / commands (2), cada uno con su badge de comparación; en `/projects/kuraka-control`
> el tab dice "Este proyecto no tiene overrides" y la cabecera avisa que el registro
> apunta a una copia en la rama `test/overrides-drift-badge` mientras el último
> respaldo salió de `feat/integration-s1-s9`; en un proyecto con ruta muerta la
> cabecera dice "La ruta registrada no existe en disco".

## 2. Scope

### In Scope

- I-1 `GET /api/projects/:name/overrides` — walk de `<vault>/projects/<dir>/overrides/<plataforma>/{agents,skills,commands}` (solo-lectura, sin `spawn`).
- I-2 Contrato zod `ProjectOverridesResponse` en fichero NUEVO `packages/contracts/src/overrides.ts` (`index.ts` está en 352/400 LOC `[VERIFICADO wc]`; mismo criterio que `cycles.ts`).
- I-3 Por override: `category`, `platform`, `name`, `rel_path`, `hash` (sha256[0:12] del fichero almacenado), `size_bytes`, `lines`, `baseline_rel_path`, `baseline_exists`, `baseline_lines`, `comparison`.
- I-4 `comparison` ∈ `identical | divergent | no_baseline | not_comparable | unreadable` — hecho, no estimación (N2).
- I-5 `snapshot` por plataforma, verbatim de `MANIFEST.md` (`snapshot: YYYY-MM-DD`); `null` si no hay MANIFEST.
- I-6 Estados de ausencia de primera clase: sin `overrides/` (12/28), `overrides/` vacío (7/28, p. ej. `projects/kuraka-control/overrides/` `[VERIFICADO find -empty]`), snapshot antiguo (`sie-v2` 2026-08-06), override sin baseline (18 skills custom, p. ej. `sie-integraciones/.../skills/case-debug/SKILL.md` `[VERIFICADO]`), plataforma no comparable (N4).
- I-7 Tab Agentes en `ProjectDetailShell` (`ActiveTab` + `"agents"`, `INERT_TAB_LABELS` → vacío), componente `AgentsTabContent` con query lazy `["project-overrides", name]`, `staleTime: Infinity` (mismo criterio que RETRO: el store solo lo escribe `kuraka-backup.py`).
- I-8 Agrupación visual: sección por plataforma (cabecera con snapshot + "capturado hace N días", badge `warning` si > `STALE_SNAPSHOT_DAYS`), dentro por categoría en orden agents → skills → commands; fila = nombre · categoría · badge de comparación · Δ líneas (`lines − baseline_lines`, solo si ambos existen) · hash.
- I-9 Copy bilingüe español-primero + subtítulo en inglés; texto explicativo de consecuencia ("Un override es una copia entera: mientras exista, ese fichero no recibe mejoras del framework"); WCAG 2.2 AA, teclado, foco visible; **cero acciones** (solo lectura, adr-007).
- I-10 SEC-3: lector acotado `readTextBounded` / `readTextBoundedSync` en `backend/src/repositories/boundedRead.ts`, `MAX_READ_BYTES = 1_048_576`, stat-before-read, `FileTooLargeError` tipado.
- I-11 SEC-3: aplicado a los **17** sitios `readFile*` del backend (§5, lista verbatim) — los del vault Y los de la ruta del proyecto (`projectReader.ts`) que ya existen.
- I-12 SEC-3: al exceder — endpoint de documento único (`/ayllu/doc`) → `500 FILE_TOO_LARGE` `{ size_bytes, max_bytes }`; lecturas por elemento (ciclos, registry, triage) → el elemento degrada como hoy (null/skip) PERO con línea en stderr `[boundedRead] too large …` — nunca contenido truncado; `layerReader` conserva su `200 + too_large` (contrato S4 congelado) y pasa a importar la constante compartida.
- I-13 `GET /api/projects/:name/registry-path` — `stat` de la ruta registrada + lectura acotada de `<path>/.git/HEAD` + `backup.yaml` del store (`last_branch`, `last_backup`) → `status ∈ ok | missing | not_directory | branch_differs | unverified`.
- I-14 Badge `RegistryPathBadge` en `DetailHeader` (junto a `DriftBadge`), con query lazy propia; explica la consecuencia en `title`/texto ("los tabs Project Layer y Config leen esta ruta").
- I-15 Lo que NO se hace en C: no se reescribe `registry.md`, no se cambia `path`, ningún botón "corregir".

### Out of Scope

- Mitad JADE (`<proyecto>/.claude/project/agents/*.append.md`) — **S7b**, decisión del usuario (prompt §Decisiones 1).
- Diff colapsable override vs baseline — **FU-S7-1** (§7.1): sin librería de diff en deps (`backend/package.json:16-23` `[VERIFICADO]`) y PF-1 bloquea `npm install`; un LCS propio en `domain/` excede el presupuesto. No se simula.
- "Congelado desde X" / "N mejoras perdidas" — **FU-S7-2** (requiere git → `ScriptRunner` → ciclo con 5.5). Decisión N2.
- Comparar HEAD (fecha/commit) de la copia registrada con la copia real — **FU-S7-3** (requiere leer objetos git o `spawn`). C compara SOLO rama de `.git/HEAD` vs `backup.yaml.last_branch`.
- Reescritura del registry, acciones sobre overrides (revertir/aplicar), mount — fuera (solo lectura).
- `.kuraka-mount-manifest.json` del proyecto (baseline del mount) — fuera del vault, S7b.

## 3. Table Inventory

Sin base de datos (adr-003): el vault es el store. No se crea ni altera ninguna tabla.

| Table | Action | Justification | In Jira? |
|---|---|---|---|
| — | NONE | Sin BD (adr-003); el store de overrides y `registry.md` se leen frescos por request | N/A |

## 4. Affected Endpoints

| Method | Path | Action | Auth |
|---|---|---|---|
| GET | `/api/projects/:name/overrides` | NUEVO — `ProjectOverridesResponse`; `200` (incl. `empty: true`), `404 NOT_FOUND`, `500 VAULT_UNREADABLE` | No (local, single-user) |
| GET | `/api/projects/:name/registry-path` | NUEVO — `RegistryPathCheck`; `200`, `404`, `500 VAULT_UNREADABLE` | No |
| GET | `/api/ayllu/doc/:kind/:id` | MODIFICADO — añade `500 FILE_TOO_LARGE` (B) | No |
| GET | `/api/projects/:name/layer/file` | SIN CAMBIO de contrato — el cap pasa a la constante compartida | No |

Mapa error→HTTP (existente, `routes/projects.ts:36-47,76-85` `[VERIFICADO]`): `VaultUnreadableError` → 500 `VAULT_UNREADABLE`; nombre no registrado → 404 `NOT_FOUND`; guard de `:name` en blanco o con `/`/`\` → 404 (`:57-71`). Nuevo: `FileTooLargeError` → 500 `FILE_TOO_LARGE` (misma familia que VAULT_UNREADABLE: condición del lado del vault que impide servir).

## 5. Affected Services & Repositories (set autorizado — siembra el scope-check de Fase 5)

| File | Action | Story | Description |
|---|---|---|---|
| `packages/contracts/src/overrides.ts` | CREATE | A | `OverrideCategory`, `OverrideComparison`, `OverrideEntry`, `OverridePlatform`, `ProjectOverridesResponse` |
| `packages/contracts/src/registryPath.ts` | CREATE | C | `RegistryPathStatus`, `RegistryPathCheck` |
| `packages/contracts/src/index.ts` | MODIFY | A, B, C | `export * from "./overrides.js"`, `./registryPath.js`; `ERROR_CODE.FILE_TOO_LARGE` |
| `backend/src/repositories/boundedRead.ts` | CREATE | B | `MAX_READ_BYTES`, `FileTooLargeError`, `readTextBounded`, `readTextBoundedSync` |
| `backend/src/repositories/cyclesReader.ts` | MODIFY | B | `:68,:85,:97` → lector acotado |
| `backend/src/repositories/projectRegistry.ts` | MODIFY | B | `:65,:138` → lector acotado |
| `backend/src/repositories/triageReader.ts` | MODIFY | B | `:56` |
| `backend/src/repositories/aylluRepository.ts` | MODIFY | B | `:68,:94,:158` → `readTextBoundedSync` (F-2: import default de `node:fs` en el helper) |
| `backend/src/repositories/projectReader.ts` | MODIFY | B | `:49,:84,:108` |
| `backend/src/services/triageActions.ts` | MODIFY | B | `:94,:109` |
| `backend/src/repositories/layerReader.ts` | MODIFY | B | `:33` `LAYER_FILE_MAX_BYTES = MAX_READ_BYTES` (import); `:370` → lector acotado |
| `backend/src/routes/ayllu.ts` | MODIFY | B | mapea `FileTooLargeError` → 500 `FILE_TOO_LARGE` |
| `backend/src/domain/overrides.ts` | CREATE | A | puro: `baselineRelPath`, `displayName`, `compareOverride`, `sortEntries`, `parseSnapshot` |
| `backend/src/repositories/overridesReader.ts` | CREATE | A | walk `overrides/<plataforma>/<cat>/…` (readdir, `isDirectory()`/`isFile()`, symlinks fuera, depth ≤ 3 bajo la categoría, `MAX_OVERRIDE_ENTRIES = 500`), hash + líneas, baseline |
| `backend/src/services/projectOverrides.ts` | CREATE | A | `:name` → `findProjectDirByName` (`projectRegistry.ts:117`) → reader → domain |
| `backend/src/routes/projects.ts` | MODIFY | A, C | `GET /projects/:name/overrides`, `GET /projects/:name/registry-path` (mismo guard + mapa) |
| `backend/src/domain/registryPath.ts` | CREATE | C | puro: `parseGitHead`, `classifyRegistryPath` |
| `backend/src/repositories/registryPathProbe.ts` | CREATE | C | `stat(path)`, lectura acotada de `.git/HEAD`, `backup.yaml` del store |
| `backend/src/services/projectRegistryPath.ts` | CREATE | C | orquesta probe + registry summary |
| `frontend/src/api/projectOverrides.ts` | CREATE | A | `fetchProjectOverrides` (patrón `api/projectCycles.ts:13-28`) |
| `frontend/src/api/projectRegistryPath.ts` | CREATE | C | `fetchRegistryPath` |
| `frontend/src/lib/overrideStats.ts` | CREATE | A | puro: agrupar por categoría, `daysSince`, `isStaleSnapshot`, `STALE_SNAPSHOT_DAYS` |
| `frontend/src/components/AgentsTabContent.tsx` | CREATE | A | tab (≤ 300 LOC; render ≤ 120 por componente, `function-loc-caps.md`) |
| `frontend/src/components/RegistryPathBadge.tsx` | CREATE | C | badge + display-map exportado (LL-009) |
| `frontend/src/routes/ProjectDetailShell.tsx` | MODIFY | A, C | `ActiveTab` + `"agents"`; `INERT_TAB_LABELS` eliminado; `RegistryPathBadge` en `DetailHeader` (`:137-138`) |
| tests co-locados `*.test.ts(x)` de cada fichero nuevo/modificado | CREATE/MODIFY | A, B, C | ver ACs |

Prohibido en este ciclo: `writeFirewall.ts`, cualquier `spawn`, `sync-obsidian.sh`. Ninguna función existente se elimina ni renombra (no aplica el grep de símbolos).

## 6. Decisiones — recomendación por decisión

### 6.1 Story A

- **D-A1 Fuente de las filas: el walk de directorios, no las filas del MANIFEST.** Los ficheros son la verdad (`kuraka-backup` los escribe junto al MANIFEST); el MANIFEST aporta SOLO `snapshot`. Hoy coinciden 1:1 (N1). Un MANIFEST ausente → `snapshot: null`, filas igual.
- **D-A2 Mapeo override → baseline (espejo de `kuraka_common._skill_dir_canonical`, `:609-616` `[VERIFICADO]`):** `agents/<n>.md` → `<vault>/agents/<n>.md`; `commands/<n>.md` → `<vault>/commands/<n>.md`; `skills/<n>/SKILL.md` y `skills/<n>.md` → `<vault>/skills/<n>.md`; cualquier otro (`skills/<n>/rules/x.md`, `skills/<n>/AGENTS.md`) → `null` → `no_baseline`. Instancias vivas: 57 ficheros a profundidad 3 en camisassis `[VERIFICADO find]`.
- **D-A3 Comparación:** `platform === "claude"` y baseline existe → `sha256(override) === sha256(baseline)` ? `identical` : `divergent`; baseline no existe → `no_baseline`; plataforma ≠ claude con baseline → `not_comparable` (N4); fichero almacenado ilegible o > cap → `unreadable` (fila conservada). Hash reportado: 12 hex = mismo formato del MANIFEST (`shasum -a 256 … | cut -c1-12` = `395011dfac68` = fila del MANIFEST de sie-integraciones `[VERIFICADO]`).
- **D-A4 Snapshot antiguo:** el backend entrega la fecha verbatim (`typescript.md` §fechas externas: NUNCA `new Date()` para mostrar); la UI calcula `daysSince` con reloj del cliente y marca `warning` si > `STALE_SNAPSHOT_DAYS = 14`. Instancia viva: sie-v2 (26 días a 2026-09-01). El umbral es política de UI, no dato del vault.
- **D-A5 Categoría como enum cerrado (app-owned):** el walk SOLO entra en `agents|skills|commands` — la firma no puede recibir otro valor (LL-004, precedencia estructural). `platform` es `z.string()` (dirname externo, LL-008).

### 6.2 Story B (SEC-3)

- **D-B1 Límite:** `MAX_READ_BYTES = 1_048_576` (1 MiB), unificado con `LAYER_FILE_MAX_BYTES` (`layerReader.ts:33`). Calibración: el fichero más grande que lee hoy algún endpoint es 81.716 B (`camisassis/.../vercel-react-best-practices/AGENTS.md`); el RETRO más grande 66.292 B; el mayor del store entero 229.911 B (`parplus/state/.../cx-sca.json`, NO lo lee ningún endpoint) `[VERIFICADO stat]`. 12,8× de margen sobre lo vivo; ningún fichero real se rechaza.
- **D-B2 Al exceder — error tipado, tres sitios de manejo:** (1) documento único (`/ayllu/doc`) → `500 FILE_TOO_LARGE` + `detail { size_bytes, max_bytes }`; (2) lectura por elemento → degrada el elemento (como hoy) + stderr con ruta y tamaño; (3) `layerReader` mantiene `200 + too_large` (S4 congelado). **Nunca** `slice`/truncado: un fichero parcial parseado como YAML/JSON es dato falso.
- **D-B3 Un solo lector:** AC verificable — `grep -rn "readFile" backend/src --include='*.ts' | grep -v '\.test\.ts' | grep -v boundedRead.ts` → solo las 2 líneas de comentario `aylluRepository.ts:4-5`. Calibrado hoy: 17 líneas de código + 2 comentarios `[VERIFICADO]` (control positivo: `boundedRead.ts` tendrá ≥ 2 hits).
- Riesgo de tests: `grep -rn "spyOn(fs" backend/src --include='*.test.ts'` → 0 `[VERIFICADO]` (control positivo: el comentario `aylluRepository.ts:5` menciona el patrón) — no hay spies que un `stat` previo rompa.

### 6.3 Story C (deriva del registry)

- **D-C1 Qué se detecta (solo fs puro, sin `spawn`):** (a) `stat(registered_path)` → existe / no existe / no es directorio; (b) `.git/HEAD` leído con el lector acotado → `ref: refs/heads/<rama>` → `head_branch` (detached, `.git` como fichero de worktree, ausente → `null`); (c) `backup.yaml.last_branch` del store (`projects/kuraka-control/backup.yaml` → `feat/integration-s1-s9` `[VERIFICADO cat]`). `branch_differs` ⇔ ambos no-null y distintos. Instancia viva: `/Users/xmn/Desarrollos/kuraka-control/.git/HEAD` = `ref: refs/heads/test/overrides-drift-badge` `[VERIFICADO cat]`. Ruta muerta viva: `/private/tmp/kuraka-targets.Fsslrg/claude` `[VERIFICADO test -e]`.
- **Clase de acceso:** misma que `readLockVersion(summary.path)` (`projectDetail.ts:39-41`, N5). Es el único sitio del ciclo que toca fuera del vault → por eso B va ANTES y 5.5 cubre C. Contención: la ruta viene del frontmatter del registry, nunca del request (`:name` solo se compara, `projectRegistry.ts:144`).
- **D-C2 Dónde se muestra:** en `DetailHeader` (todas las pestañas), NO dentro del tab Agentes — porque Config y Project Layer leen esa ruta y hoy una ruta muerta se disfraza de "sin layer / sin config". Endpoint propio + query lazy: cero cambios al contrato `ProjectDetail` (congelado S2/S3) ni a sus tests.
- **D-C3 Qué NO se hace:** ningún `WriteFirewall`, ningún `mkdir/writeFile/rm` en ficheros nuevos (AC con grep + control positivo `writeFirewall.ts`). Sin botón, sin sugerencia automática de ruta.

## 6bis. Dependencies

- Cero dependencias npm nuevas; **sin `npm install`** (PF-1). `node:crypto` (`createHash("sha256")`) es built-in.
- Orden B → A → C (A y C consumen el lector acotado desde su primera línea; T6 secuencial).
- Reuso: `findProjectDirByName` (`projectRegistry.ts:117-159`), patrón por-elemento con try/catch y `isDirectory()` de `cyclesReader.ts:55-105`, stat-before-read de `layerReader.ts:351-370`, `Badge` (`variant: neutral|accent|jade|muted|warning`, `Badge.tsx:3`), `MetricCard`, display-map exportado (`DriftBadge.tsx:16-22`) `[VERIFICADO]`.
- rules/18 — **Refactor propuesto (B lo ejecuta porque es su scope, no un descubrimiento colateral):** `readTextBounded` — ubicación `repositories/boundedRead.ts`; consumidores 7 ficheros / 17 sitios (≥ 2, umbral cumplido); complejidad S; riesgo de divergencia bajo. NO se propone extraer el 7-step de `aylluRepository.readDoc` (FU-S6-2 sigue condicional: ningún consumidor nuevo interpola input).

## 7. Risk Assessment

| Risk | Impact | Mitigation |
|---|---|---|
| R1 Cifra del inventario cruza artefactos sin verificar (S6) | High | N1 fija la unidad (fila = fichero del walk); Fase 3 cuenta con la fuente abierta; el smoke usa sie-integraciones = 12 |
| R2 Hash del vault vs render de plataforma → "divergente" falso | High | D-A3 `not_comparable` para ≠ claude; test con fixture antigravity |
| R3 Un walk sin cota sobre camisassis (64 ficheros, depth 3) o un store con symlinks (`projects/kuraka-control/state/.../RETRO-LATEST.md` es symlink vivo `[VERIFICADO find -type l]`) | Medium | `MAX_OVERRIDE_ENTRIES = 500`, depth ≤ 3, symlinks excluidos por `isDirectory()/isFile()` (trampa S4 documentada `projectRegistry.ts:55-57`) |
| R4 SEC-3 rompe un endpoint existente (656 tests) | Medium | Cap 12,8× sobre lo vivo; `make test` tras B antes de A; grep D-B3 calibrado |
| R5 C lee fuera del vault | Medium | Solo `stat` + `.git/HEAD` acotado, ruta del registry (no del request), 5.5 sobre C |
| R6 Tab de 64 filas (camisassis) pesado | Low | Lista plana con `<details>` por categoría; sin virtualización (FU si el smoke muestra jank) |
| R7 `snapshot` en MANIFEST no es frontmatter YAML (es una línea `snapshot: …` en el cuerpo) | Low | `parseSnapshot` por regex anclada `^snapshot:\s*(\d{4}-\d{2}-\d{2})\s*$`, sin `yaml.parse`; test con el MANIFEST verbatim del digest |

### 7.1 Follow-ups (registrados, OUT de este ciclo)

| ID | Qué | Condición de desbloqueo |
|---|---|---|
| FU-S7-1 | Diff colapsable override vs baseline | Librería de diff (PF-1 resuelto) o LCS propio en `domain/` con tests de paridad |
| FU-S7-2 | "Congelado desde" / mejoras perdidas por override | `git log` del baseline → `ScriptRunner` → ciclo con Fase 5.5 |
| FU-S7-3 | Comparar HEAD/fecha de la copia registrada vs copia real (mismo repo, dos copias) | Leer objetos git o `spawn` |
| S7b | Mitad JADE (`.append.md` por proyecto) | Este ciclo (B) — lector acotado |
| PF-1 | `npm install` roto → gates con `--no-cache` | Abierto (heredado, 5.º ciclo) |

## 8. Proposed Stories

| # | Title | Complexity | Dependencies | Fichero |
|---|---|---|---|---|
| S7-B | SEC-3 — un solo lector acotado para todo `readFile` del backend | S | None | `docs/process/stories/REQ-20260901-S7-B-sec3-lectura-acotada.md` |
| S7-A | La pestaña Agentes lista los overrides GOLD con su comparación contra el baseline | L (4a backend + 4b frontend) | S7-B | `docs/process/stories/REQ-20260901-S7-A-pestana-agentes-overrides.md` |
| S7-C | La cabecera delata la deriva del `path:` del registry (sin reescribirlo) | M | S7-B | `docs/process/stories/REQ-20260901-S7-C-deriva-registry.md` |

## 9. Verificación 6.8 (la corre el orquestador en navegador contra el vault real)

1. `/projects/sie-integraciones` → Agentes: 1 sección `claude`, snapshot `2026-09-01`, 12 filas (2/8/2); `case-debug` = `no_baseline`; `jira-ticket-sync` = `divergent`.
2. `/projects/camisassis` → sección `antigravity`, 64 filas, todas `not_comparable` o `no_baseline`; ninguna `divergent`.
3. `/projects/kuraka-control` → "Este proyecto no tiene overrides"; cabecera: `branch_differs` (`test/overrides-drift-badge` vs `feat/integration-s1-s9`).
4. Un proyecto con `path` en `/private/tmp/kuraka-*` → cabecera `missing`.
5. `/projects/sie-v2` → badge de snapshot antiguo (2026-08-06).
6. `curl` de `/api/ayllu/doc/agent/po-analyst` sigue 200; el gate de B (grep D-B3) en 0.

## 10. Cobertura R-DERIVA

### 10.1 Prompt del usuario + digest → este REQ

| # | Ítem de la fuente | Disposición | Evidencia |
|---|---|---|---|
| 1 | Decisión 1: solo GOLD; JADE a S7b | INCLUIDO | §2 Out of Scope |
| 2 | Decisión 2: SEC-3 story propia | INCLUIDO | §8 S7-B |
| 3 | Decisión 3: deriva del registry se detecta y muestra | INCLUIDO | I-13, I-14 |
| 4 | A: lista agrupada por categoría | INCLUIDO | I-8 |
| 5 | A: agrupada por plataforma (dos a la vez) | MECANISMO | N3 — 0 proyectos con 2 plataformas en el store; fixture en A |
| 6 | A: nombre, categoría, plataforma por override | INCLUIDO | I-3 |
| 7 | A: "desde cuándo congelado" (snapshot vs última modificación del baseline) | EXCLUIDO | Corrección vinculante del orquestador (C6/N2); FU-S7-2 |
| 8 | A (corregido): divergente / idéntico / sin baseline por hash | INCLUIDO | I-4, D-A3 |
| 9 | A (corregido): fecha de `snapshot` del MANIFEST | INCLUIDO | I-5 |
| 10 | A: diff colapsable "si el coste lo permite; si no, follow-up explícito" | DIFERIDO | FU-S7-1 |
| 11 | B: definir el límite | INCLUIDO | D-B1 |
| 12 | B: qué pasa al excederlo (error tipado, no truncado) | INCLUIDO | D-B2 |
| 13 | B: dónde se aplica (lecturas del vault, para que S7b lea proyectos sin agujero) | INCLUIDO | I-11, §5 (17 sitios) |
| 14 | C: qué se detecta | INCLUIDO | D-C1 |
| 15 | C: cómo se muestra | INCLUIDO | D-C2 |
| 16 | C: qué NO se hace (no reescribir registry) | INCLUIDO | I-15, D-C3 |
| 17 | C: mismo repo, dos copias (HEAD 2026-07-07 vs 2026-08-31) | DIFERIDO | FU-S7-3 — solo rama, no HEAD/fecha |
| 18 | Restricción adr-003 (sin BD, lectura fresca) | INCLUIDO | §3, I-7 `staleTime` solo en cliente |
| 19 | Capas estrictas, domain puro | INCLUIDO | §5 (domain sin fs) |
| 20 | Solo lectura: sin WriteFirewall ni spawn | INCLUIDO | §5 prohibidos, D-C3 |
| 21 | Contención + trampa symlink | INCLUIDO | R3, D-A1 |
| 22 | Contratos zod; `index.ts` cerca del tope | INCLUIDO | I-2 |
| 23 | Vacío no es error | INCLUIDO | I-6 |
| 24 | PRODUCT.md bilingüe/WCAG/teclado | INCLUIDO | I-9 |
| 25 | adr-007: overrides gold, vista solo lectura | INCLUIDO | I-9 |
| 26 | Estado: sin overrides (12/28) | INCLUIDO | I-6 — instancia `projects/kuraka-control/overrides/` |
| 27 | Estado: ruta muerta (9/26) | INCLUIDO | D-C1 — instancia `/private/tmp/kuraka-targets.Fsslrg/claude` |
| 28 | Estado: snapshot rancio (sie-v2) | INCLUIDO | D-A4 |
| 29 | Estado: override sin baseline | INCLUIDO | D-A2 — instancia `sie-integraciones/.../case-debug/SKILL.md` (18 vivas, todas skills; para AGENTS es MECANISMO: 0 agentes custom hoy) |
| 30 | Forma: REQ + 3 stories ≤ 100 líneas, AC en tabla | INCLUIDO | §8, ficheros de stories |
| 31 | R-DERIVA tabla de cobertura | INCLUIDO | §10 |
| 32 | R-CUERPO marcas de confianza | INCLUIDO | todo el documento |
| 33 | No escribir código, no commit | INCLUIDO | ningún fichero fuera de `docs/process/` tocado |

Conteo: 33 ítems enumerables del prompt (3 decisiones + 7 de A + 3 de B + 4 de C + 8 restricciones + 4 estados + 4 de forma) = 33 filas.

### 10.2 REQ (I-1..I-15) → stories

| # | Ítem del REQ | Disposición | Evidencia |
|---|---|---|---|
| I-1 | Endpoint overrides | INCLUIDO | S7-A AC1 |
| I-2 | Contrato en `overrides.ts` | INCLUIDO | S7-A AC2 |
| I-3 | Campos por override | INCLUIDO | S7-A AC2 |
| I-4 | `comparison` por hash | INCLUIDO | S7-A AC4–AC6 |
| I-5 | `snapshot` verbatim | INCLUIDO | S7-A AC7 |
| I-6 | Estados de ausencia | INCLUIDO | S7-A AC8–AC9 (multi-plataforma: MECANISMO, AC3) |
| I-7 | Tab + query lazy | INCLUIDO | S7-A AC10 |
| I-8 | Agrupación visual + Δ líneas | INCLUIDO | S7-A AC11–AC12 |
| I-9 | Copy bilingüe / a11y / solo lectura | INCLUIDO | S7-A AC13–AC14 |
| I-10 | Lector acotado | INCLUIDO | S7-B AC1–AC3 |
| I-11 | 17 sitios | INCLUIDO | S7-B AC4 |
| I-12 | Comportamiento al exceder | INCLUIDO | S7-B AC5–AC7 |
| I-13 | Endpoint registry-path | INCLUIDO | S7-C AC1–AC5 |
| I-14 | Badge en cabecera | INCLUIDO | S7-C AC6–AC8 (AC6 = clasificación pura que alimenta el badge) |
| I-15 | No reescritura | INCLUIDO | S7-C AC9 |

Conteo: 15 ítems In Scope = 15 filas.

## Confidence: HIGH
