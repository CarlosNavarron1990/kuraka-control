# REQ-20260903-S7b-A: La pestaña Agentes muestra la capa JADE (`.append.md`) con la procedencia del ciclo

> Fuente: `REQ-20260903-S7b-capa-jade-append.md` §6.1 (D-A1..D-A6), I-1..I-10, N1–N3, N7.
> Cifras vivas citadas del REQ/INPUT — no re-medir; ninguna entra a un AC como literal.
> Dos batches del MISMO story: **4a backend** (AC1–AC8) → **4b frontend** (AC9–AC13).
> Usa S7-B (`readTextBounded`) ya entregado; independiente de S7b-B/C.

## Description

Como responsable del framework, quiero ver en la pestaña Agentes de un proyecto qué ajustes
ADITIVOS tiene cada agente (`<path>/.claude/project/agents/<n>.append.md`), qué secciones añaden
y qué ciclos citan (`REQ-…`/`RETRO-REQ-…`) resueltos contra los ciclos archivados del store, para
contestar "¿qué fallo provocó este ajuste?" sin abrir el fichero — y abrirlo bajo demanda. Un
append NO congela el agente (sigue recibiendo mejoras); la UI lo distingue del override gold.
Lo que esta story NO afirma: causalidad ("este ciclo causó este ajuste"); solo "cita el ciclo X".

## Acceptance Criteria

| # | Criterio | Verificación |
|---|---|---|
| AC1 | `GET /api/projects/:name/agent-appends` → `200 ProjectAppendsResponse`; no registrado → `404`; `projects/` ilegible → `500 VAULT_UNREADABLE`; vía `withRegisteredProject` (`routes/projects.ts:40-86`). Si `projects.ts` > 400 LOC → router hermano `routes/projectAppends.ts` montado en `index.ts:38` (N7) | supertest con vault tmp + proyecto tmp |
| AC2 | Contrato `packages/contracts/src/appends.ts` (re-export en `index.ts`): `AppendRefKind = z.enum(["req","retro","lesson"])` · `AppendRefResolution = z.enum(["resolved","ambiguous","unresolved","not_applicable"])` · `AppendRef { ref, kind, first_line: int, occurrences: int, resolution, cycle: string\|null }` · `AgentAppend { agent, rel_path, size_bytes: int\|null, lines: int\|null, headings: string[], refs: AppendRef[], framework_agent_exists: bool, readable: bool }` · `AppendsState = z.enum(["ok","no_agents_dir","path_missing","unverified"])` · `ProjectAppendsResponse { name, registered_path, state, entries, empty, truncated }`. Sin campo `content` | zod parse en tests; `index.ts` ≤ 400 |
| AC3 | Reader (`repositories/appendsReader.ts`): `!isAbsolute(summary.path)` → `state: unverified` + stderr (patrón `registryPathProbe.ts:48-51`); `stat(path)` ENOENT/ENOTDIR → `path_missing`; `readdir(<path>/.claude/project/agents)` ENOENT → `no_agents_dir`; solo dirents `isFile()` con nombre `^[A-Za-z0-9_-]+\.append\.md$` (symlinks y otros ficheros ignorados); `MAX_APPEND_ENTRIES = 200` → `truncated`; cada fichero por `readTextBounded`; fallo por elemento → fila `readable:false` (`size_bytes/lines: null`, `headings/refs: []`), hermanos siguen | tmp: vivo / muerto / sin dir / symlink plantado / fichero > cap (`FileTooLargeError`) / `README.md` ignorado |
| AC4 | `framework_agent_exists` = `stat(<vault>/agents/<agent>.md).isFile()`; `agent` = stem antes de `.append.md`; `rel_path` = `agents/<agent>.append.md` (POSIX, apto para `/layer/file`). MECANISMO: 36/36 mapean hoy — fixture con agente inexistente | test tmp con 2 appends, uno sin baseline |
| AC5 | `domain/appends.ts` puro: `extractRefs(text)` con regex por token `\bRETRO-REQ-\d{8}[\w-]*\|\bREQ-\d{8}[\w-]*\|\bLL-\d{3}\b`; `ref` normalizado sin prefijo `RETRO-` (kind conserva `retro`); dedupe por `ref`, `first_line` 1-based, `occurrences` total; `extractHeadings` = líneas `^## ` sin prefijo, cap 20 | tabla: 6 casos (dos formas del mismo ciclo, LL, ref en bloque de código, línea repetida, sin refs) |
| AC6 | `resolveRef(ref, cycleDirs)`: `kind=lesson` → `not_applicable`; dirs que son `=== ref` o `startsWith(ref + "-")`: 1 → `resolved` + `cycle`; > 1 → `ambiguous`, `cycle:null`; 0 → `unresolved`. `cycleDirs` = dirnames `isDirectory()` de `<store>/cycles/` (`listCycleDirNames`, ausente → `[]` → todo `unresolved`) | tabla con los dirnames de guai (N3): `REQ-20260812` → 1; `REQ-20260901-DD-1156` → 3; `REQ-20260901-DD-1156-aviso-legal` → 1; `REQ-20260722-DD-ILG` → 0 |
| AC7 | Vacío no es error: `state ≠ ok` o 0 ficheros → `200 { entries: [], empty: true }`; `empty` ⇔ `entries.length === 0`; orden `entries` por `agent` asc | 3 tests |
| AC8 | Solo lectura y un solo lector: en los ficheros nuevos `grep -nE "writeFile\|mkdir\|rm(\|spawn\|fs\.readFile" ` → 0 (control positivo: `writeFirewall.ts` y `boundedRead.ts` > 0); CAL a tres direcciones (comentario plantado NO-HIT) | grep en Fase 5 |
| AC9 | `AppendsSection.tsx` NUEVO (≤ 300 LOC, render ≤ 120): `useQuery(["project-appends", name], staleTime: Infinity)`; `AgentsTabContent` lo monta ANTES de la sección gold y cambia ≤ 20 líneas (si > 300 LOC, extraer `OverridesSection.tsx` sin cambiar comportamiento); ambas secciones con `GovernanceBadge` (jade / gold) | RTL: click tab → 1 fetch appends + 1 overrides; cambio de tab y vuelta → 0 refetch |
| AC10 | Fila: `agent` (mono) · `GovernanceDot` jade · `N líneas` · chips por `ref` con `title` = `cycle` (resolved) / "N ciclos coinciden" (ambiguous) / "sin ciclo archivado" (unresolved) / "lección del proyecto" (lesson); badge `warning` "el framework no tiene este agente" si `!framework_agent_exists`; `readable:false` → badge `warning` "ilegible". Display-map de `resolution` exportado (LL-009) | test: 4 resoluciones → 4 labels; fila ilegible |
| AC11 | `<details>` por agente con `summary` = fila; al abrir monta `LayerPreview name selectedRel={rel_path}` (cuerpo por `/layer/file`, cache compartida con Project Layer); cerrado → no monta | RTL: abrir → 1 fetch layer-file; `headings` visibles como lista bajo la fila |
| AC12 | Cabecera jade: "Ajustes del proyecto (jade): fragmentos aditivos al prompt — el agente sigue recibiendo mejoras del framework" + subtítulo EN; nota "Leído de `<registered_path>`" y, reusando `useQuery(["registry-path", name])` (sin fetch extra si ya está en cache), aviso cuando `status ≠ ok` con el label de `RegistryPathBadge`'s display-map. Copy S7 de la sección gold intacto | snapshot de texto; test cross-tab (patrón `crossTabQuerySharing.test.tsx`) |
| AC13 | Estados: `path_missing` → "La ruta registrada no existe en disco" · `no_agents_dir`/vacío → "Este proyecto no tiene ajustes de agente" · `unverified` → "Ruta sin verificar" · `truncated` → aviso; todo bilingüe ES-primero; `<details>` nativo (teclado), foco visible, badges con texto; `queryAllByRole("button")` en la sección = 0 | 4 tests de estado + a11y |

