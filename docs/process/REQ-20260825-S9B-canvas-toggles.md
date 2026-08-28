# REQ-20260825-S9B-canvas-toggles: Completar A7 del canvas — toggles + aristas arqueadas + encuadre

> Ciclo corto de **completado de alcance perdido**: `/ayllu` dibuja los 65 nodos a la vez
> sin forma de aislar el relevo entre agentes, porque S9 se construyó desde un INPUT que
> omitió dos de los siete elementos del ROADMAP §A7. Frontend puro, sin cambios de
> backend ni contratos. Fase 1+2 COMBINADAS (rules/17 T3 — cambio de UI acotado).
> Stories embebidas en §12. Fuente de evidencia: `docs/process/DIGEST-S9B-canvas.md`
> (todo lo citado `[VERIFICADO digest §X]` fue reproducido por el orquestador — regla 19,
> no re-derivar); lo citado `[VERIFICADO este run]` fue leído por este agente.
> Rama de trabajo: `feat/integration-s1-s9`.

## Workflow Status

Pipeline aprobado: **1+2 combinadas · 4b · 5 · 6.8**

- [x] Phase 1+2: PO Analysis + Story Refinement (combinadas, T3) — ESTE DOCUMENTO
- [ ] ~~Phase 2.5: Test Planning~~ — **SKIPPED**: los tests van embebidos en cada story (mismos archivos de test fixture-driven que ya existen + helpers puros nuevos)
- [ ] ~~Phase 3: Architect Review + freeze~~ — **SKIPPED**: no hay contrato ni schema que congelar — `AylluMap` ya trae `agents`/`skills`/`commands`/`edges`/`skillLinks` `[VERIFICADO digest §E]`; el cambio es composición de UI sobre datos existentes
- [ ] Phase 4b: Implementation (frontend-developer, stories §12 en orden)
- [ ] Phase 5: Code Review (scope-fidelity sobre el set de §7, T9)
- [ ] ~~Phase 5.5: Security Review~~ — **SKIPPED**: sin superficie de seguridad — cero endpoints nuevos, cero fs, cero input persistido; estado de UI en `useState` de sesión
- [ ] ~~Phase 6: Tests (fase dedicada)~~ — **SKIPPED**: los tests se escriben dentro de cada story (ACs de test explícitos); el gate de salida corre las suites igual
- [ ] ~~Phase 6.5: E2E (Playwright)~~ — **SKIPPED**: sin Playwright en el proyecto
- [ ] ~~Phase 6.7: Deploy verification~~ — **SKIPPED**: sin infra de deploy (v1 = localhost)
- [ ] Phase 6.8: Runtime smoke (verifica la outcome sentence de §2, literal, en el navegador)

## 0. GATE0 — requirement-consistency-check

**Veredicto: PROCEED-WITH-NOTES** (0 bloqueantes; 4 decisiones de diseño D1–D4 con
recomendación — el requerimiento delega explícitamente su resolución y se confirman en
este gate; 2 notas).

| # | Check | Resultado |
|---|---|---|
| C1 | DoD / oráculo de aceptación | PASS — outcome sentence §2, verificable en navegador |
| C2 | Decisión reversible sin valor declarado | NOTA→gate — D1–D4 (§6) vienen con recomendación y valor declarado; todas son reversibles en UI y se confirman en este gate, no bloquean el análisis |
| C3 | Traza de comportamiento de origen | PASS — el origen es ROADMAP §A7; el digest §A traza los 7 elementos y marca los 2 faltantes `[VERIFICADO digest §A]` |
| C4 | Trabajo ya existente | PASS — verificado que NO existe: `grep -rn -i -e "toggle" -e "showSkills" frontend/src/routes/Ayllu.tsx frontend/src/components/graph/` → 0 matches, control positivo: `Ayllu.tsx` tiene 229 líneas `[VERIFICADO digest §A]`. Las aristas siguen rectas: `GraphEdge.tsx:23` dibuja `<line>` `[VERIFICADO este run]` |
| C5 | Asunción de forma de datos | PASS — la clave `kind` ya existe en la clave compuesta `${kind}:${id}` (`graphLayout.ts:38-58` `[VERIFICADO este run]`); filtrar no requiere dato nuevo |
| C6 | Contradicción | PASS — la tensión "recalcular layout vs preservar drags" (D2) se disuelve por verificación: los carriles de agentes son posicionalmente independientes de los de skills/commands (§6.2), así que no hay que elegir |
| C7 | Alcance ambiguo | PASS — acotado por digest §E: 3 ítems + OUT explícito (§3) |

