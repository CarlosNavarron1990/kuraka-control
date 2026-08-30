# SCHEMA-FROZEN — REQ-20260829-S9C (paridad visual `/ayllu`)

**FROZEN AT 2026-08-29T00:00:00Z — NO CHANGES DURING IMPLEMENTATION**

> Fase 3 sobre `docs/process/REQ-20260829-S9C-paridad-visual.md` (D1–D5
> confirmadas por el usuario) + `docs/process/DIGEST-S9C-paridad-visual.md`.
> Sin DB (adr-003): lo que se congela son tokens, contratos de componente,
> el corte de archivos y los instrumentos calibrados. Fase 4b implementa
> DESDE este documento; donde este freeze precisa un AC, el freeze manda.
> Evidencia in-vivo de este run: `contracts:281-284` (AylluEdge `{from,to}`),
> `GraphCanvas.tsx:64,94` (buildEdges + GraphEdgesLayer internos),
> `graphLayout.ts` 297 LOC, `GraphCanvas.test.tsx` 483 LOC,
> `NodeDetailPanel.tsx` sin lista de relaciones, `tokens.css:37-60` (`--ag-*`
> con consumidor `AgentCard.tsx:26` — SE CONSERVAN).

---

## 1. F1 — Tokens (viven SOLO en `frontend/src/theme/tokens.css`)

Bloque nuevo `/* ayllu graph (S9-C) */` dentro de `:root`. Hex crudo SOLO acá.
Cada línea lleva comentario con la variable original del prototipo.

### 1.1 Tiers (mapeo tier→token codificado en el nombre)

| Token | Hex | Proto |
|---|---|---|
| `--tier-fable` | `#ffb84d` | `--leg` |
| `--tier-opus` | `#c084fc` | `--epi` |
| `--tier-sonnet` | `#6cb8f2` | `--rar` |
| `--tier-haiku` | `#86dd98` | `--com` |

**Modelo desconocido (función total, congelada):**
`tierClass(model: string): "t-fable" | "t-opus" | "t-sonnet" | "t-haiku" | null`
compara `model.trim().toLowerCase()` contra exactamente esos 4 literales; todo
lo demás → `null` → el nodo NO lleva clase de tier: borde `--ayllu-line`, sin
glow, `.aid` en `--ayllu-ink`. NUNCA default a opus (el prototipo mentía). El
aria-label anuncia el string crudo del modelo igual (`modelo {model}`).

### 1.2 Superficies, texto y acentos scoped

| Token | Hex | Proto | Token | Hex | Proto |
|---|---|---|---|---|---|
| `--ayllu-ground` | `#0d0a13` | `--ground` | `--ayllu-ok` | `#7fd6c9` | `--ok` |
| `--ayllu-panel` | `#171021` | `--panel` | `--ayllu-deny` | `#e0705f` | `--deny` |
| `--ayllu-panel2` | `#201730` | `--panel2` | `--ayllu-skill` | `#cbb36a` | `--sk` |
| `--ayllu-line` | `#372b4a` | `--line` | `--ayllu-cmd` | `#9d8fd8` | `--cmd` |
| `--ayllu-ink` | `#efe6d2` | `--ink` | `--ayllu-edge` | `#584a70` | `.edge stroke` |
| `--ayllu-dim` | `#a196a8` | `--dim` | `--ayllu-edge-cmd` | `#7a68a8` | `.edge.cmd` |
| `--ayllu-faint` | `#6f6480` | `--faint` | `--ayllu-elabel` | `#8d81a0` | `.elabel` |

**Tokens adicionales** (hexes crudos del digest §E/§H que AC-T1/A5 expulsan de
`ayllu-graph.css`):

| Token | Hex | Proto (uso) |
|---|---|---|
| `--ayllu-chip-bg` | `#141019` | `.skc` background |
| `--ayllu-skill-border` | `#8a6f35` | `.skillnode` border; `.skc` border al 33% via color-mix |
| `--ayllu-pill-bg` | `#1b1526` | `.skillnode` background |
| `--ayllu-region-line` | `#3b2f52` | `.region` border |

**Gold**: NO hay token nuevo. Todo gold del grafo = `var(--accent)` (`#d4af37`,
`tokens.css:21`) — D1 confirmada. `--edge.sedge` stroke = `--ayllu-skill-border`.

