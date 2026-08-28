# SMOKE-REQ-20260825-S9B — jerarquía del canvas (Fase 6.8)

**Fecha:** 2026-08-28 · **Rama:** `feat/integration-s1-s9`
**Ejecutor:** orquestador, Chromium real vía Playwright MCP, contra el vault real

## 1. Outcome

> `/ayllu` muestra la jerarquía real del sistema Kuraka —regiones con título y el
> ciclo ordenado por fase— **derivada de lo que instala `kuraka mount`**, no de
> coordenadas copiadas del prototipo.

## 2. Veredicto: **PASS** (tras 3 fix-runs que el propio smoke motivó)

## 3. Verificado

| # | Afirmación | Resultado |
|---|---|---|
| 1 | 5 regiones con título | ✅ Ciclo · Entrada · On-demand · Comandos · Sin clasificar |
| 2 | Ciclo ordenado por fase | ✅ `po-analyst → story-refiner → test-engineer → architect-reviewer → backend-developer → code-reviewer → security-reviewer → e2e-tester → deployment-verifier → final-auditor` |
| 3 | Bifurcaciones del prototipo | ✅ `frontend-developer` bajo `backend-developer` (4a/4b); `migration-reviewer` bajo `code-reviewer` (ambos fase 5) |
| 4 | Clasificación desde el mount | ✅ 12 cycle / 3 entry / 7 on-demand / 1 unclassified, contra el vault real |
| 5 | **Cero ids cableados** | ✅ los 23 ids ausentes de `graphLayout.ts`, **con control positivo** (el mismo bucle los encuentra en `kuraka.md`) |
| 6 | Encuadre inicial | ✅ escala aplicada **0.4456** vs 0.447 esperada |
| 7 | Todas las regiones en viewport | ✅ las 5 con `dentro: true`, medido en el DOM |
| 8 | Toggles | ✅ skills OFF por defecto, comandos ON; `<button aria-pressed>` |
| 9 | Errores de consola | ✅ 0 |
| 10 | Gates | ✅ los 6 en exit 0 · **755 tests** (604 backend + 151 frontend) |

## 4. Los tres defectos que encontró este smoke — ninguno detectable por tests

**jsdom no tiene motor de layout.** En los tres casos la suite estaba verde.

| # | Defecto | Medición | Fix |
|---|---|---|---|
| 1 | Layout desproporcionado | alto 4804px, relación 1.66, fitScale **0.13** → ilegible | grilla derivada para skills/comandos → 1696px, 0.59, **0.38** |
| 2 | Columna vacía en la grilla | 14 comandos / 8 columnas → última columna vacía; backdrop 288px más ancho que su contenido | recomputar `columnCount` tras `rows` |
| 3 | Encuadre con escala transitoria | aplicada **0.646** vs 0.447 correcta (44% de más) | el snap se re-aplica hasta la primera interacción, en vez de latchear el primer valor |

El defecto 1 lo había **predicho** el propio implementador y lo dejó escrito como
decisión revisable. El 2 y el 3 solo aparecieron **midiendo**: el 2 es aritmética
de grilla, el 3 se leyó del `transform` del DOM.

## 5. Dos premisas falsas del material, detectadas abriendo el código

- El **orquestador** afirmó que `ayllu-parity.test.ts` compara campo a campo. Falso:
  `:76` declara `agents: Array<{ id: string }>`. Añadir `region` no podía romperlo.
- El **freeze** afirmó que `readSkillRaw` envuelve errores en tipos. Falso: es
  `fs.readFileSync` pelado (`aylluRepository.ts:67-69`), lanza `ENOENT` crudo.

Las dos las detectó un agente leyendo el cuerpo, no el comentario (R-CUERPO).

## 6. Hallazgo honesto

**`pattern-detector` aparece en "Sin clasificar"** y eso es correcto: no figura en
ninguna tabla de `kuraka.md`. Es un **gap del vault**, no un defecto de la app.
Agregarlo a la tabla de on-demand y la app lo reubica sola, sin tocar código
(follow-up FU-S9B-1).

## 7. Evidencia

`s9b-regiones.png` (primer render, over-zoom) · `s9b-final.png` (tras fix 1) ·
`s9b-cerrado.png` (tras fix 2, sin encuadrar) · `s9b-ok.png` (final, todo dentro)
