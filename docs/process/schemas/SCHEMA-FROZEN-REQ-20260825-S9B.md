# SCHEMA FROZEN — REQ-20260825-S9B (jerarquía del canvas derivada del mount)

**FROZEN AT 2026-08-25T00:00:00Z — NO CHANGES DURING IMPLEMENTATION**

> Fase 3 (`architect-reviewer`). Congela el contrato de clasificación, la
> semántica de fallo, el layout por regiones, los toggles/encuadre y los
> instrumentos calibrados (par CAL). Sin base de datos (adr-003): el "schema"
> es el contrato zod + el contrato de parseo de `skills/kuraka.md`.
> **Todo lo marcado `[E1]` fue EJECUTADO contra la fuente real este run**
> (mecanismo corrido en scratchpad contra `.claude/skills/kuraka.md`,
> byte-idéntico al del vault por contrato del mount — REQ §10).

---

## 1. F1 — Contrato de clasificación

### 1.1 Contrato zod (texto exacto — `packages/contracts/src/index.ts`)

```ts
/** App-owned closed vocabulary (como AylluDocKind, contracts:254) sobre
 *  universo ABIERTO de agentes: el fallback garantiza función total. */
export const AylluRegion = z.enum(["cycle", "entry", "on-demand", "unclassified"]);
export type AylluRegion = z.infer<typeof AylluRegion>;

// AylluAgent (contracts:258-268) gana EXACTAMENTE dos campos; ninguno existente
// cambia; `raw` sigue ausente del map (contracts:257):
//   region: AylluRegion,                    // requerido
//   cyclePhase: z.string().optional(),      // solo region === "cycle"; token "1"|"2.5"|"4a"…
```

**Invariante de totalidad**: `region` es requerido PORQUE la clasificación es
una función total — todo agente del universo recibe región, siempre, incluso
con `kuraka.md` ausente o irreconocible (→ `unclassified`, §2). El schema
nunca rechaza un agente por desconocido.

### 1.2 Dónde vive el clasificador (D1 + E6, amplía REQ §8)

**Módulo nuevo `backend/src/services/ayllu-classify.ts`** (capa service,
hermano de `ayllu-map.ts`). NO es la propuesta YAGNI-local del REQ §8: la
fuerza el cap de LOC, no la abstracción prematura:

- `ayllu-map.ts` está en **263 LOC** con `max_file_loc: 400`
  (`kuraka.config.yaml:79`); el clasificador estimado es **+120–150 LOC**
  → 385–415, en o sobre el cap. E6 exige resolverlo EN el freeze, no en Phase 5.
- Contrato del módulo: **puro** — sin fs, sin env, sin spawn:

```ts
export interface AgentClassification { region: AylluRegion; cyclePhase?: string }
export function classifyAgents(
  kurakaRaw: string | undefined,          // undefined = fuente ilegible (§2)
  agentIds: Set<string>,
): Map<string, AgentClassification>;
```

- `buildAylluMap` (`ayllu-map.ts:227`) hace UNA lectura
  (`readSkillRaw(vaultRoot, "kuraka")`, primitivo existente,
  `aylluRepository.ts:84-86`), llama `classifyAgents` UNA vez, y estampa el
  resultado sobre cada agente — **incluidos los degradados de
  `degradedAgent()` (`ayllu-map.ts:103-119`)**: la clasificación viene de las
  tablas, no del archivo del agente, así que un frontmatter roto NO implica
  `unclassified`. `degradedAgent` no fija región; el estampado posterior la fija.
- El map `id → classification` usa `.get(id) ?? { region: "unclassified" }`.

### 1.3 Locators de las tablas (contrato del parser — POR HEADER, nunca por línea)

Los números de línea del REQ (`:96-114` etc.) son EVIDENCIA de este run, no
contrato: derivan con cada versión de la suite. El parser localiza **por
encabezado**:

| Fuente | Locator (regex sobre el raw, flag `m`) | Región | cyclePhase |
|---|---|---|---|
| Phase-Agent-Skill Map | `^## Phase-Agent-Skill Map` → primera tabla siguiente | `cycle` | token de la celda Phase |
| Conditional agents | `^### Conditional agents` → primera tabla siguiente | `cycle` | token de la celda Phase |
| Entry agents | `^Entry agents` → ese párrafo (hasta línea en blanco) | `entry` | — |
| On-demand agents | `^### On-demand agents` (prefijo — el header real sigue con "(outside the phase map)") → primera tabla siguiente | `on-demand` | — |

**Parseo de tabla** (mismo mecanismo para las 3):
1. Desde el locator, tomar el primer bloque contiguo de líneas que empiezan
   con `|`. Primera línea = header; segunda (separador `---`) se descarta;
   el resto son filas. El bloque termina en la primera línea no-`|`.
2. Celdas por `split("|")` + trim. **Índice de columna por nombre exacto de
   celda de header**: `Agent` y (donde aplique) `Phase`. Esto hace el parser
   inmune a reordenar columnas `[E1: headers reales verificados —
   Phase-Map: Phase|Agent|Skill|Gate · Conditional: Phase|Agent|Condition ·
   On-demand: Agent|Invoke when|Never as a substitute for]`.
3. Extracción **cell-scoped, nunca row-scoped**: ids backticked SOLO de la
   celda Agent, vía el `refs(cell, agentIdSet)` existente
   (`ayllu-map.ts:55-64`). Motivo verificado: la columna 3 de la tabla
   on-demand contiene `` `po-analyst` ``, `` `security-reviewer` ``,
   `` `deployment-verifier` ``, `` `migration-reviewer` `` (kuraka.md:128-134)
   — row-scoped los contaminaría y solo la precedencia los salvaría de
   casualidad.
4. Token de fase: `^(\d+(?:\.\d+)?)([ab])?` sobre el TEXTO de la celda Phase;
   token = grupo1 + (grupo2 ?? "") (`"4a. Backend Impl"` → `4a`;
   `"5 (sub)"` → `5`; `"2.5. Test Planning"` → `2.5`). Celda Phase sin match
   → región `cycle` con `cyclePhase` ausente (el frontend lo apila en una
   columna final de la banda del ciclo, §3.2).
5. Filas cuya celda Agent no contiene ningún id del universo (orquestador en
   3.9 y 6.8) no producen clasificación `[E1: verificado — ninguna produjo]`.
6. Entry: `refs(párrafo, agentIdSet)` sobre el párrafo completo
   (`kuraka-modes.md` de la línea siguiente no matchea el universo `[E1]`).

### 1.4 Precedencia (D2 — estructural, first-wins)

- Orden de fuentes: **Phase-Map > Conditional > Entry > On-demand**; dentro de
  cada tabla, de arriba hacia abajo. El PRIMER match fija `region` y
  `cyclePhase`; los siguientes se ignoran (`test-engineer` conserva `2.5`,
  su primera fila `[E1]`).
- **INVARIANTE (no regla de orden): el marcador `**Phase:**` del body NUNCA es
  input de `region`/`cyclePhase`.** `classifyAgents` ni siquiera recibe los
  bodies de los agentes — su firma (§1.2) lo hace imposible por construcción.
  `extractPhase` (`ayllu-map.ts:67-77`) y el campo `phase` quedan
  byte-idénticos (display only; puede "mentir": `jira-ticket-sync` muestra
  `0 (pre-flow, conditional)` pero clasifica `on-demand`).

### 1.5 Salida observada `[E1 — mecanismo EJECUTADO contra kuraka.md real, no razonado]`

Snapshot de referencia (NO normativo para tests — los tests usan fixtures y
conteos relativos, A6/A10): 23 agentes → **12 cycle, 7 on-demand, 3 entry,
1 unclassified**. Las 4 formas canónicas confirmadas:

| Agente | region | cyclePhase | Por qué es la forma canónica |
|---|---|---|---|
| `jira-ticket-sync` | `on-demand` | — | tabla gana al body-marker `Phase: 0` |
| `pattern-detector` | `unclassified` | — | en NINGUNA tabla (solo prosa `:422`) |
| `inti` / `arki` / `amauta` | `entry` | — | párrafo de entrada |
| `migration-reviewer` | `cycle` | `5` | conditional, `5 (sub)` → `5` |
| `test-engineer` | `cycle` | `2.5` | multi-fase (2.5 y 6), first-wins |
| `backend-developer` / `frontend-developer` | `cycle` | `4a` / `4b` | sufijo de sub-fase |