**Notas (registradas, se procede):**

- **N1 (jsdom no mide)**: el fit-to-content (D4) necesita el tamaño del contenedor;
  jsdom devuelve rects de 0×0, y este proyecto ya fue mordido por un bug que shippeó
  verde porque jsdom no observaba la distinción (`useCanvasView.ts:6-14`, FIX 4 de S9
  `[VERIFICADO este run]`). Mitigación: la matemática del fit va en helper PURO
  testeado unitariamente; el wiring se verifica en la 6.8 real (R4, §9).
- **N2 (Q3 de S9 sigue vigente)**: el estado de los toggles es `useState` de sesión —
  NADA de `localStorage`, zustand ni botón "Reordenar". Verificado que la base sigue
  limpia: `grep -rn -i "localStorage\|zustand" frontend/src --include="*.ts*"` (sin
  tests) → 0 matches; control positivo: el mismo árbol matchea `useState` en
  `Ayllu.tsx:162` `[VERIFICADO este run]`. El AC negativo con grep sigue activo (§3 OUT).

## 1. Requirement Summary

`/ayllu` dibuja los **65 nodos a la vez** (23 agentes + 28 skills + 14 comandos) sin
forma de aislar el relevo entre agentes — la lectura principal del mapa — y el encuadre
inicial muestra ~4 nodos (SMOKE-1) `[VERIFICADO digest §C]`. Este ciclo completa los dos
elementos de ROADMAP §A7 que S9 no implementó (**toggles de skills/comandos** y
**aristas ida-vuelta arqueadas**) y arregla el encuadre inicial con fit-to-content.
Frontend puro: el dato ya viene completo en `AylluMap` `[VERIFICADO digest §E]`.

## 2. Outcome sentence (verbatim — Phase 6.8 verifica exactamente esta frase)

> **Cuando este ciclo cierre, el usuario abre `/ayllu` y ve el mapa encuadrado
> mostrando completos solo los agentes; activa "Mostrar skills" y "Mostrar comandos"
> usando únicamente el teclado (con el estado anunciado por el lector de pantalla) y
> aparecen esos nodos con sus aristas; y entre dos agentes con relevo mutuo ve dos
> aristas curvadas en sentidos opuestos que no se superponen.**

## 2b. CAUSA RAÍZ — registrada explícitamente (digest §B)

`docs/process/INPUT-S9-ayllu-map.md:50` — la base sobre la que se construyó S9 —
enumera "canvas pan/zoom, nodos arrastrables, aristas con flujo direccional, ficha
lateral, visor de prompt" y **omite los toggles y las aristas arqueadas que
`<vault>/ROADMAP-AYLLU-MAP.md` §A7 sí pedía**. El orquestador tomó el INPUT como
fuente completa y **nunca cotejó la derivación contra su origen**; ningún gate lo
detectó porque todos validaban contra el INPUT, no contra el ROADMAP.

**Clase de fallo: artefacto derivado que perdió requisitos del original, sin
verificación de la derivación.** NO es un bug de implementación (S9 implementó
fielmente su INPUT) ni un grep con ámbito incompleto (INT-2): es **alcance perdido en
la derivación**. Queda nombrado porque es el tipo de fallo que se repite si no se
nombra: cada vez que un ciclo se construya desde un documento derivado (INPUT, digest,
resumen), la derivación debe cotejarse elemento a elemento contra su origen.
Propuesta de fijación estructural en FU-S9B-1 (§11) — fuera de este ciclo (es cambio
de vault, no de esta app).

## 3. Scope

### In Scope

1. **Toggles skills/comandos** (D1, §6.1): dos checkboxes accesibles, agentes siempre
   visibles, default ambos OFF (al abrir se ven solo los 23 agentes).
2. **Filtrado en render** (D2, §6.2): nodos y aristas se filtran por `kind` visible sin
   recalcular el layout ni perder drags de sesión; el índice sr-only (`NodeIndex`)
   refleja el mismo set visible; un nodo seleccionado que se oculta se deselecciona.
3. **Aristas ida-vuelta arqueadas** (D3, §6.3): los pares recíprocos A→B/B→A entre
   aristas de relevo se curvan en sentidos opuestos; el resto queda recto.
