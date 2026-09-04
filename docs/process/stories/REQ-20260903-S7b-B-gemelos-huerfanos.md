# REQ-20260903-S7b-B: FU-S7-3 — gemelos positivos para los dos espías huérfanos

> Fuente: `REQ-20260903-S7b-capa-jade-append.md` §6.2 (D-B1), I-11, N5, N6; LL-018; `test-evidence-chain.md` EC-T.
> Estado medido este run: `orphan-negatives.py` → exit 1 con
> `ORPHAN backend/src/repositories/boundedRead.test.ts target=fs.readFileSync neg=1 pos=0` y
> `ORPHAN backend/tests/ayllu-routes.test.ts target=fs.readFileSync neg=1 pos=0` `[VERIFICADO]`.
> Va PRIMERA: S7b-C (gate) solo puede nacer verde si esta limpia.

## Description

Como revisor, quiero que las dos aserciones negativas sobre `fs.readFileSync` tengan en su mismo
fichero un gemelo positivo sobre el MISMO objetivo, para que dejen de ser incapaces de fallar:
hoy, si el binding del espía se rompe (import namespace vs default, S7 F#2), el negativo sigue
verde con cualquier implementación. S7 arregló el gemelo del camino asíncrono
(`boundedRead.test.ts:55-61` `[VERIFICADO]`); esta story arregla el síncrono y el de rutas.

## Acceptance Criteria

| # | Criterio | Verificación |
|---|---|---|
| AC1 | `boundedRead.test.ts` (describe `readTextBoundedSync`, `:121`): nuevo test "should call readFileSync exactly once for a file under the cap (positive control for the spy below)" — `vi.spyOn(fs, "readFileSync")` (default import `fs`, `:11`), fichero pequeño, `readTextBoundedSync(file)` → `expect(spy).toHaveBeenCalledTimes(1)`; `mockRestore` | vitest verde; el negativo de `:131-138` intacto |
| AC2 | `ayllu-routes.test.ts`: gemelo positivo sobre `fs.readFileSync` en el camino 200 — en S2.39 (`:142-150`) o en un `it` nuevo del mismo describe, el espía se instala DESPUÉS de calcular `expectedRaw` (que llama `fs.readFileSync` desde el propio test, N6) y ANTES del `fetch`; `expect(spy).toHaveBeenCalled()` tras el 200; `mockRestore`. El negativo S2.40 (`:168-175`) intacto | vitest verde; el `raw` sigue byte-exacto |
| AC3 | Calibración (LL-018, pegada en el reporte): con el binding roto a propósito (cambio temporal `import fs from "node:fs"` → `import * as fs from "node:fs"` en `boundedRead.ts`, revertido antes de terminar) exactamente **2** tests rojos, los dos gemelos nuevos; los dos negativos siguen verdes. Sin ese pegado la story no está DONE | salida de vitest pegada |
| AC4 | Detector limpio: `python3 .claude/project/scripts/orphan-negatives.py $(grep -rlE 'vi\.spyOn\(' backend/src backend/tests frontend/src --include='*.test.ts' --include='*.test.tsx')` → exit 0, `clean: …`; control positivo: el mismo comando sobre una copia tmp del test con el gemelo quitado → exit 1 | comandos pegados con exit |
| AC5 | Solo tests: diff limitado a los dos `*.test.ts`; `boundedRead.ts` y `aylluRepository.ts` sin cambios (el pin F-2 `boundedRead.ts:22-26` sigue) | `git diff --stat` |

## API Contract

Sin cambio.

## Files to Create/Modify

| File | Action | Description |
|---|---|---|
| `backend/src/repositories/boundedRead.test.ts` | MODIFY | gemelo positivo sync |
| `backend/tests/ayllu-routes.test.ts` | MODIFY | gemelo positivo en el camino 200 |

## Dependencies

Ninguna. Bloquea S7b-C.

## Technical Notes

- Mismo objeto en ambos lados: `boundedRead.ts:26` y `aylluRepository.ts` importan `fs` por default (pin F-2); el test espía sobre el mismo default. El gemelo es lo ÚNICO que detecta si eso cambia.
- En `ayllu-routes` el servidor corre en el mismo proceso (`startApp`, definida en `:56`, llamada en `:74` `[VERIFICADO grep]`) — el espía sobre el módulo `node:fs` ve la llamada del handler; si el test usara un proceso hijo el gemelo sería imposible (no es el caso).
- No añadir `not.toHaveBeenCalled` nuevos. No tocar `orphan-negatives.py` (es de C).

## Confidence: HIGH
