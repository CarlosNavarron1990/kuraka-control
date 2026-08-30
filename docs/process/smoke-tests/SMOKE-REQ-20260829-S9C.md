# SMOKE-REQ-20260829-S9C — paridad visual (Fase 6.8)

**Fecha:** 2026-08-30 · **Rama:** `feat/integration-s1-s9`
**Ejecutor:** orquestador, Chromium real vía Playwright MCP, contra el vault real

## 1. Outcome

> `/ayllu` alcanza paridad visual con el prototipo: nodo rico, color por tier de
> modelo, aristas animadas, atenuado con salvaguardas y tipografía propia.

## 2. Veredicto: **PASS**

## 3. Verificado en el DOM (no de una captura)

### Nodo rico — `po-analyst`
```
texto visible : po-analyst · FABLE · 1 · ◆requirement-consistency-check · ◆analyze-requirement · 60⟳
borde         : rgb(255,184,77)          = --leg (tier fable), verbatim del prototipo
glow          : 0 0 14px srgb(1 .72 .30 / .25)
fuente del id : "Spline Sans Mono"       auto-hospedada, cargó
aria-label    : "agente po-analyst · modelo fable · fase 1 · máx 60 turnos ·
                 skills precargadas: requirement-consistency-check y analyze-requirement"
aria-hidden   : ◆…, ◆…, 60⟳              los glifos NO llegan al lector de pantalla
```

### Los 4 tiers, con su color exacto

| Agente | Modelo | Borde medido | Token |
|---|---|---|---|
| po-analyst | fable | `rgb(255,184,77)` | `--leg` ✅ |
| amauta | opus | `rgb(192,132,252)` | `--epi` ✅ |
| story-refiner | sonnet | `rgb(108,184,242)` | `--rar` ✅ |
| migration-reviewer | haiku | `rgb(134,221,152)` | `--com` ✅ |

23 nodos de agente presentes.

### Los negativos solo aparecen cuando muerden
`migration-reviewer` → aria incluye **"· sin escritura"** (tiene `Write` en `disallowed`).
`po-analyst` → sin candado ni marca de memoria: no corresponden. Regla del freeze §F2 cumplida.

## 4. Otros checks

| # | Afirmación | Resultado |
|---|---|---|
| 1 | Gates | ✅ los 4 en exit 0 · **804 tests** (604 backend + 200 frontend, desde 151) |
| 2 | Fuentes auto-hospedadas | ✅ 5 woff2 en `frontend/src/theme/fonts/`, cero Google Fonts en runtime |
| 3 | Ningún hex crudo fuera de `tokens.css` | ✅ 0 en componentes del grafo (**control positivo**: `tokens.css` tiene 56) |
| 4 | Caps de LOC | ✅ todos los fuente bajo 300; `GraphCanvas.tsx` 277, `graphLayout.ts` 286 |
| 5 | Válvulas del freeze usadas | ✅ `graphDecor.ts` (111), `graphSelection.ts` (99), `GraphEdgesLayer.tsx` (120) |
| 6 | Bytes NUL | ✅ 0 |
| 7 | Errores de consola | ✅ solo `favicon.ico` 404, preexistente y benigno |

## 5. Lo que el freeze evitó ANTES de que ocurriera

Tres hallazgos de la Fase 3 que, sin ella, habrían aparecido a mitad de implementación:

- **H1** — `graphLayout.ts` estaba en 297/300 y la decoración sumaba +35–45 LOC: habría reventado el cap. La válvula `graphDecor.ts` venía pre-autorizada, así que la Fase 4b no tuvo que decidir en vuelo (es lo que sí pasó dos veces en S9-B).
- **H4** — el MODIFY de `NodeDetailPanel` estaba marcado "condicional", pero el panel **no** listaba relaciones de grafo: sin él no existía la salvaguarda 3 de D4. Verificado y vuelto firme.
- **H5** — dos filas de R-DERIVA decían `INCLUIDO` para las etiquetas de arista, pero **ninguna arista lleva label** hoy (`GraphEdge` no tiene la prop; `AylluEdge` no transporta texto). Era un **INCLUIDO nominal**. Reclasificado como MECANISMO, con la instrucción explícita de que **este smoke no debe buscar etiquetas visibles** — sin eso yo habría reportado un falso defecto.

## 6. R-DERIVA — primera aplicación completa

Tabla de cobertura del REQ: **46 filas numeradas sin huecos, 45 INCLUIDO · 0 EXCLUIDO · 1 DIFERIDO**,
más la fila `estructura:` que preserva la jerarquía de S9-B.

Count check del orquestador **con la fuente abierta**, y verificación del único diferido:
```
AylluEdge = { from, to }                    <- sin `kind`: .edge.cond NO es derivable
AylluSkillLink.kind = enum[preloaded|uses]  <- control positivo: otro sí lo tiene
```
El diferido está fundado en datos, no en conveniencia. La auditoría de cobertura (no el
reconteo) encontró el único `INCLUIDO` nominal: H5.

## 7. Evidencia

`s9c-paridad.png`