4. **Encuadre inicial fit-to-content** (D4, §6.4 — resuelve SMOKE-1): bounding box del
   set visible → escala+traslación iniciales; helper puro en `graphLayout.ts`.
5. Tests de cada punto, fixture-driven, en los archivos de test existentes + los de los
   helpers puros nuevos.

### Out of Scope

- **Persistencia de layout (A9 del roadmap)** — diferida por el usuario en la decisión
  Q3 de S9 y sigue diferida: **NO `localStorage`, NO zustand, NO botón "Reordenar"**.
  El AC negativo con grep sigue activo y este ciclo lo re-verifica en Phase 5 (N2 §0).
  El estado de los toggles también es efímero: `useState`, se resetea al recargar.
- **Cualquier cambio de backend o de contratos** — `AylluMap`, rutas y
  `packages/contracts` intactos `[VERIFICADO digest §E]`.
- Re-encuadre automático al togglear (el fit corre solo al cargar — ver D4; polish
  posible como FU-S9B-2).
- Arquear aristas no recíprocas o `skillLinks` (D3: solo pares recíprocos).
- Backend, `packages/`, `tests/kuraka/`, scripts del vault.

## 4. Table Inventory

N/A — no hay base de datos en este proyecto (adr-003: el filesystem es el store). Sin cambios.

## 5. Affected Endpoints

Ninguno. Cero endpoints nuevos o modificados; el frontend consume el mismo
`GET /api/ayllu/*` vía `useAylluMap` (`Ayllu.tsx:23` `[VERIFICADO este run]`).

## 6. Las cuatro decisiones de diseño — recomendación por decisión

### 6.1 D1 — Forma de los toggles y estado por defecto

**Recomendación: DOS checkboxes independientes — "Mostrar skills (N)" y "Mostrar
comandos (N)" — con los agentes SIEMPRE visibles. Default: ambos OFF.** Razones:

- **Agentes siempre visibles, no toggleables**: toda arista sale de un agente — las de
  relevo son agente→agente y los `skillLinks` son agente→skill
  (`GraphCanvas.tsx:46-63` `[VERIFICADO este run]`). Un mapa sin agentes no tiene
  ninguna arista dibujable: el estado "solo skills" es siempre inservible, y un tercer
  checkbox de agentes solo existiría para producirlo.
- **Checkboxes y no segmented control**: un segmented ("solo agentes / +skills / todo")
  impone un orden — no permite ver comandos sin skills, que es un estado legítimo
  (¿qué comandos invocan a qué agentes?). Dos checkboxes dan los 4 estados y los 4
  significan algo. Accesibilidad gratis: un `<input type="checkbox">` nativo con
  `<label>` visible anuncia estado ("checked/unchecked") a cualquier lector de pantalla
  sin ARIA manual — exactamente lo que PRODUCT.md exige y lo que un botón custom con
  `aria-pressed` obliga a mantener a mano.
- **Default ambos OFF**: la lectura principal es el relevo entre agentes (23 nodos);
  un default que muestre los 65 reproduce literalmente el problema que este ciclo viene
  a arreglar (digest §C). El conteo `(N)` en cada label viene del fixture/mapa vivo,
  nunca hardcodeado.

### 6.2 D2 — Qué pasa con el layout al filtrar

**Recomendación: NINGUNA de las dos opciones planteadas tal cual — filtrar en render
manteniendo el mapa de posiciones completo. No se recalcula el layout Y no quedan
huecos: la disyuntiva es falsa para este layout.** Evidencia:

`computeLayout` construye los carriles como
`[...carriles-de-fase-de-agentes, "skill", "command"]` (`graphLayout.ts:87`
`[VERIFICADO este run]`) y la `x` de cada carril depende solo de su índice
(`graphLayout.ts:98-99`). Los carriles de skills/commands van SIEMPRE al final
(`graphLayout.ts:94-95`), así que **las coordenadas de los agentes son idénticas con o
sin skills/commands en el input** — recalcular produciría byte a byte las mismas
posiciones de agentes, con el único efecto de descartar los drags del usuario. Y
ocultar no deja "huecos" entre agentes: el espacio liberado son los dos carriles
finales, en el borde derecho.

Por lo tanto: `positions` conserva las 65 entradas; la visibilidad se deriva de los
toggles y filtra (a) los nodos por `kind` y (b) las aristas cuyo endpoint esté oculto
(filtro explícito — el guard existente `GraphCanvas.tsx:87` no alcanza porque las
posiciones de los ocultos siguen existiendo). Re-mostrar un `kind` devuelve cada nodo
exactamente donde el usuario lo dejó (mínima sorpresa, coherente con el drag de sesión
de Q3-S9).

