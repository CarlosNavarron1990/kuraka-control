# REQ-20260901-S7-C: La cabecera delata la deriva del `path:` del registry (sin reescribirlo)

> Fuente: `REQ-20260901-S7-agentes-overrides.md` §6.3 (D-C1..D-C3), I-13..I-15, N5.
> Medido por el orquestador (digest §deriva): `kuraka-control` registra
> `/Users/xmn/Desarrollos/kuraka-control` (rama `test/overrides-drift-badge`) mientras
> el trabajo va por `feat/integration-s1-s9`; **9 de 26** rutas registradas no existen.
> Requiere S7-B (la lectura de `.git/HEAD` nace acotada).

## Description

Como usuario del control plane, quiero que el detalle de un proyecto me diga si la
ruta que el registry apunta existe y desde qué rama está, comparada con la rama del
último respaldo, para no gobernar una copia congelada en julio creyendo que es la
real. Hoy una ruta muerta se disfraza: `getProjectDetail` lee `kuraka.lock` y
`kuraka.config.yaml` desde esa ruta y degrada ENOENT a `null` sin distinguir "no hay
lock" de "no hay proyecto" (`projectDetail.ts:39-41`, `projectReader.ts:12-14`
`[VERIFICADO]`). Esta story no abre una clase de acceso nueva: hace explícito lo que
ya se lee. **No reescribe el registry** (D-C3).

## Acceptance Criteria

| # | Criterio | Verificación |
|---|---|---|
| AC1 | `GET /api/projects/:name/registry-path` → `200 RegistryPathCheck`; no registrado → `404 NOT_FOUND`; `projects/` ilegible → `500 VAULT_UNREADABLE`; mismo guard de `:name` que `routes/projects.ts:247-261` | supertest con vault tmp |
| AC2 | Contrato `packages/contracts/src/registryPath.ts` (re-export en `index.ts`): `RegistryPathStatus = z.enum(["ok","missing","not_directory","branch_differs","unverified"])` (app-owned) · `RegistryPathCheck { name, registered_path: string, exists: boolean, is_directory: boolean\|null, head_branch: string\|null, last_backup_branch: string\|null, last_backup: string\|null, last_mount: string\|null, status }` | zod parse en tests |
| AC3 | Probe (`repositories/registryPathProbe.ts`): `fs.stat(registered_path)` → `exists`/`is_directory`; ENOENT → `exists:false`; otro error → `exists:false` + stderr. La ruta viene de `ProjectSummary.path` (frontmatter del registry), NUNCA del request | test tmp: ruta viva, muerta, fichero-no-dir |
| AC4 | `head_branch`: `readTextBounded(<path>/.git/HEAD)` → `domain/registryPath.parseGitHead`: `ref: refs/heads/<b>` → `<b>`; detached (hash), `.git` fichero de worktree, ausente, `FileTooLargeError` → `null`. Instancia viva: `/Users/xmn/Desarrollos/kuraka-control/.git/HEAD` = `ref: refs/heads/test/overrides-drift-badge` `[VERIFICADO cat]` | tests de tabla, 5 casos |
| AC5 | `last_backup_branch`/`last_backup`: `<vault>/projects/<dir>/backup.yaml` (dir de `findProjectDirByName`, leído acotado, `yaml.parse` default) → `last_branch`/`last_backup` como string o `null`; ausente/malformado → `null`. Instancia: `projects/kuraka-control/backup.yaml` → `feat/integration-s1-s9` / `2026-08-31` `[VERIFICADO]`. `last_mount` viene del summary | test con yaml verbatim |
| AC6 | `classifyRegistryPath` (puro): `!exists`→`missing`; `is_directory === false`→`not_directory`; ambos branches no-null y distintos→`branch_differs`; ambos no-null e iguales→`ok`; cualquier null→`unverified`. Precedencia en ese orden | tests de tabla, 6 casos |
| AC7 | `RegistryPathBadge` en `DetailHeader` (`ProjectDetailShell.tsx:137-138`, junto a `DriftBadge`), query lazy propia `["registry-path", name]`, `staleTime: Infinity`; display-map exportado (patrón `DriftBadge.tsx:16-22`, LL-009): `ok`→`jade` "ruta verificada" · `missing`→`warning` "la ruta registrada no existe en disco" · `not_directory`→`warning` "la ruta registrada no es un directorio" · `branch_differs`→`accent` "copia en rama X · último respaldo desde Y" · `unverified`→`muted` "ruta sin verificar" | test RTL 5 estados |
| AC8 | Consecuencia explicada (PRODUCT.md): `title` y texto visible al foco/hover: "Los tabs Config y Project Layer leen esta ruta; si no es la copia real, lo que muestran está desfasado" + subtítulo EN; badge con texto, no solo color; navegable por teclado (`tabIndex=0`, foco visible) | test a11y básico |
| AC9 | **Nada escribe**: grep `writeFile\|mkdir\|rm(\|spawn` en los ficheros nuevos de esta story → 0 (control positivo: `writeFirewall.ts` → > 0). Sin botón, sin sugerencia de ruta, sin cambio en `registry.md` | grep en Fase 5 |
| AC10 | `ProjectDetail` y sus tests (`projectDetail.test.ts`, S2/S3 congelados) sin cambios | diff vacío en esos ficheros |

## API Contract

Nuevo `GET /api/projects/:name/registry-path` (AC2). `ProjectDetail` intacto.

## Files to Create/Modify

| File | Action | Description |
|---|---|---|
| `packages/contracts/src/registryPath.ts` · `index.ts` | CREATE · MODIFY | contrato + re-export |
| `backend/src/domain/registryPath.ts` (+ test) | CREATE | `parseGitHead`, `classifyRegistryPath` |
| `backend/src/repositories/registryPathProbe.ts` (+ test) | CREATE | `stat`, `.git/HEAD`, `backup.yaml` (todo acotado) |
| `backend/src/services/projectRegistryPath.ts` (+ test) | CREATE | `findProjectByName` + `findProjectDirByName` + probe |
| `backend/src/routes/projects.ts` (+ test) | MODIFY | ruta nueva |
| `frontend/src/api/projectRegistryPath.ts` · `components/RegistryPathBadge.tsx` (+ test) | CREATE | fetch + badge |
| `frontend/src/routes/ProjectDetailShell.tsx` | MODIFY | badge en `DetailHeader` |

## Dependencies

S7-B. Independiente de S7-A (puede ir antes o después; el orden del REQ es B → A → C).

## Technical Notes

- Único sitio del ciclo que toca FUERA del vault: `stat` + `.git/HEAD` en la ruta del
  registry — misma clase que `readLockVersion(summary.path)`. Por eso Fase 5.5 cubre C.
- `branch_differs` NO afirma "copia distinta del mismo repo" (eso requiere objetos git →
  FU-S7-3); afirma solo lo que dicen dos ficheros: `.git/HEAD` y `backup.yaml`.
- Nombre `registry_path` a propósito: `Drift`/`DriftBadge` ya significan deriva de
  versión (glosario "Drift") — no se reutiliza ese contrato.
- `backup.yaml` puede no existir (proyectos nunca respaldados) → `unverified`, sin error.

## Confidence: HIGH