### 1.3 Glows/alphas — SOLO `color-mix`, porcentajes congelados

En `ayllu-graph.css`, cero hex. Receta: `color-mix(in srgb, var(<token>) <p>%, transparent)`.

| Uso (proto) | Expresión congelada |
|---|---|
| glow fable `#e8a33d40` | `0 0 14px color-mix(in srgb, var(--tier-fable) 25%, transparent)` |
| glow opus `#a35de838` | `0 0 11px color-mix(in srgb, var(--tier-opus) 22%, transparent)` |
| glow sonnet `#3f9be038` | `0 0 12px color-mix(in srgb, var(--tier-sonnet) 22%, transparent)` |
| glow haiku `#58c06b33` | `0 0 11px color-mix(in srgb, var(--tier-haiku) 20%, transparent)` |
| `.sel` `#e8b23c55` | `0 0 0 2px var(--accent), 0 0 26px color-mix(in srgb, var(--accent) 33%, transparent)` |
| `.skc` border `#8a6f3555` | `1px dashed color-mix(in srgb, var(--ayllu-skill-border) 33%, transparent)` |

### 1.4 Intactos (byte-idénticos)

Todo lo que ya existe en `tokens.css:8-91` — incl. los 24 `--ag-*`, `--accent`,
el bloque `@theme`. `AgentCard.tsx` no se toca. El dot sale SOLO del nodo del
grafo (`GraphNode.tsx:119-125` se elimina en Story B).

### 1.5 Fondo del canvas (hallazgo H3, resuelto acá)

El contenedor pannable de `GraphCanvas` gana clase `.ayllu-canvas` con
`background: var(--ayllu-ground)`. Sin esto, la etiqueta `.rl` (fondo
`--ayllu-ground`, §5.4) "corta" contra un fondo distinto (`--bg #0d0f12`) y las
superficies púrpura pierden el ground que las ancla. Archivo autorizado
(`GraphCanvas.tsx` MODIFY + `ayllu-graph.css`); cubre la fila 12 de R-DERIVA
como USO, no solo definición.

---

## 2. F4 — Fuentes (auto-hospedadas, D2 confirmada)

Archivos en `frontend/src/theme/fonts/` (woff2, subset latin), obtenidos una
sola vez por el developer (gstatic / google-webfonts-helper) y commiteados —
provisión en tiempo de desarrollo, CERO red en runtime. Licencia OFL las tres:
comentario de origen+licencia sobre el bloque `@font-face`.

| Archivo | family | weight |
|---|---|---|
| `cinzel-900.woff2` | Cinzel | 900 |
| `alegreya-sans-400.woff2` | Alegreya Sans | 400 |
| `alegreya-sans-700.woff2` | Alegreya Sans | 700 |
| `spline-sans-mono-400.woff2` | Spline Sans Mono | 400 |
| `spline-sans-mono-600.woff2` | Spline Sans Mono | 600 |

Todos los `@font-face` con `font-display: swap`. Stacks congelados (tokens en
`tokens.css`):

```css
--ayllu-font-display: "Cinzel", "Iowan Old Style", "Palatino Linotype", Georgia, serif;
--ayllu-font-body: "Alegreya Sans", "Gill Sans", "Segoe UI", system-ui, sans-serif;
--ayllu-font-mono: "Spline Sans Mono", ui-monospace, "SF Mono", Menlo, monospace;
```

**Glifos de estado** (`◆ ⟳ 🛇 ◈`): NO dependen de las webfonts (R6) — los
resuelve el fallback del sistema; el subset latin no los incluye a propósito.
Contingencia congelada: si `🛇` (U+1F6C7, cobertura pobre) rinde tofu en el
smoke 6.8, se sustituye por `⊘` (U+2298) — cambio de un literal, sin re-freeze
(los glifos son decorativos `aria-hidden`; la semántica viaja en el nombre, §3.3).

---

## 3. F2 + nodo — contrato del nodo rico

### 3.1 Dimensiones FIJAS por tipo (constantes exportadas, R2)

| Kind | width × height | Nota |
|---|---|---|
| `agent` | **200 × 96** | 3 filas (aid/sub/row); la `.row` puede envolver a 2 líneas de chips; `overflow: hidden` en la caja |
| `skill` | **150 × 28** | pill `.skillnode`; id trunca con ellipsis |
| `command` | **150 × 56** | `.cmdnode`, aid+sub |