### 6.3 D3 — Aristas ida-vuelta arqueadas: ¿todas o solo los pares recíprocos?

**Recomendación: arquear SOLO los pares recíprocos, entre aristas de relevo.** Razones:

- El problema que el arco resuelve — dos aristas superpuestas que se leen como una —
  **solo existe en los pares recíprocos**. Arquear todas es uniformidad sin beneficio y
  con costo: los `skillLinks` punteados son la población más numerosa y curvarlos
  aumenta el ruido del estado "todo visible", que ya es el peor caso.
- El propio ROADMAP §A7 lo pide así: "aristas **ida y vuelta** arqueadas" — el alcance
  original ya era el par recíproco (digest §A).
- Implementación mínima: `buildEdges` (`GraphCanvas.tsx:46-63`) detecta los pares con
  un set de `"from->to"` sobre `map.edges`; asignación determinista del sentido de
  curva por orden canónico (la arista cuyo `from < to` lexicográfico curva hacia un
  lado, la inversa hacia el otro — puro, sin aleatoriedad, coherente con la doctrina
  de `graphLayout.ts:2-4`). `GraphEdge` gana una prop de curvatura y pasa de `<line>`
  a `<path>` con curva cuadrática SOLO cuando hay curvatura; la arista recta conserva
  el `<line>` actual (`GraphEdge.tsx:23-32` — `markerEnd` y la variante
  sólida/punteada ya existen y se reutilizan `[VERIFICADO este run + digest §D]`).

### 6.4 D4 — Encuadre inicial fit-to-content (SMOKE-1): SÍ entra en este ciclo

**Confirmado: entra.** Es chico, es la misma zona de código y es el síntoma que el
usuario reportó primero. Diseño:

- Helper **puro** `computeBounds(positions, visibleKeys)` en `graphLayout.ts` (usa
  `GRAPH_NODE_WIDTH`/`GRAPH_NODE_HEIGHT` ya exportados, `graphLayout.ts:34-35`) →
  bounding box del set **visible** (con default D1 = solo agentes).
- `useCanvasView` acepta un fit inicial: escala = la que hace entrar el bounding box en
  el contenedor (con margen), traslación centrando el contenido. **El piso del clamp de
  zoom pasa a `min(MIN_SCALE, fitScale)`** — hoy `MIN_SCALE = 0.5`
  (`useCanvasView.ts:34` `[VERIFICADO este run]`) y el bounding box de todos los
  carriles de agentes puede requerir menos; sin esta extensión el usuario nunca podría
  volver a la vista completa tras hacer zoom.
- Si el contenedor mide 0×0 (jsdom, o render antes de layout), se conserva la vista
  default actual `{0,0,1}` — sin NaN, sin división por cero (N1).
- El fit corre **una vez al cargar el mapa**; togglear NO mueve la cámara (no arrancar
  la vista de abajo del usuario; coherente con `prefers-reduced-motion`). Re-fit
  automático al togglear = FU-S9B-2, fuera de alcance.

## 7. Affected Services & Repositories (set autorizado — siembra el scope-check de Phase 5)

| Archivo | Acción | Story | Por qué |
|---|---|---|---|
| `frontend/src/components/graph/GraphToggles.tsx` | CREATE | A | Fieldset con los 2 checkboxes accesibles (D1) — componente propio para no inflar `Ayllu.tsx` (límite de LOC por función, precedente FIX 3 de S9) |
| `frontend/src/components/graph/GraphToggles.test.tsx` | CREATE | A | Tests del toggle: render, labels bilingües, estado anunciado, callback |
| `frontend/src/routes/Ayllu.tsx` | MODIFY | A | Estado `useState` de visibilidad; pasa `visibleKinds` a canvas e índice; deselección al ocultar el nodo seleccionado; `NodeIndex` filtrado |
| `frontend/src/components/graph/GraphCanvas.tsx` | MODIFY | A, B | A: filtra nodos/aristas por `visibleKinds` (D2). B: `buildEdges` detecta pares recíprocos y asigna curvatura (D3) |
| `frontend/src/components/graph/GraphEdge.tsx` | MODIFY | B | Prop de curvatura; `<path>` curvo para pares recíprocos, `<line>` intacto para el resto |
| `frontend/src/components/graph/GraphCanvas.test.tsx` | MODIFY | A, B, C | Casos nuevos fixture-driven: filtrado de nodos/aristas, pares recíprocos curvados en sentidos opuestos, wiring del fit |
| `frontend/src/lib/graphLayout.ts` | MODIFY | C | Helper puro `computeBounds` (D4) — colocación inicial en la lib pura compartida, NO refactor (rules/18 §4 excepción: código nuevo directo a destino compartido) |
| `frontend/src/lib/graphLayout.test.ts` | MODIFY | C | Tests unitarios de `computeBounds` (incl. set vacío) |
| `frontend/src/lib/useCanvasView.ts` | MODIFY | C | Fit inicial + extensión del piso de clamp (D4) |

