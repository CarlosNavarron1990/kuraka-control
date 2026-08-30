# REQ-20260829-S9C-paridad-visual: El canvas `/ayllu` alcanza paridad visual completa con el prototipo

> S9-B entregó la **estructura** (regiones derivadas del mount, orden por fase). El
> usuario comparó contra el prototipo: *"ya lo veo mejor pero no está igual… el
> prototipo que habías planteado era mejor"* y eligió **paridad visual completa**.
> Este ciclo entrega la **presentación**: nodo rico (5 datos de gobernanza), color
> por tier de modelo, aristas Bézier animadas por tipo, selección con atenuado, y
> el estilo de regiones/tipografía del prototipo.
> Fase 1+2 COMBINADAS (rules/17 T3). Stories embebidas en §12. Tabla de cobertura
> R-DERIVA (rules/19) en §13 — una fila por elemento enumerable del digest §B–§H.
> Fuente de evidencia: `docs/process/DIGEST-S9C-paridad-visual.md` (CSS/HTML del
> prototipo verbatim, extraído por el orquestador este run). Todo lo citado
> `[VERIFICADO]` sin origen fue reproducido por ESTE agente este run.
> Rama de trabajo: `feat/integration-s1-s9`, base `f45921e`.

## Workflow Status

Pipeline propuesto: **1+2 combinadas · 3 · 4b · 5 · 6.8**

- [x] Phase 1+2: PO Analysis + Story Refinement (combinadas, T3) — ESTE DOCUMENTO
- [ ] ~~Phase 2.5: Test Planning~~ — **SKIPPED**: tests embebidos en las stories (estilo/estructura DOM + helpers puros; no plan nuevo)
- [ ] Phase 3: Architect Review + freeze — **SÍ va**: congela nombres de tokens (§6.1), el mapeo arista→clase (§6.3), las dimensiones por tipo de nodo, el formato del nombre accesible (§6.5) y las salvaguardas AA del atenuado (§6.4)
- [ ] ~~Phase 4a: Backend~~ — **SKIPPED**: frontend puro. El contrato YA trae todo lo que el nodo rico necesita: `model`/`maxTurns`/`tools`/`disallowed`/`memory` (`packages/contracts/src/index.ts:267-271` [VERIFICADO]), `region`/`cyclePhase` (`:275-276`), `skillLinks.kind: "preloaded"|"uses"` (`:295`), `commands.agents[]/skills[]` (`:307-313`). Cero cambios de backend/contracts
- [ ] Phase 4b: Frontend (Stories A → B → C → D, secuenciales)
- [ ] Phase 5: Code Review (scope-fidelity sobre el set de §7, T9)
- [ ] ~~Phase 5.5: Security Review~~ — **SKIPPED**: cero superficie nueva — sin fs, sin spawn, sin red (las fuentes van auto-hospedadas como assets estáticos del bundle, §6.2); mismo endpoint read-only de S9
- [ ] ~~Phase 6: Tests (fase dedicada)~~ — **SKIPPED**: tests dentro de cada story; el gate de salida corre las suites igual
- [ ] ~~Phase 6.5: E2E (Playwright)~~ — **SKIPPED**: sin Playwright en el proyecto
- [ ] ~~Phase 6.7: Deploy verification~~ — **SKIPPED**: sin infra de deploy (v1 = localhost)
- [ ] Phase 6.8: Runtime smoke (verifica la outcome sentence de §2 en el navegador, contra el prototipo abierto al lado)

## 0. GATE0 — requirement-consistency-check

**Veredicto: PROCEED-WITH-NOTES** (0 bloqueantes; 5 decisiones de gate D1–D5 con
recomendación en §6; 2 notas).

| # | Check | Resultado |
|---|---|---|
| C1 | DoD / oráculo de aceptación | PASS — outcome sentence §2 + tabla R-DERIVA §13 contable contra el digest |
| C2 | Decisión reversible sin valor declarado | NOTA→gate — D1–D5 llegan como preguntas explícitas con recomendación razonada y default seguro (§6); se confirman en este gate |
| C3 | Traza del comportamiento actual | PASS — verificado este run: el nodo hoy muestra SOLO dot + label (`GraphNode.tsx:118-130`), la arista es una `<line>` recta con 2 variantes (`GraphEdge.tsx:141-153`), la región es caja sólida con título (`GraphRegion.tsx`), y no existe animación ni tier (C4) |
| C4 | Trabajo ya existente | PASS — no existe NADA de lo pedido: `grep -rn "@keyframes\|animation" frontend/src` → 0 matches (control positivo: mismo patrón vs el digest → 1 hit); `grep -rni "tier\|t-fable" frontend/src` → 0 matches (control positivo vs digest → 2 hits) (regla 19 R-CONTROL) |
| C5 | Asunción de forma de datos | PASS — el shape del contrato fue abierto este run, NO citado del digest: `AylluAgent` trae `model: z.string()` (`contracts:267`), `maxTurns` number opcional, `tools`/`disallowed`/`memory` **strings** opcionales (`:268-271`) — el check del prototipo `a.disallowed.includes("Write")` funciona sobre string; `AylluEdge` es SOLO `{from, to}` sin `kind` (`:281-284`) → origina el único DIFERIDO de §13 (N2) |
| C6 | Contradicción | NOTA — dos tensiones reales del requerimiento, resueltas con recomendación: atenuado al 8% vs WCAG AA de `PRODUCT.md` (D4, §6.4) y Google Fonts vs app local (D2, §6.2) |
| C7 | Alcance ambiguo | PASS — "paridad visual completa" queda acotada por enumeración: la tabla §13 lista TODOS los elementos del digest §B–§H con disposición cerrada; fuera de eso, §J del digest (satélites, firePulse, Ola C) sigue FUERA por decisión previa del usuario |

**Notas (registradas, se procede):**

