# REQ-20260901-S7-B: SEC-3 — un solo lector acotado para todo `readFile` del backend

> Fuente: `REQ-20260901-S7-agentes-overrides.md` §6.2 (D-B1..D-B3), I-10..I-12.
> Follow-up aplazado 4 ciclos (`REQ-20260824-INT-s1-s9.md:268`; RETROs INT/S9B/S9C
> verifican ausente con `grep -c 'MAX_.*SIZE' aylluRepository.ts` = 0). **Va PRIMERO**:
> A y C consumen el helper desde su primera línea.

## Description

Como control plane que lee ficheros que no controla (vault + ruta registrada de cada
proyecto), quiero que TODA lectura pase por un lector que hace `stat` antes de leer y
rechaza con error tipado lo que supera 1 MiB, para que un fichero enorme nunca se
convierta ni en 200 MB en memoria ni en dato truncado parseado como verdad — y para
que S7b pueda leer ficheros de proyecto por el mismo camino.

Hoy solo `layerReader.ts:33-370` acota (`LAYER_FILE_MAX_BYTES`, stat-before-read)
`[VERIFICADO]`; los otros 16 sitios leen sin cota. Calibración: el mayor fichero que
lee algún endpoint hoy es 81.716 B; el mayor del store 229.911 B (nadie lo lee)
`[VERIFICADO stat]` — 1 MiB no rechaza nada vivo.

## Acceptance Criteria

| # | Criterio | Verificación |
|---|---|---|
| AC1 | `backend/src/repositories/boundedRead.ts` exporta `MAX_READ_BYTES = 1_048_576`, `class FileTooLargeError extends Error { size_bytes; max_bytes }`, `readTextBounded(absPath): Promise<string>` y `readTextBoundedSync(absPath): string` | test unitario con tmp dir |
| AC2 | Ambas variantes hacen `stat` ANTES de leer; si `size > MAX_READ_BYTES` lanzan `FileTooLargeError` y **nunca llaman a `readFile`** | test: fichero de `MAX+1` bytes → throw; espía cuenta 0 lecturas |
| AC3 | ENOENT/EACCES/no-regular-file se propagan tal cual (el helper NO los traga: cada consumidor conserva su degradación actual) | test: ruta inexistente → rethrow con `code === "ENOENT"` |
| AC4 | Los 17 sitios migran: `cyclesReader.ts:68,85,97` · `projectRegistry.ts:65,138` · `triageReader.ts:56` · `aylluRepository.ts:68,94,158` (sync) · `projectReader.ts:49,84,108` · `triageActions.ts:94,109` · `layerReader.ts:370` (+ `:33` pasa a `LAYER_FILE_MAX_BYTES = MAX_READ_BYTES` importado) | grep `readFile` en `backend/src` (`*.ts`, excluyendo `*.test.ts` y `boundedRead.ts`) → **solo** `aylluRepository.ts:4-5` (comentarios). Calibrado hoy: 17 código + 2 comentarios; control positivo: ≥ 2 hits en `boundedRead.ts` |
| AC5 | Documento único: `routes/ayllu.ts` mapea `FileTooLargeError` → `500 { error: { code: "FILE_TOO_LARGE", message, detail: { size_bytes, max_bytes } } }`; `ERROR_CODE.FILE_TOO_LARGE` añadido en `packages/contracts/src/index.ts:344-348` | supertest con vault tmp y doc > cap |
| AC6 | Lectura por elemento (ciclos, registry, triage, projectReader): el elemento degrada como HOY (`null`/skip) **y** escribe `[boundedRead] too large: <path> (<size> B > <max> B)` en stderr | test: un RETRO de `MAX+1` bytes → `retro: null` + stderr contiene la línea; el resto del ciclo intacto |
| AC7 | Ningún sitio trunca (`slice`, `subarray` con fin, `highWaterMark`) para "salvar" una lectura grande | grep `slice`/`subarray` en `boundedRead.ts` → 0 (control positivo: `layerReader.ts` `subarray(0, BINARY_SAMPLE_BYTES)` sigue existiendo — es muestreo post-lectura de un fichero ya dentro del cap, no truncado) |
| AC8 | `layerReader` conserva su contrato S4 (`200 + too_large: true`, `content: null`) — sus tests SEC6 siguen verdes sin cambios de aserción | suite `layerReader.test.ts` verde |
| AC9 | El helper usa `import fs from "node:fs"` (default) para la variante sync — pin F-2 de `aylluRepository.ts:3-6`; `node:fs/promises` para la async | revisión + tests ayllu verdes |
| AC10 | Gates backend (test, lint, typecheck) en 0 con `--no-cache`; 656 tests base conservados + nuevos | orquestador, cada gate sin pipe, exit code propio (T7) |

## API Contract

Solo cambia `/api/ayllu/doc/:kind/:id`: añade `500 FILE_TOO_LARGE`. Sin cambio en
`LayerFileResponse`, `ProjectCyclesResponse`, `ProjectListResponse`, triage.

## Files to Create/Modify

| File | Action | Description |
|---|---|---|
| `backend/src/repositories/boundedRead.ts` (+ `.test.ts`) | CREATE | helper + error + constante |
| `backend/src/repositories/{cyclesReader,projectRegistry,triageReader,aylluRepository,projectReader,layerReader}.ts` | MODIFY | sustituir `readFile*` por el helper; stderr en degradación |
| `backend/src/services/triageActions.ts` | MODIFY | `:94,:109` |
| `backend/src/routes/ayllu.ts` (+ test) | MODIFY | mapa `FileTooLargeError` → 500 |
| `packages/contracts/src/index.ts` | MODIFY | `ERROR_CODE.FILE_TOO_LARGE` |

## Dependencies

Ninguna. Desbloquea S7-A, S7-C y S7b.

## Technical Notes

- Un solo lector = el análogo de "un solo writer" (`fs-and-vault-safety.md` §1). No
  se toca `writeFirewall.ts` (usa `realpath`, no `readFile`).
- `triageActions.ts:94,109` leen el card recién escrito por el firewall (read-after-write);
  migran igual — la regla no tiene excepciones.
- grep `spyOn(fs` en `backend/src/**/*.test.ts` → 0 `[VERIFICADO]` (control positivo: el
  comentario `aylluRepository.ts:5` menciona el patrón): ningún test mockea `readFile`
  sin `stat`, así que el `stat` previo no rompe fixtures.
- rules/18: extracción legítima — 7 ficheros / 17 sitios consumidores.

## Confidence: HIGH