Sin cambios en: `backend/**`, `packages/**`, `GraphNode.tsx`, `NodeDetailPanel.tsx`,
`PromptViewer.tsx`, `frontend/src/api/**`. Cualquier archivo fuera de esta tabla ⇒
BLOCKER de scope en Phase 5.

## 8. Dependencies

- Ninguna dependencia npm nueva; **sin `npm install`** (digest §G). Pan/zoom sigue sin
  librería (doctrina S9, `GraphCanvas.tsx:3-5`).
- Baseline de gates: **709 tests (586 backend + 123 frontend), 6 gates en exit 0**,
  commit `c3c7edc` `[VERIFICADO digest §G]`. Gates con `--no-cache` (PF-1); nunca
  pipeados (T7).
- rules/18 (duplicación): **sin propuesta de extracción** — `computeBounds` es código
  nuevo colocado de entrada en la lib compartida (excepción §4 de la regla, no es
  refactor). No se detectó duplicación existente que convenga extraer en la superficie
  leída.

## 9. Risk Assessment

| # | Riesgo | Severidad | Mitigación |
|---|---|---|---|
| R1 | El fit calcula una escala < `MIN_SCALE` (0.5) y el clamp la pisa: el encuadre "arreglado" sigue cortando el mapa — el síntoma SMOKE-1 sobrevive disfrazado | **Alta** | D4: el piso del clamp pasa a `min(MIN_SCALE, fitScale)`; AC C3 explícito + la 6.8 verifica "agentes completos" en navegador real |
| R2 | jsdom no mide el contenedor (0×0): el wiring del fit puede shippear verde y fallar en navegador — exactamente la clase de bug del FIX 4 de S9 (`useCanvasView.ts:6-14`) | **Alta** | N1: matemática pura en `computeBounds` (unit-testeada); guard 0×0 → vista default; verificación final en 6.8 real, no en jsdom |
| R3 | Ocultar skills deja el panel de detalle abierto sobre un nodo invisible (o el índice sr-only anuncia nodos que el mapa no muestra): incoherencia visual/accesible, violación de paridad WCAG | Media | ACs A6–A7: deselección al ocultar el `kind` del nodo seleccionado; `NodeIndex` filtra por el mismo `visibleKinds` que el canvas |
| R4 | La asignación de sentido de curva no es determinista (o depende del orden de `map.edges`): posiciones/render distintos por corrida, tests flaky | Media | D3: orden canónico lexicográfico `from < to`, puro; test que renderiza dos veces y compara los `d` de los paths |
| R5 | Un test fija 23/28/14 y se rompe al siguiente cambio del vault | Media | Restricción de producto ya vigente (S9 AC 18, `GraphCanvas.tsx:5-8`): TODOS los conteos relativos al fixture; Phase 5 lo verifica con grep de literales |
| R6 | Aristas cuyo endpoint está oculto siguen dibujándose (el guard `GraphCanvas.tsx:87` no cubre este caso porque las posiciones de nodos ocultos persisten — D2) | Media | Filtro explícito de aristas por visibilidad de ambos endpoints (AC A5) + test dedicado |
| R7 | Colisión del puerto `:5174` en la 6.8 (recurrente, 5 ciclos) | Baja | `BACKEND_PORT=5184 make dev` |

## 10. Assumptions

- Los labels visibles van en español primero (PRODUCT.md); los ids de nodos siguen
  siendo los del vault (sin traducir — son identificadores).
- El estado de toggles NO se persiste (N2) — al recargar vuelve al default D1. Es la
  extensión natural de la decisión Q3 de S9 y no requiere re-consulta.