- **N1 (el dot por agente tiene un segundo consumidor)**: los tokens `--ag-*` NO son
  exclusivos del grafo — `AgentCard.tsx:26` los consume (`var(--ag-${agentKey},
  var(--ag-default))`, verificado este run). La recomendación D1 retira el dot del
  NODO del grafo (el prototipo no lo tiene) pero **conserva los 24 tokens** para
  `AgentCard` y futuros usos de identidad por agente. Los tests del dot
  (`GraphNode.test.tsx:26-60`, S3.7/S3.8) se reescriben contra el estilo por tier.
- **N2 (la arista `cond` no es derivable con los datos actuales)**: el prototipo
  distingue `.edge.rel` de `.edge.cond` (relay condicional). `AylluEdge` es `{from,
  to}` sin marca (`contracts:281-284` [VERIFICADO]) y ningún campo de `AylluAgent`
  conserva "condicional" tras la clasificación de S9-B. Derivarlo en el frontend
  sería re-cablear jerarquía. Disposición: **DIFERIDO FU-S9C-1** (necesita un flag
  en el contrato = delta backend, fuera del pipeline anunciado); v1 renderiza todo
  relay como `.rel`.

## 1. Requirement Summary

Hoy el nodo de `/ayllu` es un botón con un dot de color por agente y el id
(`GraphNode.tsx:118-130` [VERIFICADO]); la arista, una línea recta gris con dos
variantes (`GraphEdge.tsx:141-153`); la región, una caja sólida `--surface-2`. El
prototipo muestra **cinco datos de gobernanza por nodo** (id, modelo·fase, skills
precargadas, maxTurns, permiso de escritura, memoria — digest §B), codifica el
**tier de modelo** en el borde/glow (digest §C), anima **4 tipos de arista** Bézier
con arco recíproco (digest §F), atenúa lo no relacionado al seleccionar (digest §G)
y usa regiones dashed con etiqueta solapada + 3 familias tipográficas (digest §H).
Este ciclo lleva la presentación actual a esa paridad, **sin tocar la estructura de
S9-B** (regiones/orden derivados del mount) y sin backend: el contrato ya transporta
todos los datos (digest §I, re-verificado este run — `contracts:258-326`).

## 2. Outcome sentence (verbatim — Phase 6.8 verifica exactamente esta frase)

> **Cuando este ciclo cierre, el usuario abre `/ayllu` junto al prototipo y ve el
> mismo lenguaje visual: cada agente es una tarjeta con borde y glow por tier de
> modelo que muestra su id en mono, su modelo y fase, sus skills precargadas (+N),
> sus turnos máximos, y los símbolos de no-escritura y memoria; las aristas son
> curvas Bézier animadas según su tipo que se detienen con `prefers-reduced-motion`;
> al seleccionar un nodo, él y sus relaciones se encienden y el resto se atenúa; y
> las regiones son marcos dashed con su etiqueta solapada al borde.**

## 3. Scope

### In Scope

1. **Tokens**: bloque de tokens `--ayllu-*`/`--tier-*` en `theme/tokens.css` con la
   paleta del prototipo (§6.1); los componentes SOLO consumen `var(--…)`.
2. **Fuentes**: Cinzel 900 / Alegreya Sans / Spline Sans Mono **auto-hospedadas**
   (woff2 en el bundle, cero red — §6.2), aplicadas solo al ámbito del grafo.
3. **Nodo rico**: `GraphNode` con los 5 datos + variantes skill-pill y comando +
   estilo por tier + nombre accesible compuesto (§6.5); dot retirado del nodo (N1).
4. **Aristas**: `GraphEdge` pasa a `<path>` Bézier con arco recíproco, 4 clases
   visuales + `hot`/`dimmed`, etiqueta al medio con fondo, animación `flow` con
   `prefers-reduced-motion` (§6.3).
5. **Selección con atenuado**: set relacionado calculado en helper puro; atenuado
   paridad (.2/.08) con salvaguardas AA (§6.4).
6. **Regiones**: marco dashed + etiqueta `rl` solapada (digest §H) sobre la
   estructura existente de `GraphRegion`.
7. Tests de todo lo anterior, con conteos **relativos a la fixture** (nunca 23/28/14).

### Out of Scope

- **Skills como satélites** del agente dueño — el usuario eligió "paridad completa",
  NO la variante que movía las skills; se quedan en su región (digest §J).
- **`firePulse` y la capa viva** — Ola C, otro ciclo (digest §J).
- **`.edge.cond`** — DIFERIDO FU-S9C-1 (N2): requiere flag en el contrato.
- **Persistencia**: NO `localStorage`, NO import de `zustand`, NO botón "Reordenar"
  (Q3 de S9, ACs negativos con instrumentos calibrados en D6).
- **Backend/contracts/`useCanvasView.ts`**: intactos. `useCanvasView` arrastra deuda
  de LOC (~110 vs cap 50) y este ciclo NO la agranda.
- **Estructura de S9-B**: la derivación región/fase de `graphLayout.ts` no cambia
  (solo constantes de dimensión y campos de decoración del record, §6.6).

## 4. Table Inventory

N/A — sin base de datos (adr-003: el filesystem es el store). Sin cambios.

## 5. Affected Endpoints

Ninguno. `GET /api/ayllu/map` no cambia en ruta, método, auth ni payload.

## 6. Las cinco decisiones — recomendación por decisión

### 6.1 D1 — Paleta: tokens NUEVOS con nombre semántico de la app, scoped al grafo; los 24 `--ag-*` SE QUEDAN (para `AgentCard`), el dot sale del nodo

**Recomendación: añadir un bloque de tokens propio en `tokens.css`, no adoptar los
nombres del prototipo ni mapear tiers a tokens Quipu existentes.** Razones:

- **Los 4 colores de tier no tienen equivalente Quipu** (C4: `tier` no existe en
  `frontend/src` — verificado con control positivo). Se añaden con nombre semántico
  de dominio, no críptico: `--tier-fable: #ffb84d` (proto `--leg`), `--tier-opus:
  #c084fc` (`--epi`), `--tier-sonnet: #6cb8f2` (`--rar`), `--tier-haiku: #86dd98`
  (`--com`) — el mapeo tier→color del digest §D queda codificado en el NOMBRE.