Viven en `NODE_DIMENSIONS: Record<GraphNodeKind, {width, height}>` en
`graphDecor.ts` (§6); `graphLayout.ts` las importa (reemplaza
`GRAPH_NODE_WIDTH/HEIGHT`, `graphLayout.ts:55-57`) y las usan: anchors de
arista (por el kind de CADA extremo), `regionHeight`/`placeRegion` (por el kind
homogéneo de la región), y los tests. `LANE_WIDTH=240` y demás constantes de
layout NO cambian.

### 3.2 Decoración derivada (B1, mecanismo congelado)

`graphDecor.ts` exporta `AgentNodeDecor` y la derivación; `GraphNodeRecord`
(`graphLayout.ts:20-25`) gana UN campo `decor?: AgentNodeDecor` (solo nodos
agente) poblado en `collectNodes` — la derivación región/fase de S9-B intacta.

```ts
interface AgentNodeDecor {
  model: string;                 // crudo del contrato (contracts:267, requerido)
  cyclePhase?: string;
  preloadedSkills: string[];     // skillLinks kind==="preloaded" del agente, orden del map
  maxTurns?: number;
  canWrite: boolean;             // !(disallowed ?? "").includes("Write")  — E2: null/ausente = puede escribir
  hasMemory: boolean;            // memory !== undefined && memory.trim() !== ""  — E2: blank ≠ memoria
}
```

Cero ids cableados (AC-T3 vigila `graphLayout.ts`; el instrumento §7.3 se
extiende a `graphDecor.ts`).

### 3.3 Nombre accesible (D5) — plantilla LITERAL congelada

Nodo **agente** (reemplaza el `aria-label` actual `GraphNode.tsx:117`):

```
agente {id} · modelo {model} · fase {faseTxt} · máx {maxTurns} turnos · sin escritura · con memoria · skills precargadas: {skillsTxt}
```

Reglas de composición (función pura `buildAgentAriaLabel(decor, id, faseTxt)`
en `graphDecor.ts`, testeada con fixture completa y fixture sin opcionales — B5):

- Separador exacto: `" · "`. Sin colon tras `agente` (forma del REQ §6.5).
- `faseTxt` = el MISMO texto que la `.sub` visual: `cyclePhase` si existe; si
  no, la etiqueta de región en minúscula: `cycle→"ciclo"`, `entry→"entrada"`,
  `on-demand→"on-demand"`, `commands→"comandos"`, `unclassified→"sin clasificar"`.
  El segmento se emite siempre (model y fase son la identidad mínima).
- `máx {n} turnos`: solo si `maxTurns` existe.
- `sin escritura`: solo si `canWrite === false`. (`canWrite === true` no emite nada.)
- `con memoria`: solo si `hasMemory === true`.
- skills: 0 → segmento omitido; 1 → `{a}`; 2 → `{a} y {b}`;
  >2 → `{a}, {b} y {N} más` con `N = total − 2` (espeja el chip `+N`).
- Ejemplo completo: `agente po-analyst · modelo fable · fase 1 · máx 30 turnos · sin escritura · con memoria · skills precargadas: analyze-requirement y 2 más`
- Ejemplo mínimo (sin opcionales, puede escribir, sin memoria): `agente claude · modelo sonnet · fase on-demand`

Nodos **skill/comando**: conservan el formato actual `skill: {id}` /
`comando: {id}` (`KIND_LABEL`, `GraphNode.tsx:24-28`) — §6.5 aplica a los 5
datos de gobernanza, que son del agente.

TODO glifo visual (`◆ ⟳ 🛇 ◈ +N`) con `aria-hidden="true"` sin excepción.
`aria-pressed` sigue llevando el estado de selección (no se duplica en el
nombre). El `title` de cada chip visible lleva el nombre completo de la skill
(mejora progresiva).

### 3.4 Estructura visual del nodo agente (clases de `ayllu-graph.css`)

