# Context digest — S9-B: completar A7 del canvas

> Pre-extraído por el ORQUESTADOR el 2026-08-25. Todo reproducido por comando.

## A. Qué falta y por qué `[VERIFICADO]`

`<vault>/ROADMAP-AYLLU-MAP.md` §A7 especificaba **siete** elementos para
`/ayllu`. El ciclo S9 implementó **cinco**:

| A7 pedía | Estado |
|---|---|
| canvas pan/zoom | ✅ |
| nodos arrastrables | ✅ |
| aristas con flujo direccional | ✅ |
| ficha lateral | ✅ |
| visor de prompt (modal) | ✅ |
| **toggles skills/comandos** | ❌ **cero implementados** |
| **aristas ida y vuelta arqueadas** | ❌ rectas |

Comando: `grep -rn -i -e "toggle" -e "showSkills" frontend/src/routes/Ayllu.tsx frontend/src/components/graph/`
→ **0 matches** (control positivo: `Ayllu.tsx` tiene 229 líneas).

## B. CAUSA RAÍZ — un requerimiento derivado que perdió elementos

`docs/process/INPUT-S9-ayllu-map.md:50` (la base sobre la que se construyó S9) dice:

> "canvas pan/zoom, nodos arrastrables, aristas con flujo direccional, ficha
> lateral, visor de prompt"

**Omite los toggles y las aristas arqueadas que el roadmap sí pedía.** El
orquestador tomó el INPUT como fuente completa y **nunca lo cotejó contra el
ROADMAP del que derivaba**. Ningún gate lo detectó porque todos validaban contra
el INPUT, no contra su origen.

**Clase de fallo:** no es un grep con ámbito incompleto (INT-2), sino un
**artefacto derivado que perdió requisitos del original**, sin verificación de
la derivación. Un nivel por encima de la familia CAL.

## C. El síntoma que reportó el usuario

Sin toggles se dibujan los **65 nodos a la vez** (23 agentes + 28 skills + 14
comandos). El grafo es una maraña y no hay forma de aislar el relevo entre
agentes, que es la lectura principal del mapa. SMOKE-1 (el encuadre inicial
mostrando ~4 nodos) es un **síntoma secundario** de la misma causa.

## D. El código actual `[VERIFICADO]`

- `frontend/src/lib/graphLayout.ts:37-56` — `flattenNodes` aplana
  agents+skills+commands en una sola lista con clave compuesta `${kind}:${id}`.
  **La clave `kind` ya existe**: filtrar es trivial, no hay que rediseñar.
- `graphLayout.ts:74` — `computeLayout(map: AylluMap): LayoutPositions`.
  Layout por carriles: agentes agrupados por `**Phase:**` (`:76-82`), y skills y
  commands **cada uno en su propio carril** (`:94-95`).
- `components/graph/GraphEdge.tsx:23-32` — dibuja `<line>` recta.
  Ya distingue `variant: "relay"` (sólida) de `"skill"` (punteada) y usa
  `markerEnd` para la flecha. **Arquear = pasar de `<line>` a `<path>` con
  curva**; la infraestructura de marcador y variante ya está.

## E. Alcance propuesto (frontend puro)

1. **Toggles** skills / comandos (y quizá "solo agentes"). El dato ya viene en
   `kind`; es filtrar antes de `computeLayout` o al renderizar.
2. **Aristas ida-vuelta arqueadas**: cuando existan A→B y B→A, curvarlas en
   sentidos opuestos para que no se superpongan.
3. **SMOKE-1**: encuadre inicial fit-to-content (calcular el bounding box del
   layout y fijar escala/traslación iniciales).

**Sin cambios de backend ni de contratos**: `AylluMap` ya trae `agents`,
`skills`, `commands`, `edges` y `skillLinks`.

## F. Restricciones vigentes del producto

- **Q3 sigue en pie**: NO `localStorage`, NO zustand, NO botón "Reordenar"
  (A9 del roadmap quedó diferido por decisión del usuario). El AC negativo con
  grep sigue activo.
- `PRODUCT.md`: bilingüe (español primero), WCAG 2.2 AA, navegación completa por
  teclado, foco visible, `prefers-reduced-motion`. Los toggles deben ser
  operables por teclado y anunciar su estado.
- Los componentes **nunca** codifican un color: siempre `var(--…)`.

## G. Estado base

Rama `feat/integration-s1-s9`, commit `c3c7edc`. **709 tests** (586 backend +
123 frontend), los 6 gates en exit 0.
Gates con `--no-cache` (PF-1); no correr `npm install`; nunca pipear un gate.