- **Las superficies del prototipo son púrpura-tintadas** (`--panel:#171021`) vs las
  Quipu neutras (`--surface:#15181d`, `tokens.css:11`). Mapearlas perdería la
  paridad; cambiarlas globalmente forkearía el tema de toda la app. Salida: tokens
  **scoped** `--ayllu-ground/-panel/-panel2/-line/-ink/-dim/-faint` con los valores
  del prototipo, consumidos SOLO por los componentes del grafo; el resto de la app
  no cambia.
- **Acentos**: `--ayllu-ok: #7fd6c9`, `--ayllu-deny: #e0705f`, `--ayllu-skill:
  #cbb36a`, `--ayllu-cmd: #9d8fd8`, `--ayllu-edge: #584a70`, `--ayllu-edge-cmd:
  #7a68a8`, `--ayllu-elabel: #8d81a0`. El **gold** del prototipo (`#e8b23c`) se
  **reutiliza como `var(--accent)`** (`#d4af37`, `tokens.css:21`): un solo gold en
  el producto (es el color de gobernanza framework); la diferencia es sutil y evita
  bifurcar la marca. Si preferís el gold exacto del prototipo, es un token scoped
  más (`--ayllu-gold`) — delta local de Story A, decilo en este gate.
- **Alphas (glows/sombras)**: los hex de 8 dígitos del prototipo (`#e8a33d40`…) NO
  se copian a componentes: se derivan con `color-mix(in srgb, var(--tier-x) 25%,
  transparent)` en el CSS del grafo. Regla dura intacta: **ningún componente
  codifica un color; hex literal SOLO en `tokens.css`** (AC transversal, grep como
  instrumento — precedente B6 de S9-B).
- **Los 24 `--ag-*` SE QUEDAN**: `AgentCard.tsx:26` los consume fuera del grafo
  (N1, verificado). Lo que se retira es el **dot del nodo del grafo** — el
  prototipo no lo tiene; el tier ocupa su función de codificación de color en el
  mapa, y el id coloreado por tier (digest §C) identifica. Retirarlos sería un
  BLOCKER de scope (rompería `AgentCard`).

### 6.2 D2 — Fuentes: adoptar las tres, AUTO-HOSPEDADAS (woff2 en el bundle), scoped al grafo; cero Google Fonts en runtime

**Recomendación: sí a las tres familias, no a la red.** Razones:

- Es una app **local** (v1 = localhost) que debe funcionar offline; un `<link>` a
  Google Fonts añade dependencia de red en el arranque y FOUT/fallo silencioso sin
  conexión. Auto-hospedar (`frontend/src/theme/fonts/*.woff2`, subset latin,
  `@font-face` con `font-display: swap`) da paridad exacta con costo de bundle
  ~150–250KB servido desde disco — despreciable en local. Las tres son licencia
  OFL (redistribución permitida).
- **Ámbito**: las familias se aplican SOLO dentro del grafo (`.aid`/datos → Spline
  Sans Mono; título de página `/ayllu` → Cinzel 900; cuerpo del nodo/labels →
  Alegreya Sans), vía tokens `--ayllu-font-display/-body/-mono`. La tipografía S12
  del resto del producto NO cambia. Cada `@font-face` lleva stack de fallback real
  (`…, ui-monospace, monospace`).
- **Alternativa si rechazás el peso en repo** (decilo en este gate): stacks de
  sistema (`ui-monospace` para ids) y las tres familias quedan EXCLUIDO — se pierde
  paridad tipográfica. No recomendado: la mono del id es la identidad visual más
  fuerte del nodo del prototipo.

### 6.3 D3 — Aristas: se adoptan los 4 tipos + `hot`/`dimmed`, animación CSS compartida, `prefers-reduced-motion` obligatorio

**Recomendación: adoptar todo el sistema de aristas del prototipo con el mapeo de
datos siguiente** (Phase 3 lo congela):

| Fuente de datos (contrato) | Clase visual (digest §F) |
|---|---|
| `edges[]` (relay `{from,to}`) | `.rel` (dasharray 9 7, flow .9s) |
| `skillLinks[]` | `.sedge` (1.1px, 2 4, sin flow rápido — op .5) |
| `commands[].agents[]` / `commands[].skills[]` | `.cmd` (dasharray 3 6, 1.8s, op .45) |
| — (sin dato que lo distinga, N2) | `.cond` → **DIFERIDO FU-S9C-1** |
| aristas del nodo seleccionado | `.hot` (gold, 2.6px, .45s) |
| aristas no relacionadas con la selección | `.dimmed` (op .08 — salvaguardas en D4) |

- **Geometría**: `<path>` Bézier con la fórmula verbatim del digest §F (control
  `k = max(40, |Δx|·0.45)` horizontal / `max(36,…)` vertical) y **arco recíproco**
  `bow = ±26` cuando existe la arista inversa (excepto `sedge`). Etiqueta al punto
  medio (`mx, my−7+bow·0.6`) con fondo `.ebg`. La dirección ya no la da el marker
  de flecha sino la animación de flujo; el marker actual puede conservarse o no —
  decisión estética local del developer, no AC.
- **`prefers-reduced-motion: reduce` → `animation: none` en TODA arista** — bloque
  verbatim del prototipo, obligatorio por `PRODUCT.md`. AC con test.
- **Rendimiento**: un solo `@keyframes flow` compartido (CSS, no JS por arista);
  `stroke-dashoffset` es paint de main-thread pero a ~40 paths y 2px de stroke es
  barato en hardware actual, y el toggle de skills de S9-B ya desmonta los `sedge`
  cuando están ocultas (menos aristas animadas en el default). Si el smoke 6.8
  mostrara jank, el fallback es animar solo `.hot` — queda como follow-up
  condicional (FU-S9C-2), NO se implementa preventivamente.