Digest §E traducido a tokens: `.node` 200px, gradiente `--ayllu-panel2 →
--ayllu-panel`, borde 1.5px `--ayllu-line`, radius 10, padding 9/11/8,
`transition: box-shadow .15s`; `.aid` `--ayllu-font-mono` 600 13.5px coloreado
por tier; `.sub` 9.5px uppercase tracking .07em `--ayllu-faint`; `.row` flex
gap 5 wrap margin-top 6; `.skc` mono 8.5px `--ayllu-skill` sobre
`--ayllu-chip-bg`; `.lock` `--ayllu-deny`; `.memb` `--ayllu-ok`;
`:focus-visible` outline 2px `var(--accent)` offset 3. Los estilos inline de
color actuales (`GraphNode.tsx:102-108`) migran a estas clases.

---

## 4. Aristas — contrato congelado

### 4.1 Mapeo dato→clase e identidad de arista

| Fuente | Clase | Key congelada (la comparten canvas y selección) |
|---|---|---|
| `edges[]` (relay) | `.rel` | `rel:{from}>{to}` |
| `skillLinks[]` | `.sedge` | `sk:{agent}>{skill}` |
| `commands[].agents[]` | `.cmd` | `cmd:{command}>agent:{id}` |
| `commands[].skills[]` | `.cmd` | `cmd:{command}>skill:{id}` |
| seleccionado incidente | `+ .hot` | — (modificador) |
| no relacionado con selección | `+ .dimmed` | — (modificador) |

`.cond` NO se implementa — DIFERIDO FU-S9C-1, ratificado in-vivo este run:
`AylluEdge` es `{from, to}` (`contracts:281-284`; control positivo:
`AylluSkillLink.kind` en `:292-296`). Ningún dato que ya viaje permite derivar
condicionalidad sin re-cablear jerarquía. Comentario en código citando el REQ.

### 4.2 Geometría (C1) — verbatim del digest §F

`<path>` con `k = max(40, |Δx|·0.45)` (h) / `max(36, |Δy|·0.45)` (v);
`bow = (a < b ? 1 : -1) * 26` SOLO si existen ambas direcciones del par y la
arista no es `sedge`; detección de pares recíprocos en helper puro de
`GraphEdgesLayer.tsx` sobre el set de keys `rel:*`. `GraphEdge` queda
presentacional puro: props `{from, to, bow, className, label?}` — calcula `d` y
el punto de etiqueta, no conoce el map. El marker de flecha actual
(`EDGE_MARKER_ID`) queda a criterio estético del developer (no-AC, REQ §6.3).

### 4.3 Etiquetas de arista — mecanismo sí, instancias vivas: cero (H5)

Punto medio `(mx, my−7+bow·0.6)` con fondo `.ebg` (fill `--ayllu-ground`) y
`.elabel` (10.5px 700 `--ayllu-elabel`). **Hoy ninguna arista lleva label**: el
componente actual no tiene prop de label y `AylluEdge` no transporta texto. Se
congela: el mecanismo se implementa y se testea con fixture (C3/C5), y en el
mapa vivo renderiza cero etiquetas — "no se inventan labels nuevos" (C3). Las
filas 37/40 de R-DERIVA quedan cubiertas como MECANISMO; la instancia viva
llega con FU-S9C-1 u otra fuente de datos futura. El smoke 6.8 NO debe esperar
etiquetas visibles.

### 4.4 Animación

Un solo `@keyframes flow { to { stroke-dashoffset:-16 } }` en
`ayllu-graph.css`; duraciones por clase (rel .9s / cmd 1.8s / hot .45s); cero
JS de animación. `@media (prefers-reduced-motion: reduce) { .edge { animation:
none !important } }` verbatim.

**Fallo de rendimiento evaluado y descartado como AC preventivo**: la animación
`stroke-dashoffset` es paint de main-thread (~40 paths finos ≈ 1–3 ms/frame en
hardware actual); pestaña oculta y ventana ocluida no pintan (throttling del
navegador), los `sedge` se desmontan con el toggle, y `reduced-motion` es la
escotilla del usuario. Sin mitigación adicional; FU-S9C-2 (animar solo `.hot`)
se activa SOLO si el smoke 6.8 muestra jank — el smoke incluye una mirada al
uso de CPU con el mapa quieto.

---

## 5. F3 — Atenuado con salvaguardas (D4) — CSS congelado

### 5.1 Valores y default

Default sin selección: TODO a opacidad plena, nada `.dimmed` (digest §G).
Con selección: `.node.sel`, aristas incidentes `.hot`, resto `.node.dimmed
{ opacity:.2 }` / `.edge.dimmed { opacity:.08 }`. `Escape` y click en fondo
limpian. El nodo `.sel` y su set relacionado JAMÁS llevan `.dimmed`.