A6 se aserta vía fixture que reproduce estas formas; el freeze añade además el
centinela vivo de §2.2.

---

## 2. F2 — Semántica de fallo de la fuente

### 2.1 Runtime: degradación VISIBLE, nunca 500

| Falla | Comportamiento congelado |
|---|---|
| `skills/kuraka.md` ausente / ilegible (`readSkillRaw` lanza `NotFoundError`/`VaultUnreadableError`) | `buildAylluMap` **captura** solo esa lectura, pasa `undefined` a `classifyAgents` → todos `unclassified`. El endpoint responde **200 con el map completo**. La captura es EXCLUSIVA de la lectura de kuraka.md — `checkVaultRoot` y el resto de errores del repositorio siguen propagando como hoy |
| Un locator no matchea (tabla renombrada/movida) | Esa fuente aporta cero clasificaciones; las demás fuentes siguen. Los agentes no cubiertos caen a `unclassified` |
| Tabla matchea pero sin columna `Agent`/`Phase` en el header | Igual que locator sin match: fuente vacía, sin throw |

Esto respeta el par de convenciones del proyecto: *empty no es error* (200 con
contenido) y *no silent failure* — el fallo ES visible: la región
**"Sin clasificar" se enciende** con los agentes caídos (§3.4), que es
exactamente la señal en la UI.

### 2.2 Test-time: centinela de deriva (respuesta al criterio 1 — el fallo NO es silencioso)

La degradación runtime por sí sola sería "visible si alguien mira". El freeze
añade detección **ruidosa** donde ya existe la única suite viva-contra-vault
sancionada (`backend/tests/ayllu-parity.test.ts`, environment-guarded, skip
visible):

```
S9B-sentinel (guarded, junto a S2.43/S2.44): con el vault real,
  agents.filter(r === "cycle").length ≥ 1
  AND agents.filter(r === "entry").length ≥ 1
  AND agents.filter(r === "on-demand").length ≥ 1
```

Conteos **relativos** (≥1 — cumple A10/B11, robusto a cualquier vault
plausible). Si una versión futura de la suite renombra un header, este test se
pone ROJO en el siguiente gate — deriva de locator detectada en CI, no
descubierta por un usuario mirando el canvas. No aserta agentes concretos
contra el vault vivo (eso queda en fixtures, A6) para no acoplarse al
contenido; aserta que las TRES fuentes parsean.

### 2.3 Paridad (N2 — premisa CORREGIDA por lectura del body, regla 19 R-CUERPO)

**Hallazgo**: `ayllu-parity.test.ts` NO compara agentes "campo a campo". Su
tipo `PythonMap` declara `agents: Array<{ id: string }>` (`:76`) y las
aserciones son: igualdad de SETS de ids (S2.43), conteos, edges
filtrados+dedupeados, pair-set de skillLinks y `suite` (S2.44, `:104-153`).
**Añadir `region`/`cyclePhase` NO puede romper esta suite** — R2 del REQ baja
de Media a Baja, y A9 se reescribe así:

- **A9 (congelado)**: cambio de solo-comentario + centinela. (a) Comentario en
  la cabecera del test citando este freeze: `region`/`cyclePhase` son campos
  app-only sin contraparte en `kuraka-map.py`; la paridad compara ÚNICAMENTE
  la proyección S9 (id-sets, conteos, edges, skillLinks pair-set, suite) y
  **ningún campo app-only entra jamás en una aserción de paridad**. (b) El
  centinela §2.2 se añade en este archivo. Ninguna aserción existente cambia.

---

## 3. F3 — Layout por regiones (geometría y orden)

### 3.1 Estructura (congela ESTRUCTURA e INVARIANTES; los px exactos son
constantes con nombre en `graphLayout.ts`, decisión del implementador)

Orden vertical de bandas (constantes `REGION_*` module-level, nunca literales
inline):