### 6.4 D4 — Atenuado: paridad (.2/.08) como default + tres salvaguardas que lo hacen AA

**El conflicto es real**: texto de un nodo a `opacity:.2` sobre `--ayllu-panel` cae
muy por debajo de 4.5:1 (WCAG 1.4.3) y una arista al 8% es prácticamente invisible.
**Recomendación: conservar el efecto exacto del prototipo y hacerlo conforme con
tres salvaguardas**, en vez de subir los valores (subirlos a niveles AA ≈ destruye
el efecto):

1. **Foco/hover restauran**: un nodo `dimmed` que recibe `:focus-visible` o
   `:hover` vuelve a `opacity: 1` mientras dura. El usuario de teclado — el único
   que "lee" nodos atenuados recorriéndolos — los ve SIEMPRE a contraste completo,
   y todos los nodos siguen en el orden de Tab (el atenuado nunca los saca del
   árbol de accesibilidad ni les pone `aria-hidden`).
2. **`prefers-contrast: more` desactiva el atenuado**: bajo esa media query nada
   baja de opacidad; el set relacionado se distingue solo por el realce positivo
   (`.sel` + `.hot` en gold), que es aditivo y no degrada contraste de nada.
3. **La relación nunca se comunica SOLO por el atenuado** (WCAG 1.4.1 por analogía):
   el panel de detalle del nodo seleccionado lista sus relaciones como texto (AC
   D6 — si el panel actual no las lista, se añaden como lista textual simple).

Con (1)–(3), el estado atenuado es de-énfasis transitorio invocado por el usuario
con alternativa accesible completa — defendible como AA. El default sin selección
sigue siendo el del prototipo: **todo encendido, nada atenuado** (digest §G).

### 6.5 D5 — Chips y símbolos: glifos `aria-hidden`, el dato viaja en el NOMBRE ACCESIBLE compuesto del botón

**Recomendación: los símbolos son presentación; la semántica va en texto.** El nodo
ya es un `<button>` con `aria-label` (`GraphNode.tsx:117` [VERIFICADO]); se extiende
a un nombre compuesto **bilingüe español-primero**, generado desde los datos:

> `agente po-analyst · modelo fable · fase 1 · máx 30 turnos · sin escritura ·
> con memoria · skills precargadas: analyze-requirement y 2 más`

- Cada segmento aparece SOLO si el dato existe (`maxTurns`/`memory`/`disallowed`
  son opcionales en el contrato — `contracts:268-271`).
- Los glifos visuales (`◆`, `⟳`, `🛇`, `◈`, `+N`) llevan `aria-hidden="true"` sin
  excepción — un lector de pantalla jamás recibe un emoji como dato.
- El chip `+N` visual equivale al segmento `y N más` del nombre; el título
  completo de cada skill precargada visible va también en `title` (tooltip nativo,
  mejora progresiva — no sustituye al aria-label).
- Formato exacto del nombre (orden, separadores, singular/plural) = ítem de freeze
  de Phase 3, para que los tests lo aserten contra un contrato estable.

### 6.6 Estructura (transversal — lo que NO cambia)

La jerarquía de S9-B queda intacta: `graphLayout.ts` conserva la derivación
región/fase; sus únicos cambios autorizados son (a) **constantes de dimensión por
tipo de nodo** (agente 200px del prototipo vs 224 actual — `GRAPH_NODE_WIDTH=224`,
`graphLayout.ts:56-57` [VERIFICADO]; pill de skill y comando 150px con su propia
altura; los anchors de arista usan la dimensión del TIPO) y (b) **campos de
decoración** en `GraphNodeRecord` (hoy solo `key/id/kind/label`,
`graphLayout.ts:20-25` [VERIFICADO]) derivados del map SIN ids cableados: `model`,
`cyclePhase`, `preloadedSkills[]`, `maxTurns?`, `canWrite`, `hasMemory`. Modelo
desconocido (fuera de fable/opus/sonnet/haiku) → sin clase de tier, estilo base
`--ayllu-line` (función total, sin el default `"opus"` del prototipo que mentiría).

## 7. Affected Services & Repositories (set autorizado — siembra el scope-check de Phase 5)

| Archivo | Acción | Story | Por qué |
|---|---|---|---|
| `frontend/src/theme/tokens.css` | MODIFY | A | bloque `--ayllu-*`/`--tier-*` + `@font-face` (§6.1–6.2) |
| `frontend/src/theme/fonts/*.woff2` | CREATE | A | Cinzel 900, Alegreya Sans 400/700, Spline Sans Mono 400/600 (subset latin) |
| `frontend/src/components/graph/ayllu-graph.css` | CREATE | A | clases del grafo (`.node`,`.edge`,`.region`…): keyframes `flow`, media queries reduced-motion/contrast — todo color vía `var(--…)` |
| `frontend/src/components/graph/GraphNode.tsx` | MODIFY | B | nodo rico: 5 datos, tier, variantes pill/cmd, nombre accesible (§6.5–6.6) |
| `frontend/src/components/graph/GraphNode.test.tsx` | MODIFY | B | tests del nodo rico; S3.7/S3.8 (dot) se reescriben contra tier (N1) |
| `frontend/src/lib/graphLayout.ts` | MODIFY | B | decor de `GraphNodeRecord` + dimensiones por tipo (§6.6) — SIN tocar la derivación región/fase |
| `frontend/src/lib/graphLayout.test.ts` | MODIFY | B | decor derivado de fixture; dimensiones por tipo |
| `frontend/src/components/graph/GraphEdge.tsx` | MODIFY | C | `<path>` Bézier + bow + tipos + etiqueta (§6.3) |
| `frontend/src/components/graph/GraphEdge.test.tsx` | CREATE | C | geometría (bow recíproco), clases por tipo, reduced-motion |
| `frontend/src/lib/graphSelection.ts` | CREATE | D | helper puro: set relacionado (nodos+aristas) de una selección |
| `frontend/src/lib/graphSelection.test.ts` | CREATE | D | set relacionado sobre fixture; determinismo |
| `frontend/src/components/graph/GraphRegion.tsx` | MODIFY | D | marco dashed + etiqueta `rl` solapada (digest §H) |
| `frontend/src/components/graph/GraphCanvas.tsx` | MODIFY | C,D | wiring de tipos de arista y atenuado — **cap duro: ≤300 LOC / función ≤50** (hoy 273/49) |
| `frontend/src/components/graph/GraphCanvas.test.tsx` | MODIFY | C,D | atenuado + salvaguardas + tipos de arista |
| `frontend/src/components/graph/GraphEdgesLayer.tsx` (+test) | CREATE (condicional) | C,D | SOLO si el wiring no cabe en el cap de `GraphCanvas.tsx`; extrae la capa SVG de aristas |
| `frontend/src/components/graph/NodeDetailPanel.tsx` (+test) | MODIFY (condicional) | D | SOLO si hoy no lista las relaciones del nodo (salvaguarda 3 de §6.4) |
| `frontend/src/routes/Ayllu.tsx` | MODIFY (mínimo) | B,D | import del CSS del grafo, título Cinzel, wiring de selección si hace falta |