- Las recomendaciones D1–D4 quedan pendientes de confirmación del usuario en ESTE
  gate; las stories de §12 las asumen. Si el usuario elige otra opción en D1 o D3, el
  delta es local a la story afectada (no re-abre el análisis).

## 11. Follow-ups (registrados, OUT de este ciclo)

| ID | Qué | Estado / urgencia |
|---|---|---|
| FU-S9B-1 | Fijación estructural de la causa raíz (§2b): proponer una clase nueva C8 en `requirement-consistency-check` — "requerimiento derivado sin cotejo contra su documento de origen" (INPUT vs ROADMAP, digest vs fuente). Cambio de vault (skill del framework), con aprobación del usuario | Nuevo — alta (la clase de fallo ya costó un ciclo) |
| FU-S9B-2 | Re-encuadre automático (o botón "encuadrar") cuando un toggle ON agrega nodos fuera del viewport actual | Nuevo — polish, baja |
| SMOKE-1 | Encuadre inicial de `/ayllu` | **Se cierra en este ciclo** (D4 / Story C) |
| PF-1 / PF-3 | `npm install` roto / `npm run build` bloqueado | Abiertos — condicionan gates (digest §G) |

## 12. Proposed Stories (embebidas — orden de ejecución: A → B → C)

Secuencial con gates del orquestador entre stories (T6); el developer NO auto-verifica
los gates (T5). C depende de A (el fit encuadra el set *visible*); B es independiente.

### Story A — Toggles de skills/comandos con filtrado en render (D1 + D2)

**Complejidad**: M · **Dependencias**: ninguna

| AC | Criterio |
|---|---|
| A1 | `GraphToggles.tsx` (CREATE): `<fieldset>` con `<legend>` y DOS `<input type="checkbox">` nativos con `<label>` asociado — "Mostrar skills (N)" y "Mostrar comandos (N)", N derivado del mapa recibido (nunca literal). Sin checkbox de agentes |
| A2 | Estado por defecto al montar: ambos OFF — se renderizan solo nodos `kind === "agent"`. El estado vive en `useState` en `Ayllu.tsx` (patrón de `useAylluBoardState`, `Ayllu.tsx:155-185`); se resetea al recargar |
| A3 | Operable 100% por teclado: Tab alcanza cada checkbox, Espacio lo conmuta, foco visible con tokens (`var(--…)` — cero colores hardcodeados); el estado se anuncia nativamente (checkbox nativo, sin ARIA manual) |
| A4 | Con un `kind` oculto, sus nodos NO se renderizan; `positions` conserva TODAS las entradas y las posiciones de agentes no cambian al togglear (D2 — sin recálculo de layout); un nodo arrastrado y ocultado reaparece donde el usuario lo dejó |
| A5 | Las aristas con al menos un endpoint oculto NO se renderizan (filtro explícito por visibilidad de ambos endpoints — el guard de posición `GraphCanvas.tsx:87` no cubre este caso) |
| A6 | Si el nodo seleccionado pasa a estar oculto por un toggle, se deselecciona (panel de detalle y prompt viewer se cierran) |
| A7 | `NodeIndex` (índice sr-only, `Ayllu.tsx:69-90`) lista exactamente el mismo set visible que el canvas — paridad del camino accesible |
| A8 | Tests (en `GraphToggles.test.tsx` + `GraphCanvas.test.tsx`): default solo-agentes; toggle ON agrega los nodos del fixture; filtrado de aristas por endpoint oculto; deselección A6; TODOS los conteos relativos al fixture (ningún 23/28/14 literal) |
| A9 | Ninguna edición fuera del set autorizado de §7; sin `localStorage`/zustand (N2) |

**Archivos autorizados** — CREATE: `frontend/src/components/graph/GraphToggles.tsx` ·
`frontend/src/components/graph/GraphToggles.test.tsx`. MODIFY:
`frontend/src/routes/Ayllu.tsx` · `frontend/src/components/graph/GraphCanvas.tsx` ·
`frontend/src/components/graph/GraphCanvas.test.tsx`.

### Story B — Aristas recíprocas arqueadas (D3)

**Complejidad**: S · **Dependencias**: ninguna (independiente de A)