1. **"Ciclo /kuraka · fases 1–7"** — banda superior, agentes `region: "cycle"`.
2. **"Entrada · una vez por proyecto"** (izquierda) y **"On-demand · fuera del
   ciclo"** (a su derecha) — segunda banda.
3. **"Comandos · los workflows que convocan al ayllu"** — banda inferior, TODOS
   los nodos command.
4. **"Sin clasificar · no declarados en `kuraka.md`"** — SOLO si tiene ≥1 nodo
   (si no, ni la banda ni su título existen en el output).
5. **Skills**: banda/agrupación propia, renderizada solo con el toggle ON (§4).

### 3.2 Dentro del ciclo (D3)

- **Columna por parte numérica distinta** de `cyclePhase` presente, orden
  ascendente **numérico** (`parseFloat` de grupo1 — nunca sort lexicográfico:
  `2.5 < 3 < 6.5 < 7`). Columnas sin agentes no se dibujan.
- **Misma parte numérica = misma columna**, apilado vertical con comparador
  congelado: `(parteNumérica asc, sufijo asc con "" < "a" < "b", id asc)` →
  `backend-developer` (4a) sobre `frontend-developer` (4b);
  `code-reviewer` sobre `migration-reviewer` (misma clave `5`, id asc).
- Agentes `cycle` sin `cyclePhase` (celda Phase sin token, §1.3.4): columna
  final de la banda del ciclo, apilados por id.
- `computeLayout` sigue **pura y determinista** (contrato de
  `graphLayout.ts:1-5`): sin `Date.now()`/`Math.random()`/DOM; mismo input →
  mismas posiciones. Independiente de los toggles (§4.2).

### 3.3 Cero jerarquía cableada

`graphLayout.ts` no contiene NINGÚN id de agente ni mapa de coordenadas
curado. Instrumento congelado y calibrado en §6 (I-B3, versión reforzada: los
23 ids, no 3).

### 3.4 Región "Sin clasificar"

Membresía = `region === "unclassified"` del payload — el frontend NUNCA
re-deriva región. Con el vault de hoy contiene `pattern-detector` hasta que
FU-S9B-1 (fix upstream en el vault) se aplique; hecho eso, desaparece sola.

### 3.5 Bounds y fitScale (mecanismo nombrado — cierra el hueco de B5)

- `graphLayout.ts` exporta un helper **puro**
  `layoutBounds(positions: LayoutPositions): { width: number; height: number }`
  (usa `GRAPH_NODE_WIDTH`/`GRAPH_NODE_HEIGHT` + los rects de región).
- `Ayllu.tsx` computa `fitScale = min(viewportW / width, viewportH / height)`
  del contenedor real y lo pasa al hook (§4.3).

---

## 4. F4 — Toggles y encuadre

### 4.1 Toggles (D4)

- Estado **`useState` local en `Ayllu.tsx`** (junto al estado de posiciones
  existente, `Ayllu.tsx:160-171`), pasado por props. Q3 prohíbe PERSISTENCIA
  (localStorage/zustand) y el botón "Reordenar" — no el estado transitorio.
- Defaults: **skills OFF, comandos ON**. Semántica: ocultar una categoría
  oculta sus nodos Y sus edges/`skillLinks` incidentes.
- **Los toggles filtran en RENDER, nunca mutan el input de `computeLayout`**:
  las posiciones se computan siempre para TODOS los nodos, así (a) el layout
  sigue determinista e independiente del estado UI, (b) encender un toggle no
  recoloca nada ni pisa el drag en sesión (B8: el contrato
  copy-into-local-state de `Ayllu.tsx:168-171` se conserva).
- A11y (B7): toggles `<button aria-pressed>` reales, teclado + foco visible,
  labels bilingües español-primero; cada región `role="group"` +
  `aria-label`; títulos como texto real (no solo trazo SVG);
  `prefers-reduced-motion` respetado (el hook ya lo expone,
  `useCanvasView.ts:47-50`).

### 4.2 Encuadre (D5 — cierra SMOKE-1)

