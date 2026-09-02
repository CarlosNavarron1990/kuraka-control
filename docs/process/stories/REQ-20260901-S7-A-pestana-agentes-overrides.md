# REQ-20260901-S7-A: La pestaña Agentes lista los overrides GOLD con su comparación contra el baseline

> Fuente: `REQ-20260901-S7-agentes-overrides.md` §6.1 (D-A1..D-A5), I-1..I-9, N1–N4.
> Cifras del store citadas del digest y de `REQ §CLARIFY N1` — no re-medir.
> Se implementa en dos batches del MISMO story: **4a backend** (AC1–AC9) → **4b frontend**
> (AC10–AC14). Requiere S7-B (todo `readFile` nuevo nace acotado).

## Description

Como responsable del framework, quiero ver en la pestaña Agentes de un proyecto qué
ficheros del framework tiene sobrescritos (copias enteras en
`<vault>/projects/<slug>/overrides/<plataforma>/{agents,skills,commands}`), por
plataforma y categoría, con un hecho verificable por fila — ¿es idéntico al baseline
actual del vault, diverge, no tiene baseline (custom) o no es comparable (render de
otra plataforma)? — y la fecha del snapshot, porque un override es una copia entera y
mientras exista ese fichero **no recibe mejoras del framework**.

Lo que esta story NO afirma (corrección vinculante, REQ N2): ni "congelado desde X" ni
"N mejoras perdidas" (FU-S7-2). Sin diff (FU-S7-1). Solo lectura: cero acciones.

## Acceptance Criteria

| # | Criterio | Verificación |
|---|---|---|
| AC1 | `GET /api/projects/:name/overrides` → `200 ProjectOverridesResponse`; `:name` no registrado → `404 NOT_FOUND`; `projects/` ilegible → `500 VAULT_UNREADABLE`; mismo guard de `:name` que `routes/projects.ts:247-261`. El dir se resuelve con `findProjectDirByName` (`projectRegistry.ts:117`): `:name` nunca se concatena a un path | supertest con vault tmp |
| AC2 | Contrato en `packages/contracts/src/overrides.ts` (re-export desde `index.ts`): `OverrideCategory = z.enum(["agents","skills","commands"])` (app-owned, D-A5) · `OverrideComparison = z.enum(["identical","divergent","no_baseline","not_comparable","unreadable"])` · `OverrideEntry { category, rel_path, name, hash: string\|null, size_bytes: number\|null, lines: number\|null, baseline_rel_path: string\|null, baseline_exists: boolean, baseline_lines: number\|null, comparison }` · `OverridePlatform { platform: z.string(), snapshot: string\|null, entries }` · `ProjectOverridesResponse { name, platforms, empty }` | `index.ts` ≤ 400 LOC tras el cambio |
| AC3 | Walk: `overrides/` → dirents `isDirectory()` = plataformas (orden alfabético); por plataforma solo entra en `agents/`, `skills/`, `commands/`; ficheros `isFile()` hasta profundidad 3 bajo la categoría; symlinks excluidos (ni `isFile` ni `isDirectory`); `MAX_OVERRIDE_ENTRIES = 500` por plataforma. Fixture con **dos plataformas** (`claude` + `antigravity`) — MECANISMO: 0 instancias vivas (REQ N3) | test con tmp dir; test con symlink plantado → excluido |
| AC4 | Mapeo baseline (`domain/overrides.ts` puro, D-A2): `agents/<n>.md`→`agents/<n>.md`; `commands/<n>.md`→`commands/<n>.md`; `skills/<n>/SKILL.md` y `skills/<n>.md`→`skills/<n>.md`; otro → `null`. `name`: `<n>` en los 4 casos anteriores, `rel_path` sin categoría en el resto | tests de tabla, 6 casos |
| AC5 | `comparison` (D-A3): `platform === "claude"` ∧ baseline existe → sha256 iguales ? `identical` : `divergent`; baseline `null` o no existe → `no_baseline`; plataforma ≠ claude ∧ baseline existe → `not_comparable`; override ilegible/`FileTooLargeError` → `unreadable` (fila conservada, `hash/size_bytes/lines: null`) | tests de tabla, 5 casos |
| AC6 | `hash` = 12 primeros hex de sha256 del fichero almacenado (`node:crypto`; formato del MANIFEST `[VERIFICADO shasum]`); `lines` = nº de `\n` + 1 si no termina en `\n` (0 para vacío); `baseline_lines` igual sobre el baseline; los reads usan `readTextBounded` (S7-B) | test con contenido conocido |
| AC7 | `snapshot`: regex anclada `^snapshot:\s*(\d{4}-\d{2}-\d{2})\s*$` sobre `MANIFEST.md` (leído acotado); sin MANIFEST o sin match → `null`; nunca `yaml.parse` (el MANIFEST no es frontmatter) | test con el MANIFEST verbatim del digest |
| AC8 | Vacío no es error: sin `overrides/`, `overrides/` vacío (instancia `projects/kuraka-control/overrides/`), o plataformas sin ficheros → `200 { platforms: [...], empty: true }` (`empty` ⇔ 0 entries en total) | 3 tests |
| AC9 | Por elemento: un fichero ilegible no tumba la plataforma; una plataforma ilegible (`readdir` falla) se omite con stderr — el resto se sirve | test con dir sin permisos (skip si root) |
| AC10 | `ProjectDetailShell.tsx`: `ActiveTab` + `"agents"`; `INERT_TAB_LABELS` eliminado (`:25,:91-106`); tab "Agentes" interactivo con el mismo estilo que `:69-88`; `AgentsTabContent` con `useQuery(["project-overrides", name], staleTime: Infinity)` lazy (solo montado al activar) | test RTL: click → fetch 1 vez; cambio de tab y vuelta → 0 refetch |
| AC11 | Render: por plataforma una sección con cabecera `Plataforma: <platform> · snapshot <YYYY-MM-DD verbatim> · capturado hace N días` (N por reloj cliente, `lib/overrideStats.daysSince`); badge `warning` "snapshot antiguo" si N > `STALE_SNAPSHOT_DAYS = 14`; sin snapshot → "sin fecha de snapshot". Dentro, `<details open>` por categoría en orden agents → skills → commands con contador `(k)`; categorías vacías se omiten | test con fixture 2 plataformas; test sie-v2-like (> 14 días) |
| AC12 | Fila: `name` (mono) · badge categoría · badge comparación (`identical`→`jade` "idéntico al baseline" · `divergent`→`accent` "diverge del baseline" · `no_baseline`→`muted` "sin baseline (custom)" · `not_comparable`→`neutral` "no comparable (render de plataforma)" · `unreadable`→`warning` "ilegible") · `Δ +N/−N líneas` solo si `lines` y `baseline_lines` no son null · `hash` (`title` = `rel_path`). Display-map exportado desde `AgentsTabContent.tsx` (LL-009) | test: 5 comparaciones → 5 labels |
| AC13 | Copy bilingüe español-primero: cabecera del tab explica la consecuencia — "Un override es una copia entera del fichero: mientras exista, no recibe mejoras del framework" + subtítulo EN; vacío: "Este proyecto no tiene overrides" / "This project has no overrides" + pista "Se capturan al montar (`kuraka-mount.py`) y al cerrar Phase 7"; error: `ErrorPanel` existente | snapshot de texto |
| AC14 | A11y: `<details>/<summary>` nativos (teclado gratis), foco visible con token, badges con texto (no solo color), `aria-label` en contadores; **cero botones de acción** (adr-007: gold, solo lectura) | test: `queryAllByRole("button")` dentro del tab = 0 |

