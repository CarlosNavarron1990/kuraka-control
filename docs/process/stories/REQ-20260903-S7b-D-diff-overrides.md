# REQ-20260903-S7b-D: La fila de un override `divergent` muestra QUÉ difiere (diff por hunks calculado en el backend)

> Fuente: decisión del usuario en el gate de Fase 3 (2026-09-03) + `SCHEMA-FROZEN-REQ-20260903-S7b.md`
> §1 D7/D8, §2.2, §3.2, §4.2, §5, §6, §7 (I-D1..I-D6). Escrita por `architect-reviewer` (Fase 2.5 omitida).
> Dos batches: **4a backend** (AC1–AC6) → **4b frontend** (AC7–AC10). Va DESPUÉS de A (comparte
> `routes/projectAgents.ts` y `OverridesSection.tsx`). Cifras vivas del freeze: evidencia, no oráculo.

## Description

Como responsable del framework, cuando la pestaña Agentes me dice que un override "diverge del
baseline actual · Δ +66 líneas", quiero desplegar la fila y ver los fragmentos que cambian (con `+`
solo en el override y `−` solo en el vault), calculados en el backend a partir de los dos ficheros que
ya lee para comparar hashes, sin que viajen los ficheros enteros y sin que un par patológico bloquee
el proceso. Un override sin baseline real (`no_baseline`, `not_comparable`) no tiene diff: la vista
lo dice, no lo inventa.

## Acceptance Criteria