`useCanvasView.ts` (verificado este run: `MIN_SCALE = 0.5` en `:34`,
`clampScale` en `:39-41`):

- El hook gana el parámetro `fitScale`:
  `useCanvasView(fitScale?: number)`; piso efectivo
  `floor = Math.min(MIN_SCALE, fitScale ?? MIN_SCALE)`;
  `clampScale(s) = Math.min(MAX_SCALE, Math.max(floor, s))`.
- **Vista inicial**: `scale = clampScale(fitScale)` con el grafo completo en
  viewport (verificación literal de la outcome sentence en 6.8).
- `MAX_SCALE = 2.0` intacto. Zoom-out manual llega hasta `floor` (ver todo el
  grafo con cualquier vault futuro).

---

## 5. E6 — LOC en el freeze (medido este run)

| Archivo | LOC hoy | Delta est. | Proyección vs cap 400 |
|---|---|---|---|
| `backend/src/services/ayllu-map.ts` | 263 | +~15 (wiring) | ~278 OK — el clasificador NO entra aquí (§1.2) |
| `backend/src/services/ayllu-classify.ts` | 0 (CREATE) | ~120–150 | OK |
| `frontend/src/lib/graphLayout.ts` | 107 | reescritura ~+100 | ~210 OK |
| `frontend/src/components/graph/GraphCanvas.tsx` | 217 | +~80 (regiones+toggles render) | ~300 OK; **si supera 400 → extraer `GraphRegion.tsx` (fila CREATE-opcional de §7) se vuelve OBLIGATORIO** |
| `frontend/src/lib/useCanvasView.ts` | 128 | +~15 | ~143 OK |

`max_function_loc: 50` aplica igual (precedente: Phase 5 FIX 3 ya partió
`Ayllu.tsx` por esto).

## 5.1 Set autorizado ENMENDADO (siembra el scope-check de Phase 5)

Tabla §7 del REQ **más** estas filas (consecuencia de §1.2):

| Archivo | Acción |
|---|---|
| `backend/src/services/ayllu-classify.ts` | **CREATE** — clasificador puro (§1.2) |
| `backend/tests/ayllu-classify.test.ts` | **CREATE (opcional)** — los tests A8 pueden vivir aquí o en `ayllu-map.test.ts`; cualquiera de los dos es in-scope |

Blast-radius verificado (regla 9): los únicos archivos que construyen fixtures
de `AylluAgent`/`AylluMap` son `backend/tests/ayllu-map.test.ts`,
`backend/tests/ayllu-routes.test.ts` y
`frontend/src/components/graph/GraphCanvas.test.tsx` — todos ya autorizados en
§7. `frontend/src/api/ayllu.ts` solo consume el tipo (aditivo, no rompe).
Fuera de este set enmendado ⇒ BLOCKER de scope en Phase 5.

---

## 6. Instrumentos congelados — par CAL (disparo + limpio, CORRIDOS este run)

| ID | Comando congelado (exacto) | Limpio (hoy) | Control positivo (dispara) |
|---|---|---|---|
| I-B3 | `grep -nE '(po-analyst\|story-refiner\|test-engineer\|architect-reviewer\|backend-developer\|frontend-developer\|code-reviewer\|security-reviewer\|migration-reviewer\|final-auditor\|e2e-tester\|deployment-verifier\|inti\|arki\|amauta\|pentest-auditor\|sentry-resolver\|jira-ticket-sync\|pattern-detector)' frontend/src/lib/graphLayout.ts` | exit 1, 0 matches ✓ | mismo patrón vs `.claude/skills/kuraka.md` → 10+ matches ✓. Refuerza el B3 del REQ (3 ids → los 23: un mapa curado con `test-engineer` pasaba el original) |
| I-B6 | `grep -nE "#[0-9a-fA-F]{3,8}" <archivos frontend tocados, incl. GraphRegion.tsx si se crea>` | exit 1 sobre los 4 archivos frontend de §7 ✓ | vs `frontend/src/theme/tokens.css` → 34 matches ✓ |
| I-B12a | `grep -rn "localStorage" frontend/src` | exit 1 ✓ | `grep -c localStorage docs/process/REQ-20260825-S9B-jerarquia-canvas.md` → 2 ✓ |
| I-B12b | `grep -rn 'from "zustand"' frontend/src` | exit 1 ✓ | `grep -c zustand frontend/package.json` → 1 ✓. **La palabra suelta queda PROHIBIDA como instrumento**: `zustand` es dato de fixture en `ConfigCard.test.tsx` (verificado: único archivo con la palabra) — N1 confirmada |
| I-A5 | Byte-identidad de `extractPhase`/`phase`: verificación del orquestador en Phase 5 — `git diff` del rango `ayllu-map.ts:67-77` vacío + fixture A8 "body-marker ignorado" | el rango existe hoy tal cual (leído este run) | cualquier edit del rango aparece en el diff (instrumento = diff, dispara por construcción) |
| I-SENT | Centinela §2.2 en `ayllu-parity.test.ts` (guarded) | `[E1]` la clasificación real da 12/3/7 ≥ 1 en las tres regiones ✓ | renombrar un header en un fixture-espejo del parser (caso A8 "tabla sin matches") demuestra la caída a `unclassified` — el mismo mecanismo que pondría rojo el centinela |