### 5.2 Salvaguarda 1 — foco/hover restauran (bloque congelado)

```css
.node.dimmed:focus-visible, .node.dimmed:hover { opacity: 1; }
```

Ningún nodo atenuado sale del orden de Tab, recibe `tabindex="-1"` ni
`aria-hidden`. El foco de teclado siempre dispara `:focus-visible` en un
`<button>` → **ningún foco de teclado descansa sobre un elemento al 20%**:
o está restaurado (esta regla) o el nodo no está atenuado. Test D4: tabular a
un nodo atenuado y asertar opacidad computada 1.

### 5.3 Salvaguarda 2 — `prefers-contrast: more` (restaura a la BASE de cada clase)

```css
@media (prefers-contrast: more) {
  .node.dimmed { opacity: 1; }
  .edge.dimmed { opacity: .8; }       /* base .edge */
  .edge.cmd.dimmed { opacity: .45; }  /* base .cmd  */
  .edge.sedge.dimmed { opacity: .5; } /* base .sedge */
}
```

(No un `opacity:1` plano para aristas: devolvería MÁS opacidad que el estado
sin selección — el realce positivo `.sel`/`.hot` queda como única distinción.)

### 5.4 Salvaguarda 3 — relaciones como texto: `NodeDetailPanel` MODIFY FIRME

Verificado este run: `NodeDetailPanel.tsx` NO lista relaciones de grafo (solo
`skills`/`agents` propios del nodo). El condicional del REQ §7 se resuelve:
**MODIFY requerido** (Story D). Contenido congelado: bajo el detalle, sección
`relaciones` con hasta tres líneas de texto plano en el patrón existente del
panel — `recibe de: {ids}` (relays entrantes), `entrega a: {ids}` (salientes),
`convocado por: {ids}` (comandos que lo incluyen); cada línea solo si no vacía.
Derivado del MISMO `computeRelatedSet` (§6), no de un cálculo paralelo.

### 5.5 Regiones (D7)

`.region { border: 1.5px dashed var(--ayllu-region-line); border-radius: 14px;
pointer-events: none }` (solo el MARCO decorativo — los nodos hijos siguen
interactivos); `.rl` solapada al borde superior (top −9, left 14, fondo
`--ayllu-ground`, 10px, tracking .2em, uppercase, `--ayllu-faint`, 800). Se
conserva `role="group"` + `aria-label` + título como texto real (S9-B B7,
`GraphRegion.tsx`).

---

## 6. F5 — El corte de archivos (LOC congelado, E6)

`GraphCanvas.tsx` 273/300 con función principal 49/50 y `graphLayout.ts`
**297/300** (medidos este run) no absorben el delta. Corte congelado — la Fase
4b NO decide nada de esto en vuelo:

| Archivo | LOC hoy | Acción | Contenido congelado | LOC estimado |
|---|---|---|---|---|
| `lib/graphDecor.ts` (+`.test.ts`) | — | **CREATE (Story B, PRE-AUTORIZADO por este freeze)** | `NODE_DIMENSIONS` (§3.1) · `AgentNodeDecor` + derivación (§3.2) · `tierClass()` (§1.1) · `buildAgentAriaLabel()` (§3.3). Puro, sin DOM | ~120 |
| `lib/graphLayout.ts` | 297 | MODIFY | importa `NODE_DIMENSIONS` (borra `GRAPH_NODE_WIDTH/HEIGHT`), `regionHeight`/`placeRegion` kind-aware, `GraphNodeRecord.decor?` + 1 línea en `collectNodes`. Derivación región/fase INTACTA | ~300 · **válvula nombrada si >300**: mover `regionWidth`/`regionHeight`/`placeRegion` (geometría pura, ~20 LOC) a `lib/graphGrid.ts` (48/300 hoy — MODIFY pre-autorizado solo para ese traslado) |
| `lib/graphSelection.ts` (+`.test.ts`) | — | CREATE (Story D) | `computeRelatedSet(selectedKey, map): { nodeKeys: Set<string>; edgeKeys: Set<string> }` sobre las keys de §4.1 (relay+sedge+cmd incidentes + nodos al otro extremo). Determinista, puro | ~80 |
| `components/graph/GraphEdgesLayer.tsx` (+`.test.tsx`) | — | **CREATE FIRME (no condicional)** — promueve la función interna `GraphCanvas.tsx:94` | `buildEdges` extendido (relay+skill+command, `GraphCanvas.tsx:64` se muda acá) · detección de pares recíprocos/bow · asignación `hot`/`dimmed` por arista dado el related-set · render de la capa SVG + etiquetas | ~150 |
| `components/graph/GraphEdge.tsx` | 35 | MODIFY | presentacional puro (§4.2) | ~90 |
| `components/graph/GraphCanvas.tsx` | 273 | MODIFY | pierde `buildEdges` + capa interna (−~52), gana wiring de selección (related-set memoizado, clase `.dimmed` en nodos, Escape/click-fondo, `.ayllu-canvas`) | ~250 |
| `components/graph/GraphNode.tsx` | 131 | MODIFY | nodo rico §3; el dot (`:119-125`) se elimina | ~220 |
| `components/graph/GraphRegion.tsx` | 66 | MODIFY | §5.5 | ~80 |
| `components/graph/NodeDetailPanel.tsx` (+test) | 104 | **MODIFY FIRME** | §5.4 | ~130 |
| `routes/Ayllu.tsx` | 271 | MODIFY mínimo | import CSS, título en `--ayllu-font-display`. Delta ≤ +15 (la selección ya baja por props existentes) | ~285 |
| `theme/tokens.css` · `theme/fonts/*.woff2` · `components/graph/ayllu-graph.css` | — | §1 / §2 / clases §3–§5 | — |

El resto del set autorizado del REQ §7 sigue vigente; **este freeze añade al
set**: `graphDecor.ts`, `graphDecor.test.ts` y (solo como válvula del cap de
`graphLayout.ts`) `graphGrid.ts`. Cualquier otro archivo ⇒ BLOCKER de scope en
Fase 5. `useCanvasView.ts` byte-idéntico.

**AC-T5 aclarado (H2)**: el cap ≤300 (`kuraka.config.yaml:81
max_frontend_file_loc`, "React components stay small") aplica a archivos
FUENTE. Los archivos de test quedan fuera del instrumento: `GraphCanvas.test.tsx`
ya está en 483 LOC (preexistente — deuda registrada, NO de este ciclo) y el
literal del REQ lo volvería insatisfacible. Funciones ≤50 aplica a todo.

---

## 7. Instrumentos congelados (par CAL — corridos este run, 2026-08-29)

Cada instrumento se pegó con su disparo (control positivo = violación plantada
equivalente) y su estado limpio. Comandos EXACTOS — Fase 5 los re-corre tal cual.

### 7.1 AC-T2 — cero zustand/localStorage

```bash
grep -rn 'from "zustand"' frontend/src            # limpio: 0 matches, exit 1 ✔ (corrido)
grep -c zustand frontend/package.json             # dispara: 1 ✔ (control positivo, corrido)
grep -rn "localStorage" frontend/src              # limpio: 0 matches, exit 1 ✔ (corrido)
grep -c localStorage docs/process/REQ-20260829-S9C-paridad-visual.md   # control positivo
```

**NUNCA la palabra suelta `zustand`**: 3 falsos positivos confirmados este run
(`ConfigCard.test.tsx:26,64,241` — dato de fixture). El instrumento busca el
import.

### 7.2 AC-T1 — hex literal solo en tokens.css (archivos ENUMERADOS, sin `-v`)

```bash
grep -nE "#[0-9a-fA-F]{3,8}" \
  frontend/src/components/graph/GraphNode.tsx \
  frontend/src/components/graph/GraphEdge.tsx \
  frontend/src/components/graph/GraphEdgesLayer.tsx \
  frontend/src/components/graph/GraphCanvas.tsx \
  frontend/src/components/graph/GraphRegion.tsx \
  frontend/src/components/graph/NodeDetailPanel.tsx \
  frontend/src/routes/Ayllu.tsx \
  frontend/src/lib/graphLayout.ts \
  frontend/src/lib/graphDecor.ts \
  frontend/src/lib/graphSelection.ts
# limpio hoy sobre los existentes: 0 matches ✔ (corrido)
grep -cE "#[0-9a-fA-F]{3,8}" frontend/src/theme/tokens.css   # dispara: 34 ✔ (corrido)
grep -nE "#[0-9a-fA-F]{3,8}" frontend/src/components/graph/ayllu-graph.css  # debe dar 0 (A5 + §1.3)
```