`useCanvasView.ts`, `graphLayout.ts` (derivación región/fase), `AylluToggles.tsx`,
`AgentCard.tsx`, los tokens `--ag-*`, `backend/`, `packages/contracts/` y el vault:
**intactos**. Cualquier archivo fuera de esta tabla ⇒ BLOCKER de scope en Phase 5.

## 8. Dependencies

- Ninguna dependencia npm nueva; **sin `npm install`** (PF-1 sigue abierto). Las
  fuentes entran como assets estáticos, no como paquete.
- Baseline de gates: **755 tests (604 backend + 151 frontend), 6 gates en exit 0,
  `--no-cache` (PF-1), nunca pipeados** `[SIN VERIFICAR - origen: digest §K]` — el
  orquestador re-baseline en 3.9 (T7.1).
- rules/18 (duplicación): sin hallazgos — `graphSelection.ts` nace con un consumidor
  (el canvas) y es específico del grafo; no se propone extracción.

## 9. Risk Assessment

| # | Riesgo | Severidad | Mitigación |
|---|---|---|---|
| R1 | El wiring de atenuado + aristas desborda el cap de `GraphCanvas.tsx` (273/300 hoy, función 49/50) | Alta | Diseño preventivo: lógica en `graphSelection.ts` (pura, testeable) y `ayllu-graph.css` (clases, no estilos inline); si aún no cabe, `GraphEdgesLayer.tsx` está PRE-AUTORIZADO en §7 — el developer no necesita re-abrir scope |
| R2 | Nodo de altura variable (chips que envuelven) rompe los anchors de arista y el cálculo de regiones (layout asume alto fijo, `graphLayout.ts:202,209`) | Media | Altura FIJA por tipo de nodo (constante exportada); el contenido interno trunca/envuelve dentro de esa caja (chips ya acotados a 2+`+N`); Phase 3 congela las dimensiones |
| R3 | Animación de ~40 paths produce jank en zoom/pan | Media | CSS compartido, sin JS por arista; sedges ocultos por defecto (toggle S9-B); fallback FU-S9C-2 (solo `.hot` animada) activable tras el smoke — no preventivo |
| R4 | El atenuado rompe AA pese a las salvaguardas (auditoría futura) | Media | Las 3 salvaguardas de §6.4 son ACs con test (D5–D7); `prefers-contrast: more` como escotilla del usuario; relaciones siempre disponibles como texto |
| R5 | Los tests actuales de estilo/posición (`GraphCanvas.test.tsx`, `GraphNode.test.tsx` S3.7/S3.8) fijan el aspecto viejo | Baja | Se reescriben contra el contrato nuevo en la misma story que cambia el componente (N1); nunca se borran sin reemplazo equivalente |
| R6 | Fuentes auto-hospedadas mal subsetadas (glifos ⟳/◆/◈ faltantes en la mono) | Baja | Los glifos de estado NO dependen de la webfont (stack de fallback los resuelve); el subset cubre latin + los símbolos usados o se dejan al fallback explícitamente |
| R7 | Colisión del puerto `:5174` en el smoke 6.8 (recurrente) | Baja | `BACKEND_PORT=5184 make dev` |

## 10. Assumptions

- Las decisiones D1–D5 quedan pendientes de confirmación del usuario en ESTE gate;
  las stories de §12 asumen las recomendaciones. Cambios en D1 (gold exacto) o D2
  (fuentes de sistema) son deltas locales a Story A; un rechazo de D4 re-abre solo
  la parte de atenuado de Story D.
- El prototipo (artifact `bd634131`) no cambia durante el ciclo; el digest es la
  referencia congelada de paridad.
- `AylluToggles` (S9-B) sigue gobernando visibilidad de skills/comandos; este ciclo
  no cambia sus defaults.

## 11. Follow-ups (registrados, OUT de este ciclo)

| ID | Qué | Estado / urgencia |
|---|---|---|
| FU-S9C-1 | `.edge.cond`: añadir marca `conditional` al contrato/backend para distinguir relay condicional (N2) — con eso el frontend solo mapea una clase más | Nuevo — delta backend chico, ciclo aparte |
| FU-S9C-2 | Si el smoke 6.8 muestra jank: animar solo `.hot`, resto estático | Condicional — solo si R3 se materializa |
| FU-S9B-2/3 | Ola B (overrides por proyecto) · Ola C (`firePulse`) · reset `HOME0` | Diferidos (heredados) |
| PF-1 / PF-3 | `npm install` roto / `npm run build` bloqueado | Abiertos — condicionan gates |

## 12. Proposed Stories (embebidas — orden de ejecución: A → B → C → D, secuenciales)