| # | Criterio | Verificación |
|---|---|---|
| AC1 | `backend/package.json` gana `diff@^9.0.0` (0 deps, BSD-3, tipos incluidos). `domain/overrideDiff.ts` puro: `DIFF_CONTEXT_LINES = 3`, `MAX_DIFF_INPUT_LINES = 4000`, `MAX_DIFF_OUTPUT_LINES = 2000`; `diffTexts(baseline, override)` → `{ hunks, truncated }` con `structuredPatch` (freeze §3.2): input sobre cota → `[]` + `truncated` SIN llamar a `structuredPatch`; output sobre cota → hunks enteros hasta la cota + `truncated`; `lines[].kind ∈ context\|add\|del`, `text` sin prefijo | 6 tests de dominio (spy sobre `structuredPatch` en el caso input-cap) |
| AC2 | Contrato `packages/contracts/src/overrideDiff.ts` exacto (freeze §2.2): `OverrideDiffQuery`, `DiffLineKind`, `DiffLine`, `DiffHunk`, `OverrideDiffResponse { name, platform, rel_path, baseline_rel_path, comparison, baseline_lines, override_lines, hunks, truncated, empty }`; `ERROR_CODE.PATH_FORBIDDEN` añadido; re-export en `index.ts` (≤ 400) | zod parse en tests |
| AC3 | `repositories/overrideDiffReader.ts` `readOverridePair(projectDir, vaultRoot, platform, rel)`: `platform` se busca entre los dirents `isDirectory()` de `readdir(<projectDir>/overrides)` y se usa `dirent.name` (nunca el valor del request); `rel` pasa los pasos 1–5 de `readLayerFile` (NUL/absoluto/`C:\`/`..` → `FORBIDDEN`; realpath ambos lados; contención `realRoot + path.sep`; `isFile()`); primer segmento ∉ `OverrideCategory` → `NOT_FOUND`. Sentinels `"BAD_REQUEST" \| "FORBIDDEN" \| "NOT_FOUND"` | 8 tests (symlink fuera del store plantado → FORBIDDEN) |
| AC4 | Lecturas por `readBufferBounded`/`readTextBounded`; `hash12` exportado desde `overridesReader.ts` (renombrar `_hash12`); `comparison = compareOverride(...)` (S7 D1, función total); baseline se lee SOLO si `platform === "claude"` y existe (D1.a); `divergent` → `diffTexts`; cualquier otro estado → `hunks: []`, `empty: true`, 200 | test: fixture `antigravity` → 1 sola lectura (spy `readTextBounded`) |
| AC5 | `GET /api/projects/:name/overrides/diff?platform=&path=` en `routes/projectAgents.ts` (router hermano, freeze §5): `OverrideDiffQuery.safeParse(req.query)` falla → `400 BAD_REQUEST` ANTES de tocar el registry; `FORBIDDEN` → `403 PATH_FORBIDDEN`; proyecto/plataforma/fichero ausente → `404 NOT_FOUND`; `VaultUnreadableError` → 500; códigos desde `ERROR_CODE`. `rel_path` del body = rel validado; ninguna ruta absoluta en el body (I-D5) | `fetch` contra `createApp` en puerto efímero (idiom `backend/tests/projects.test.ts`): 200 · 400 ×2 · 403 ×3 · 404 ×2 · body sin `projectDir` |
| AC6 | Solo lectura (CAL-A del freeze §9 sobre los 3 ficheros nuevos → exit 1) y CAL-1 (token `readFile` solo en `boundedRead.ts`) | greps pegados con sus dos direcciones |
| AC7 | `frontend/src/api/overrideDiff.ts` `fetchOverrideDiff(name, platform, relPath)` (patrón `api/projectOverrides.ts`, `encodeURIComponent` en los 3 valores) | test de URL |
| AC8 | `OverrideDiffView.tsx` NUEVO (≤ 200 LOC, render ≤ 120): `useQuery(["override-diff", name, platform, rel_path], staleTime: Infinity, enabled: open)`; hunks en un `<pre>` con cabecera `@@ −old,n +new,m @@` (`var(--text-3)`) y líneas con signo en TEXTO (`+`/`−`/espacio) + color por token (`add` `var(--jade)`, `del` `var(--accent)`, `context` `var(--text-3)`); leyenda "+ solo en el override · − solo en el vault" (EN subtítulo); paneles `truncated` / `identical` / `no_baseline`+`not_comparable` / `unreadable` / cargando / error con los textos del freeze §6; display-map exportado (LL-009); 0 botones | 6 tests RTL |
| AC9 | `OverridesSection.tsx` (extraído en A 4b): `OverrideRow` de una entrada `divergent` se envuelve en `<details>` cuyo `summary` es la fila actual y cuyo cuerpo monta `OverrideDiffView` SOLO al abrir (cerrado → 0 fetch); las filas no-`divergent` no cambian; `OverridesSection` ≤ 300 LOC | RTL: abrir → 1 fetch; cerrar/abrir → 0 refetch; fila `no_baseline` sin `<details>` |
| AC10 | Copy bilingüe ES-primero, teclado nativo (`<details>`), foco visible; sin cifras vivas en tests (I-A6 de S7) | a11y test + grep de nombres del store en tests → 0 |

## API Contract

`GET /api/projects/:name/overrides/diff?platform=<p>&path=<rel>` — freeze §2.2 / §5.

## Files to Create/Modify

| File | Action | Description |
|---|---|---|
| `backend/package.json` · `package-lock.json` | MODIFY | `diff@^9.0.0` |
| `packages/contracts/src/overrideDiff.ts` · `index.ts` | CREATE · MODIFY | contrato + `PATH_FORBIDDEN` + re-export |
| `backend/src/domain/overrideDiff.ts` (+ test) | CREATE | `diffTexts` + cotas |
| `backend/src/repositories/overrideDiffReader.ts` (+ test) | CREATE | contención 5 pasos + lectura del par |
| `backend/src/repositories/overridesReader.ts` | MODIFY | `_hash12` → `export function hash12` (3 call sites) |
| `backend/src/services/overrideDiff.ts` (+ test) | CREATE | `findProjectDirByName` → reader → respuesta |
| `backend/src/routes/projectAgents.ts` (+ `backend/tests/projectAgents.test.ts`) | MODIFY | ruta de diff (el fichero nace en A) |
| `frontend/src/api/overrideDiff.ts` · `components/OverrideDiffView.tsx` (+ test) | CREATE | fetch + vista |
| `frontend/src/components/OverridesSection.tsx` (+ test) | MODIFY | `<details>` en filas `divergent` |

## Dependencies

S7b-A (router hermano y `OverridesSection.tsx` existen). Independiente de B/C/E.

## Technical Notes

- Caso peor vivo hoy: `bol-cert-no-deudor skills/kuraka.md` 362 vs 544 líneas → 16 hunks / 307 líneas / 3,6 ms; la reescritura completa `sie-integraciones agents/story-refiner.md` → 1 hunk / 365 líneas. 3000 vs 3000 → 692 ms; de ahí 4000/2000 (freeze CAL-D).
- Dirección: vault = old, override = new. No invertir: la leyenda y los colores dependen de ello.
- `readLayerFile` no se reutiliza (raíz distinta, contrato S4 con `too_large`); se replica el algoritmo de contención, no el código.
- Prohibido: cache en backend, `fs.readFile` directo, cualquier escritura, tocar `routes/projects.ts` más allá del `export` que A ya hizo.

## Confidence: HIGH