## API Contract

`GET /api/projects/:name/agent-appends` — AC2. `/layer/file` y `/registry-path` sin cambio.

## Files to Create/Modify

| File | Action | Description |
|---|---|---|
| `packages/contracts/src/appends.ts` · `index.ts` | CREATE · MODIFY | contrato + re-export |
| `backend/src/domain/appends.ts` (+ test) | CREATE | `isAppendFile`, `agentFromFile`, `extractHeadings`, `extractRefs`, `resolveRef`, `sortAppends` |
| `backend/src/repositories/appendsReader.ts` (+ test) | CREATE | guard, readdir, `readTextBounded`, stat vault, `listCycleDirNames` |
| `backend/src/services/projectAppends.ts` (+ test) | CREATE | `findProjectByName` (path) + `findProjectDirByName` (store) → reader → domain |
| `backend/src/routes/projects.ts` (+ test) | MODIFY | ruta (o router hermano, AC1) |
| `frontend/src/api/projectAppends.ts` · `components/AppendsSection.tsx` (+ test) | CREATE | fetch + sección jade |
| `frontend/src/components/AgentsTabContent.tsx` (+ test) | MODIFY | monta la sección; etiquetas de gobernanza |

## Dependencies

S7-B (entregado). Independiente de S7b-B y S7b-C.

## Technical Notes

- Dos raíces distintas y ambas del registry: `summary.path` (proyecto, fuera del vault — Fase 5.5) y `findProjectDirByName` (store del vault, para `cycles/`). `:name` nunca se concatena a un path.
- El listado LEE los ficheros (para refs/H2) pero no los devuelve (D-A2): el cuerpo viaja solo al abrir.
- `LayerPreview` y `layerReader.ts` se consumen sin tocar; el `rel_path` que se le pasa nace del `readdir`.
- Smoke 6.8 (REQ §9): guai 11 filas, `final-auditor` chip `RETRO-REQ-20260812` resuelto; kuraka-control 6 filas / 0 chips; adela `no_agents_dir`.

## Confidence: HIGH