**Transversales a las 4 stories (se verifican en Phase 5 por inspección de diffs):**

- **AC-T1 (colores)**: ningún hex literal fuera de `tokens.css` y `ayllu-graph.css`
  (los del CSS solo si son `var(--…)` + `color-mix` de tokens; hex crudo SOLO en
  `tokens.css`). Instrumento: `grep -nE "#[0-9a-fA-F]{3,8}" <archivos .tsx tocados>`
  → 0 matches; control positivo: mismo patrón vs `tokens.css` matchea.
- **AC-T2 (Q3)**: `grep -rn "localStorage" frontend/src` → 0 matches (control
  positivo: este REQ contiene el literal); `grep -rn 'from "zustand"' frontend/src`
  → 0 matches (control positivo: `grep -c zustand frontend/package.json` ≥ 1 — la
  palabra suelta NO sirve: es dato de fixture en `ConfigCard.test.tsx`); ningún
  botón "Reordenar".
- **AC-T3 (estructura)**: cero ids de agente en `graphLayout.ts`. Instrumento:
  `grep -n "po-analyst\|story-refiner\|final-auditor" frontend/src/lib/graphLayout.ts`
  → 0 matches; control positivo: mismo patrón vs `.claude/skills/kuraka.md` matchea.
- **AC-T4 (conteos)**: ninguna aserción 23/28/14 ni conteo absoluto del vault real;
  todo relativo a la fixture del test.
- **AC-T5 (caps)**: todo archivo frontend tocado ≤300 LOC y toda función ≤50;
  `useCanvasView.ts` sin cambios (byte-idéntico).

### Story A — El design system gana la paleta y las fuentes del ayllu (4b)

**Complejidad**: S · **Dependencias**: ninguna · **Gate de salida**: gates frontend
verdes (corridos por el orquestador, T5 — el developer NO los auto-verifica).

| AC | Criterio |
|---|---|
| A1 | `tokens.css` gana el bloque ayllu: `--ayllu-ground/-panel/-panel2/-line/-ink/-dim/-faint` con los valores del digest §D; `--tier-fable/-opus/-sonnet/-haiku` (§6.1); `--ayllu-ok/-deny/-skill/-cmd/-edge/-edge-cmd/-elabel`; comentario que mapea cada token a la variable original del prototipo |
| A2 | Los tokens Quipu existentes (incl. los 24 `--ag-*` y `--accent`) quedan byte-idénticos; `AgentCard` no se toca |
| A3 | `@font-face` para Cinzel 900, Alegreya Sans 400/700 y Spline Sans Mono 400/600 apuntando a woff2 locales (`theme/fonts/`), con `font-display: swap` y expuestas como `--ayllu-font-display/-body/-mono` con stack de fallback real; cero URLs externas (instrumento: `grep -rn "fonts.googleapis\|fonts.gstatic\|https://" frontend/src/theme/` → 0 matches; control positivo: mismo patrón vs el HTML del artifact citado en el digest header — o vs este REQ) |
| A4 | `ayllu-graph.css` creado con las clases del digest §E/§F/§H traducidas a tokens (`.node`, `.skc`, `.sel`, `.dimmed`, `.skillnode`, `.cmdnode`, `.edge` + tipos, `.elabel`/`.ebg`, `.region`/`.rl`, `@keyframes flow`), el bloque `@media (prefers-reduced-motion: reduce)` verbatim en efecto, y `@media (prefers-contrast: more)` desactivando `.dimmed` (§6.4) |
| A5 | Glows/alphas via `color-mix` sobre tokens — ningún hex de 8 dígitos en `ayllu-graph.css` |

### Story B — El nodo cuenta su gobernanza: 5 datos + tier (4b)

**Complejidad**: M · **Dependencias**: A · **Gate de salida**: gates frontend verdes
(orquestador, T5).

| AC | Criterio |
|---|---|
| B1 | `GraphNodeRecord` gana decoración derivada del map sin ids cableados: `model`, `cyclePhase?`, `preloadedSkills: string[]` (de `skillLinks` con `kind==="preloaded"`), `maxTurns?`, `canWrite: boolean` (falso si `disallowed` incluye `Write`), `hasMemory: boolean` (§6.6); la derivación región/fase de S9-B queda intacta |
| B2 | Nodo agente: `.aid` (id, mono, coloreado por tier), `.sub` (`{model} · {fase}` — `cyclePhase` si existe, si no la región, uppercase), `.row` con: hasta 2 chips `◆ skill` + `+N` si hay más, `{maxTurns}⟳` si existe, `🛇` si no puede escribir, `◈` si tiene memoria — estructura del digest §B |
| B3 | Estilo por tier vía clase + tokens (`--tier-*`: borde + glow + color del `.aid`, digest §C/§E); modelo fuera de los 4 conocidos → estilo base `--ayllu-line`, sin default a opus (§6.6); el dot por agente desaparece del nodo (N1) y sus tests S3.7/S3.8 se reescriben contra el tier |
| B4 | Variantes: skill → pill dashed (`.skillnode`), comando → 150px dashed `--ayllu-cmd` (`.cmdnode`); dimensiones FIJAS por tipo exportadas de `graphLayout.ts` y usadas por los anchors de arista y el cálculo de regiones (R2) |
| B5 | **D5**: nombre accesible compuesto bilingüe español-primero según §6.5 (formato congelado en Phase 3); TODO glifo visual (`◆ ⟳ 🛇 ◈ +N`) con `aria-hidden="true"`; segmentos solo si el dato existe; test que asserta el nombre completo de un nodo de fixture con todos los datos y de uno sin opcionales |
| B6 | Foco visible: `:focus-visible` outline gold (digest §E) — el comportamiento actual de foco/teclado/drag de `GraphNode` (Tab, flechas, pointer) se conserva con tests en verde |
| B7 | Tests: decor derivado de fixture (nunca del vault real); chips truncan a 2+`+N`; `canWrite`/`hasMemory` desde strings del contrato; tier desconocido → base |