## API Contract

`GET /api/projects/:name/overrides` — ver AC2. Sin cambio en `ProjectDetail`.

## Files to Create/Modify

| File | Action | Description |
|---|---|---|
| `packages/contracts/src/overrides.ts` · `index.ts` | CREATE · MODIFY | contrato + re-export |
| `backend/src/domain/overrides.ts` (+ test) | CREATE | mapeo, `compareOverride`, `parseSnapshot`, `countLines`, orden |
| `backend/src/repositories/overridesReader.ts` (+ test) | CREATE | walk + hash + baseline (usa `readTextBounded`) |
| `backend/src/services/projectOverrides.ts` (+ test) | CREATE | `getProjectOverrides(name, {vaultRoot})` → response \| `"NOT_FOUND"` |
| `backend/src/routes/projects.ts` (+ test) | MODIFY | ruta nueva; ≤ 400 LOC (hoy 297) |
| `frontend/src/api/projectOverrides.ts` · `lib/overrideStats.ts` (+ test) · `components/AgentsTabContent.tsx` (+ test) | CREATE | fetch (patrón `api/projectCycles.ts`), puro, tab |
| `frontend/src/routes/ProjectDetailShell.tsx` | MODIFY | tab activo |

## Dependencies

S7-B (lector acotado). Independiente de S7-C.

## Technical Notes

- Dominio puro: `domain/overrides.ts` recibe `{ rel_path, category, platform, hash, baselineHash }` — sin fs. El reader compone paths SOLO con `projectDir` + nombres de `readdir` (invariante I-1 de `projectRegistry.ts:98-101`).
- Fecha de snapshot: `z.string()` verbatim, nunca `new Date()` para mostrar (`typescript.md` §fechas); `daysSince` parsea SOLO para el cálculo relativo.
- Render ≤ 120 LOC por componente (`function-loc-caps.md`): `AgentsTabContent` (contenedor) + `OverridePlatformSection` + `OverrideRow` en el mismo fichero o hermanos; fichero ≤ 300 LOC.
- Smoke 6.8 (REQ §9): sie-integraciones 12 filas (2/8/2), `case-debug` = `no_baseline`, `jira-ticket-sync` = `divergent`; camisassis 64, ninguna `divergent`.

## Confidence: HIGH