Regla para Phase 4/5: estos comandos se corren TAL CUAL (sin pipes — hook de
gate integrity). Un instrumento que no pueda ejecutarse tal cual está roto y se
repara ANTES de usarlo como gate.

---

## 7. Invariantes congelados — tabla ataque/propiedad (con "dónde")

| # | Invariante | Dónde se hace cumplir |
|---|---|---|
| V1 | Clasificación = función total; enum cerrado nunca rechaza agente | `classifyAgents` fallback + zod requerido (`contracts`); test A7 |
| V2 | Body-marker `**Phase:**` jamás es input de región | Firma de `classifyAgents` (no recibe bodies) — §1.4; fixture A8 |
| V3 | Fuente rota ⇒ 200 + `unclassified`, nunca 500; catch SOLO en la lectura de kuraka.md | `buildAylluMap` (`ayllu-map.ts:227+`); test A8 "kuraka.md ausente" |
| V4 | Deriva de formato es RUIDOSA: región visible + centinela rojo | UI §3.4 + `ayllu-parity.test.ts` §2.2 |
| V5 | Paridad ciega a campos app-only; ninguna aserción existente cambia | `ayllu-parity.test.ts` comentario + esta regla (§2.3) |
| V6 | Extracción cell-scoped por header-name; nunca row-scoped ni line-number | `ayllu-classify.ts` §1.3; fixtures A8 |
| V7 | Layout puro/determinista, independiente de toggles; toggles = filtro de render | `graphLayout.ts` + `Ayllu.tsx` §4.1; tests B9 (determinismo), B10 |
| V8 | Sin persistencia de estado UI (Q3) | I-B12a/b calibrados (§6) |
| V9 | Cero ids/coordenadas cableados en frontend | I-B3 (23 ids) §6; B3 |
| V10 | Piso de escala `min(MIN_SCALE, fitScale)`; encuadre inicial completo | `useCanvasView.ts` §4.2; smoke 6.8 |
| V11 | Un solo lector fs: primitivos existentes de `aylluRepository`; cero writes, cero spawn nuevo | §1.2 (classify es puro); scope-check Phase 5 (`aylluRepository.ts` intacto) |
| V12 | Ningún test con conteos absolutos del vault (23/28/14) | A10/B11; centinela usa ≥1 |
| V13 | Archivos ≤ 400 LOC / funciones ≤ 50 | §5; si GraphCanvas > 400 → GraphRegion.tsx obligatorio |

---

## 8. Estado del freeze

- [x] Hallazgos BLOCKER: ninguno pendiente (la corrección de A9/N2 y la
      ubicación del clasificador quedan RESUELTAS en este documento)
- [x] Documento de schema congelado creado en esta ruta
- [ ] Aprobación del usuario (gate de Fase 3)

**FROZEN — NO CHANGES DURING IMPLEMENTATION.** Cualquier cambio requiere
re-abrir Fase 3 (regla 19 R-ESPEJO: cuerpo primero, cabecera al final).