### Story C — Las aristas fluyen: Bézier, tipos y animación (4b)

**Complejidad**: M · **Dependencias**: A, B (dimensiones por tipo) · **Gate de
salida**: gates frontend verdes (orquestador, T5).

| AC | Criterio |
|---|---|
| C1 | `GraphEdge` renderiza `<path>` Bézier con la fórmula del digest §F (`k = max(40, |Δx|·0.45)` h / `max(36,…)` v) y `bow = ±26` cuando existe la arista recíproca (detección en helper puro, excluye `sedge`) |
| C2 | Mapeo de tipos de §6.3: relay→`.rel`, skillLink→`.sedge`, command→`.cmd` (las aristas de comando se construyen de `commands[].agents[]/skills[]` del map); `.cond` NO se implementa (DIFERIDO FU-S9C-1, comentario en código que cite este REQ) |
| C3 | Etiqueta de arista en el punto medio (`mx, my−7+bow·0.6`) con fondo `.ebg`, estilo `.elabel` — solo para las aristas que hoy llevan label (no se inventan labels nuevos) |
| C4 | Animación `flow` por clase CSS compartida (cero JS de animación); `@media (prefers-reduced-motion: reduce)` la detiene — test que asserta la presencia de la media query/clase, y ninguna animación arranca desde JS |
| C5 | Tests de geometría: bow recíproco a lados opuestos (a<b vs b<a), sin bow para `sedge`, anchors usando la dimensión del TIPO de nodo (B4) |

### Story D — Selección con atenuado accesible + regiones del prototipo (4b)

**Complejidad**: M · **Dependencias**: A, B, C · **Gate de salida**: gates frontend
verdes (orquestador, T5).

| AC | Criterio |
|---|---|
| D1 | `graphSelection.ts` (puro, sin DOM): dada una selección y el map, devuelve el set relacionado — el nodo, sus aristas (relay+sedge+cmd incidentes) y los nodos al otro extremo; determinista, testeado sobre fixture |
| D2 | Sin selección: TODO encendido, nada atenuado (digest §G — `clearSelection` semántico); Escape/click en fondo limpia la selección |
| D3 | Con selección: nodo `.sel` (doble glow gold), sus aristas `.hot`, y todo lo NO relacionado `.dimmed` (nodos op .2, aristas op .08 — valores del prototipo vía clases de `ayllu-graph.css`) |
| D4 | **Salvaguarda 1 (§6.4)**: nodo `.dimmed` con `:focus-visible` o `:hover` → opacidad 1; ningún nodo atenuado sale del orden de Tab ni recibe `aria-hidden`; test de teclado que tabula a un nodo atenuado y asserta el estilo restaurado |
| D5 | **Salvaguarda 2**: bajo `prefers-contrast: more` ningún elemento baja de opacidad (test con la media query emulada o aserción sobre el CSS) |
| D6 | **Salvaguarda 3**: el panel de detalle del nodo seleccionado lista sus relaciones como texto (si `NodeDetailPanel` ya lo hace, test que lo fije; si no, se añade lista textual simple — MODIFY condicional de §7) |
| D7 | Regiones: marco dashed 1.5px `--ayllu-line`-familia, radius 14, `pointer-events: none` en el marco decorativo; etiqueta `rl` solapada al borde superior (fondo `--ayllu-ground`, uppercase, tracking) — digest §H; se conserva `role="group"` + `aria-label` + título como texto real (S9-B B7) |
| D8 | `GraphCanvas.tsx` cierra ≤300 LOC con funciones ≤50 (AC-T5); si no cabe, se usa `GraphEdgesLayer.tsx` pre-autorizado (§7) — nunca un archivo fuera del set |
| D9 | Tests de canvas: seleccionar atenúa lo correcto (relativo a fixture), deseleccionar restaura todo, aristas `hot` correctas, regiones con su estilo y accesibilidad intactos |

### Verificación 6.8 (no es story — la corre el orquestador en navegador)

Con el vault real (`BACKEND_PORT=5184 make dev` si `:5174` colisiona), `/ayllu`
junto al prototipo: las tarjetas muestran los 5 datos con borde/glow por tier
(po-analyst gold-fable, backend-developer azul-sonnet…); las aristas fluyen
animadas y se detienen al activar reduced-motion en el SO; seleccionar
`architect-reviewer` enciende sus relaciones y atenúa el resto; Tab hasta un nodo
atenuado lo muestra a contraste completo; las regiones son marcos dashed con su
etiqueta solapada; los ids se leen en mono y el título de la página en Cinzel.

## 13. Cobertura R-DERIVA — digest §B–§H → este REQ (rules/19)

Enum cerrado: **INCLUIDO(story/AC)** · **EXCLUIDO(decisión del usuario citada)** ·
**DIFERIDO(FU-id)**. Una fila por elemento enumerable del digest; el orquestador
cuenta filas con el digest abierto.