Enumeración explícita — sin filtros `-v` (colisión "confi**rm**"/"at**test**",
S5c). Los dos CREATE aún no existen: en el estado final DEBEN existir y dar 0.

### 7.3 AC-T3 — cero ids cableados (extendido a graphDecor)

```bash
grep -n "po-analyst\|story-refiner\|final-auditor" \
  frontend/src/lib/graphLayout.ts frontend/src/lib/graphDecor.ts
# limpio hoy (graphLayout): 0 matches, exit 1 ✔ (corrido)
grep -c "po-analyst" .claude/skills/kuraka.md     # dispara: 6 ✔ (corrido)
```

### 7.4 A3 — cero red en fuentes

```bash
grep -rn "fonts.googleapis\|fonts.gstatic\|https://" frontend/src/theme/
# limpio: 0 matches, exit 1 ✔ (corrido)
grep -c "Google Fonts" docs/process/DIGEST-S9C-paridad-visual.md   # dispara: 1 ✔ (corrido)
```

(El comentario de origen de las fuentes §2 nombra la herramienta SIN pegar URL,
para no romper este instrumento.)

### 7.5 Byte-idénticos

```bash
git diff --stat -- frontend/src/lib/useCanvasView.ts frontend/src/components/AgentCard.tsx packages/contracts/ backend/
# debe dar vacío
```

---

## 8. Tabla de invariantes / ataque (columna "dónde")

| # | Invariante | Ataque que lo probaría | Dónde se hace cumplir |
|---|---|---|---|
| I1 | Modelo desconocido nunca hereda tier | fixture con `model: "gpt-5"` → sin clase `t-*`, borde base | `graphDecor.ts::tierClass` + test B7 |
| I2 | Campos opcionales E2: `disallowed`/`memory` ausentes o blank no rompen ni mienten | fixture sin opcionales → `canWrite: true`, `hasMemory: false`, aria mínimo §3.3 | `graphDecor.ts` derivación + test B5/B7 |
| I3 | Foco de teclado nunca descansa al 20% | Tab a nodo `.dimmed` → opacidad computada 1 | `ayllu-graph.css` §5.2 + test D4 |
| I4 | `prefers-contrast: more` ⇒ nada baja de su opacidad base | media query emulada, selección activa | `ayllu-graph.css` §5.3 + test D5 |
| I5 | Relación nunca comunicada solo por atenuado | seleccionar nodo → panel lista `recibe de/entrega a/convocado por` | `NodeDetailPanel.tsx` §5.4 + test D6 |
| I6 | Glifos jamás llegan al lector de pantalla | query de `◆ ⟳ 🛇 ◈ +N` sin `aria-hidden` → 0 | `GraphNode.tsx` + test B5 |
| I7 | `reduced-motion` detiene TODA arista | media query → `animation: none` | `ayllu-graph.css` §4.4 + test C4 |
| I8 | Bow recíproco a lados opuestos, nunca en sedge | fixture a↔b y sedge par | `GraphEdgesLayer` helper + test C5 |
| I9 | Selección y atenuado comparten una sola fuente de verdad | key de arista §4.1 idéntica en capa y related-set | `graphSelection.ts` consumido por ambos + test D9 |
| I10 | Caps LOC fuente ≤300 / función ≤50 | `wc -l` del set §6 al cierre | Fase 5, instrumento §6 (tests exentos, H2) |
| I11 | Cero escritura de estado (Q3) | instrumentos §7.1 | Fase 5 re-corre §7.1 |
| I12 | Layout estable con altura por tipo | fixture: anchors/regiones usan `NODE_DIMENSIONS[kind]` | `graphLayout.ts` + tests B4/C5 |

---

## 9. Estado del freeze

- [x] Hallazgos BLOCKER resueltos EN este documento (H1 corte/caps §6, H3 fondo §1.5)
- [x] Documento congelado creado en esta ruta
- [ ] Aprobación del usuario (gate de Fase 3)

**FROZEN AT 2026-08-29T00:00:00Z — NO CHANGES DURING IMPLEMENTATION**