| AC | Criterio |
|---|---|
| B1 | `buildEdges` detecta pares recíprocos SOLO entre aristas de relevo (`map.edges`): existe A→B y B→A ⇒ ambas reciben curvatura, en sentidos opuestos; asignación determinista por orden canónico (`from < to` lexicográfico) — mismo input, mismo output, siempre |
| B2 | `GraphEdge` acepta una prop de curvatura: con curvatura renderiza `<path>` con curva cuadrática (control point perpendicular al segmento); sin curvatura conserva el `<line>` actual byte-idéntico en atributos (`stroke`, `strokeWidth`, `strokeDasharray`, `markerEnd` — `GraphEdge.tsx:23-32`) |
| B3 | `markerEnd` (flecha) y la variante sólida/punteada se conservan en ambas formas; colores solo `var(--…)` |
| B4 | Los `skillLinks` y las aristas de relevo sin recíproca quedan rectas (D3) |
| B5 | Tests en `GraphCanvas.test.tsx`: fixture con un par recíproco ⇒ dos `<path>` con `d` distintos (curvas opuestas) y cero superposición de `d`; fixture sin recíprocos ⇒ solo `<line>`; render doble ⇒ `d` idénticos (determinismo B1); conteos relativos al fixture |
| B6 | Ninguna edición fuera del set autorizado de §7 |

**Archivos autorizados** — MODIFY: `frontend/src/components/graph/GraphEdge.tsx` ·
`frontend/src/components/graph/GraphCanvas.tsx` ·
`frontend/src/components/graph/GraphCanvas.test.tsx`. CREATE: ninguno.

### Story C — Encuadre inicial fit-to-content (D4 — cierra SMOKE-1)

**Complejidad**: S · **Dependencias**: Story A (encuadra el set visible por defecto)

| AC | Criterio |
|---|---|
| C1 | `computeBounds(positions, visibleKeys)` en `graphLayout.ts`: helper PURO (sin DOM, sin `Date.now()` — doctrina `graphLayout.ts:2-4`) que devuelve el bounding box del set visible usando `GRAPH_NODE_WIDTH`/`GRAPH_NODE_HEIGHT`; set vacío ⇒ resultado nulo definido (sin NaN) |
| C2 | Al cargar el mapa, la vista inicial encuadra el bounding box del set visible (default D1 = solo agentes) centrado en el contenedor con margen; corre UNA vez por carga de mapa — togglear NO mueve la cámara |
| C3 | El piso del clamp de zoom pasa a `min(MIN_SCALE, fitScale)` — el usuario siempre puede volver a la vista completa; el techo `MAX_SCALE` no cambia |
| C4 | Contenedor 0×0 (jsdom / pre-layout) ⇒ se conserva la vista default `{x:0, y:0, scale:1}` — sin NaN, sin división por cero (N1) |
| C5 | Tests: unitarios de `computeBounds` en `graphLayout.test.ts` (incl. vacío y un solo nodo); wiring en `GraphCanvas.test.tsx` (guard 0×0 en jsdom); la verificación visual real es de la 6.8 (R2) |
| C6 | Ninguna edición fuera del set autorizado de §7 |

**Archivos autorizados** — MODIFY: `frontend/src/lib/graphLayout.ts` ·
`frontend/src/lib/graphLayout.test.ts` · `frontend/src/lib/useCanvasView.ts` ·
`frontend/src/components/graph/GraphCanvas.tsx` ·
`frontend/src/components/graph/GraphCanvas.test.tsx`. CREATE: ninguno.

### Verificación 6.8 (no es story — la corre el orquestador en navegador)

Con el vault real (`BACKEND_PORT=5184 make dev` si `:5174` colisiona): abrir `/ayllu` ⇒
el encuadre muestra los agentes completos (no ~4 nodos); solo agentes visibles al
abrir; con SOLO teclado: Tab hasta "Mostrar skills", Espacio ⇒ aparecen skills y sus
aristas punteadas; ídem comandos; localizar un par de agentes con relevo mutuo ⇒ dos
aristas curvadas en sentidos opuestos, distinguibles; recargar la página ⇒ default
restaurado (sin persistencia). VoiceOver (spot-check): el checkbox anuncia
nombre + estado.

---

**Gate de Fase 1+2**: ¿Este REQ captura fielmente el requerimiento? Decisiones
pendientes de tu confirmación: **D1** (dos checkboxes, agentes siempre visibles,
default solo-agentes, §6.1), **D2** (filtrar en render sin recalcular — la disyuntiva
era falsa, §6.2), **D3** (arquear solo pares recíprocos, §6.3) y **D4** (fit-to-content
entra, con extensión del piso de zoom, §6.4).