| # | Elemento del digest | Disposición |
|---|---|---|
| 1 | §B `.aid` — id del agente | INCLUIDO(B2) |
| 2 | §B `.sub` — `model · fase` | INCLUIDO(B2) |
| 3 | §B chips — ≤2 skills preloaded `◆` + `+N` | INCLUIDO(B2, B7) |
| 4 | §B turns — `maxTurns⟳` | INCLUIDO(B2) |
| 5 | §B lock — `🛇` si `disallowed` incluye Write | INCLUIDO(B1, B2) |
| 6 | §B mem — `◈` si memory | INCLUIDO(B1, B2) |
| 7 | §C `.node.t-fable` — borde `--leg` + glow | INCLUIDO(B3, A1) |
| 8 | §C `.node.t-opus` — borde `--epi` + glow | INCLUIDO(B3, A1) |
| 9 | §C `.node.t-sonnet` — borde `--rar` + glow | INCLUIDO(B3, A1) |
| 10 | §C `.node.t-haiku` — borde `--com` + glow | INCLUIDO(B3, A1) |
| 11 | §C `.aid` coloreado por tier | INCLUIDO(B2, B3) |
| 12 | §D superficies `--ground/--panel/--panel2/--line` | INCLUIDO(A1 — tokens scoped `--ayllu-*`, §6.1) |
| 13 | §D texto `--ink/--dim/--faint` | INCLUIDO(A1) |
| 14 | §D `--gold` | INCLUIDO(§6.1 — mapeado a `var(--accent)`; gold exacto = delta de gate) |
| 15 | §D tiers `--leg/--rar/--com/--epi` | INCLUIDO(A1 — renombrados `--tier-*`) |
| 16 | §D acentos `--ok/--deny/--sk/--cmd` | INCLUIDO(A1 — `--ayllu-ok/-deny/-skill/-cmd`) |
| 17 | §D mapeo tier→color (fable→leg…) | INCLUIDO(A1, B3 — codificado en el nombre del token) |
| 18 | §E `.node` base (200px, gradiente, borde 1.5, radius 10, padding, transition) | INCLUIDO(A4, B4) |
| 19 | §E `:focus-visible` outline gold | INCLUIDO(B6) |
| 20 | §E `.aid` tipografía (Spline Sans Mono 600 13.5) | INCLUIDO(A3, A4, B2) |
| 21 | §E `.sub` tipografía (9.5 uppercase tracking `--faint`) | INCLUIDO(A4, B2) |
| 22 | §E `.row` (flex gap 5 wrap) | INCLUIDO(A4, B2) |
| 23 | §E `.skc` chip (mono 8.5, dashed, `--sk`) | INCLUIDO(A4, B2) |
| 24 | §E `.lock`/`.memb` colores (`--deny`/`--ok`) | INCLUIDO(A1, A4, B2) |
| 25 | §E `.node.sel` (doble glow gold) | INCLUIDO(A4, D3) |
| 26 | §E `.node.dimmed` (opacity .2) | INCLUIDO(A4, D3 — con salvaguardas D4–D6, §6.4) |
| 27 | §E `.node.skillnode` (pill dashed) | INCLUIDO(A4, B4) |
| 28 | §E `.node.cmdnode` (150px dashed `--cmd`) | INCLUIDO(A4, B4) |
| 29 | §F `@keyframes flow` | INCLUIDO(A4, C4) |
| 30 | §F `.edge` base | INCLUIDO(A1, A4, C2) |
| 31 | §F `.edge.rel` (9 7, .9s) | INCLUIDO(C2) |
| 32 | §F `.edge.cond` (5 7, 1.5s) | DIFERIDO(FU-S9C-1 — sin dato en el contrato que lo distinga, N2/`contracts:281-284`) |
| 33 | §F `.edge.cmd` (3 6, 1.8s, op .45) | INCLUIDO(C2 — construidas de `commands[].agents[]/skills[]`) |
| 34 | §F `.edge.sedge` (1.1px, 2 4, op .5) | INCLUIDO(C2) |
| 35 | §F `.edge.hot` (gold, 2.6, .45s) | INCLUIDO(D3) |
| 36 | §F `.edge.dimmed` (op .08) | INCLUIDO(D3 — con salvaguardas, §6.4) |
| 37 | §F `.elabel` + fondo `.ebg` | INCLUIDO(C3) |
| 38 | §F `@media prefers-reduced-motion` → animation none | INCLUIDO(A4, C4) |
| 39 | §F Bézier con `bow ±26` (arco recíproco, excluye sedge) | INCLUIDO(C1, C5) |
| 40 | §F etiqueta al medio (`mx, my−7+bow·0.6`) | INCLUIDO(C3) |
| 41 | §G default todo encendido (`clearSelection`) | INCLUIDO(D2) |
| 42 | §G selección → `.sel` + `.hot` + `.dimmed` en lo no relacionado | INCLUIDO(D1, D3) |
| 43 | §H `.region` (dashed 1.5, radius 14, pointer-events none) | INCLUIDO(D7) |
| 44 | §H `.region .rl` (etiqueta solapada, bg ground, uppercase, tracking) | INCLUIDO(D7) |
| 45 | §H fuentes Cinzel 900 / Alegreya Sans / Spline Sans Mono | INCLUIDO(A3 — auto-hospedadas, §6.2; pendiente confirmación D2) |
| 46 | **estructura:** jerarquía por regiones + orden por fase derivados del mount (S9-B) | INCLUIDO(AC-T3 + B1 "derivación intacta" + D7 conserva `role="group"`/títulos — se PRESERVA, no se re-implementa) |

**Conteo: 46 filas = 45 elementos enumerables de §B–§H + 1 fila `estructura:`.
45 INCLUIDO · 0 EXCLUIDO · 1 DIFERIDO (fila 32). La fila 46 es INCLUIDO por
PRESERVACIÓN: la estructura se conserva y se re-verifica (AC-T3), no se
re-implementa.** Los elementos de §J (satélites, firePulse, Ola C) no son filas: el
digest ya los declara fuera por decisión previa del usuario y §3 los repite.

---

**Gate de Fase 1+2**: ¿Este REQ captura fielmente el requerimiento? Decisiones
pendientes de tu confirmación: **D1** (tokens nuevos scoped `--ayllu-*`/`--tier-*`;
gold = `--accent`; los 24 `--ag-*` se quedan para `AgentCard`, el dot sale del nodo
— §6.1), **D2** (las 3 fuentes auto-hospedadas woff2, cero Google Fonts en runtime
— §6.2), **D3** (4 tipos de arista animados menos `cond` diferido; reduced-motion
obligatorio — §6.3), **D4** (atenuado .2/.08 del prototipo + 3 salvaguardas AA:
foco restaura, `prefers-contrast: more` lo apaga, relaciones como texto — §6.4),
**D5** (glifos `aria-hidden`, nombre accesible compuesto bilingüe — §6.5).
