# REQ-20260825-S9B-jerarquia-canvas: El canvas `/ayllu` muestra la jerarquía real del sistema, derivada del mount

> La vista `/ayllu` debe mostrar la jerarquía del sistema Kuraka como el prototipo:
> agentes agrupados en **regiones con título** y, dentro del ciclo, **ordenados por fase**.
> Restricción central (palabras del usuario): la jerarquía *"debe obtenerlo de los
> elementos que se montan de kuraka mount"* — **no se copian coordenadas del prototipo**,
> se derivan de `skills/kuraka.md` (instalado por el mount).
> Fase 1+2 COMBINADAS (rules/17 T3). Stories embebidas en §12.
> Fuente de evidencia: `docs/process/DIGEST-S9B-jerarquia.md` (todo lo citado
> `[VERIFICADO digest §X]` fue reproducido por el orquestador — regla 19, no re-derivar).
> Rama de trabajo: `feat/integration-s1-s9`, base `c3c7edc`.

## Workflow Status

Pipeline propuesto: **1+2 combinadas · 3 · 4a · 4b · 5 · 6.8**

> **Delta vs el pipeline anunciado (1+2 · 3 · 4b · 5 · 6.8):** la recomendación D1
> (§6.1) clasifica en el **backend**, así que entra **4a**. Si el usuario rechaza
> D1-backend en este gate, 4a se cae y el análisis de D1 se re-abre (no el resto).

- [x] Phase 1+2: PO Analysis + Story Refinement (combinadas, T3) — ESTE DOCUMENTO
- [ ] ~~Phase 2.5: Test Planning~~ — **SKIPPED**: los tests van embebidos en las stories (fixtures de tablas + layout determinista, no plan nuevo)
- [ ] Phase 3: Architect Review + freeze — **SÍ va**: congela el contrato de clasificación (§6.1–6.2: locators de las tablas, precedencia, fallback, y cómo trata `ayllu-parity.test.ts` los campos nuevos)
- [ ] Phase 4a: Backend (Story A — clasificador + contrato)
- [ ] Phase 4b: Frontend (Story B — layout por regiones + toggles + encuadre)
- [ ] Phase 5: Code Review (scope-fidelity sobre el set de §7, T9)
- [ ] ~~Phase 5.5: Security Review~~ — **SKIPPED**: sin superficie nueva de ataque — mismo endpoint read-only, se lee UN archivo más (`skills/kuraka.md`) por los mismos primitivos de `aylluRepository` ya auditados en S9; cero writes, cero spawn
- [ ] ~~Phase 6: Tests (fase dedicada)~~ — **SKIPPED**: tests dentro de cada story (AC A8–A10, B9–B11); el gate de salida corre las suites igual
- [ ] ~~Phase 6.5: E2E (Playwright)~~ — **SKIPPED**: sin Playwright en el proyecto
- [ ] ~~Phase 6.7: Deploy verification~~ — **SKIPPED**: sin infra de deploy (v1 = localhost)
- [ ] Phase 6.8: Runtime smoke (verifica la outcome sentence de §2, literal, en el navegador)

## 0. GATE0 — requirement-consistency-check

**Veredicto: PROCEED-WITH-NOTES** (0 bloqueantes; 5 decisiones de gate D1–D5 con
recomendación en §6; 2 notas).

| # | Check | Resultado |
|---|---|---|
| C1 | DoD / oráculo de aceptación | PASS — outcome sentence §2, verificable en navegador |
| C2 | Decisión reversible sin valor declarado | NOTA→gate — D1–D5 llegan como preguntas explícitas del orquestador; cada una tiene recomendación con razones en §6 y default seguro; se confirman en este gate, no bloquean el análisis |
| C3 | Traza del comportamiento actual | PASS — digest §C: 18 carriles desde el string crudo de `**Phase:**`, ancho 6400px vs fitScale 0.22 clampeado a 0.5 `[VERIFICADO digest §C]` |
| C4 | Trabajo ya existente | PASS — verificado que NO existe concepto de región: `grep -rni region frontend/src backend/src packages/contracts/src --include="*.ts" -l` → exit 1, 0 archivos; control positivo: mismo patrón contra el digest → 2 hits (regla 19 R-CONTROL) |
| C5 | Asunción de forma de datos | PASS — las 3 tablas + la línea de entrada leídas este run (`kuraka.md:96-137`); shape de `AylluAgent` leído este run (`packages/contracts/src/index.ts:258-268`) |
| C6 | Contradicción | NOTA — el pipeline anunciado no incluía 4a pero D1-backend lo requiere; flagged arriba, se resuelve en este gate |
| C7 | Alcance ambiguo | PASS — Ola B explícitamente FUERA (decisión del usuario, digest §E); el fallback para agentes no tabulados queda definido (D2, §6.2), no ambiguo |

**Notas (registradas, se procede):**

- **N1 (zustand es dato, no uso)**: el instrumento del AC negativo de Q3 debe apuntar
  al **import**, no a la palabra: `zustand` aparece legítimamente como DATO de fixture
  en `ConfigCard.test.tsx:26,64,241` (config de un proyecto consumidor) y como
  dependencia declarada (`frontend/package.json:21`) — verificado este run. El
  instrumento calibrado va en B12.
- **N2 (parity test)**: `backend/tests/ayllu-parity.test.ts` compara el map contra la
  referencia Python campo a campo (S9 D1). Los campos nuevos `region`/`cyclePhase` son
  adiciones de la app SIN contraparte Python — Phase 3 debe congelar que el diff de
  paridad los excluye (riesgo R2, §9).

## 1. Requirement Summary

Hoy `graphLayout.ts:74-95` agrupa los agentes por el string crudo del marcador
`**Phase:**` de cada body → 18 carriles sin agrupación semántica, 6400px de ancho, y
un `MIN_SCALE=0.5` que impide encuadrar (necesita 0.22) `[VERIFICADO digest §C]`. El
prototipo agrupa los 23 agentes en 4 regiones tituladas con el ciclo ordenado por fase
— pero con un mapa de coordenadas curado a mano (digest §B). Este ciclo deriva esa
misma jerarquía **de los archivos que instala el mount**: las tablas Phase-Agent-Skill
Map (`kuraka.md:96-114`), Conditional agents (`:115-120`), On-demand agents
(`:121-135`) y la línea de entry agents (`:136-137`) `[VERIFICADO — leídas este run]`.
El backend clasifica y expone `region` + `cyclePhase` por agente; el frontend posiciona
por región y fase, con títulos accesibles, y arregla el piso del clamp de escala.

## 2. Outcome sentence (verbatim — Phase 6.8 verifica exactamente esta frase)

> **Cuando este ciclo cierre, el usuario abre `/ayllu` y ve el ayllu como el
> prototipo: los agentes agrupados en regiones tituladas (Ciclo · fases 1–7 ordenado
> por fase con sus bifurcaciones, Entrada, On-demand, Comandos), el grafo completo
> entra en pantalla al abrir, y ningún id de agente ni coordenada está cableado a
> mano — la jerarquía se deriva de los archivos que instala `kuraka mount`.**

## 3. Scope

### In Scope

1. **Contrato**: `AylluAgent` gana `region` (enum cerrado de la app) y `cyclePhase`
   (clave de orden, opcional). `packages/contracts/src/index.ts:258-268`.
2. **Backend**: clasificador en `ayllu-map.ts` que parsea las tablas de
   `skills/kuraka.md` (leído vía `readSkillRaw` existente — `aylluRepository.ts:16-18`
   ya mapea skill→`skills/`) y asigna región + fase por agente, con precedencia y
   fallback definidos (§6.1–6.2).
3. **Frontend**: `graphLayout.ts` reescrito a layout por regiones (§6.3–6.4);
   títulos de región accesibles; toggles efímeros para skills/comandos (§6.4);
   piso del clamp `min(MIN_SCALE, fitScale)` (§6.5).
4. Tests de ambos lados, con conteos **relativos a la fixture** (nunca 23/28/14).

### Out of Scope

- **Ola B** — teñir agentes con overrides por proyecto (decisión del usuario: ciclo
  aparte; necesita selector de proyecto y leer `projects/<slug>/overrides/`).
- **Ola C** — `firePulse` (pulso viajero por arista) del prototipo.
- **Reset a `HOME0` / botón "Reordenar"** — A9 diferido por el usuario; Q3 de S9
  sigue vigente (digest §E).
- **Colores por tier de modelo** (`TIERC` del prototipo) — no pedido en este ciclo.
- **Editar el vault**: si falta `pattern-detector` en la tabla on-demand, eso es un
  cambio del FRAMEWORK (follow-up FU-S9B-1, §11), no de esta app.
- `extractPhase` y el string `phase` de display (`ayllu-map.ts` AC9 de S9): intactos.

## 4. Table Inventory

N/A — sin base de datos (adr-003: el filesystem es el store). Sin cambios.

## 5. Affected Endpoints

Ninguno nuevo. `GET /api/ayllu/map` conserva ruta, método y auth; el payload
`AylluAgent` se **enriquece** con `region` + `cyclePhase` (aditivo — ningún campo
existente cambia ni desaparece; `raw` sigue ausente del map, `contracts:257`).

## 6. Las cinco decisiones — recomendación por decisión

### 6.1 D1 — ¿Dónde se parsea la clasificación? → **BACKEND**, expone `region` en el contrato

**Recomendación: el backend clasifica; el frontend solo posiciona.** Razones:

- **La fuente ya está en la superficie de lectura del backend.** `aylluRepository.ts:16-18`
  mapea `skill → "skills"` y `ayllu-map.ts:18-27` ya importa `readSkillRaw`; el vault
  tiene `skills/kuraka.md` (verificado por `ls` este run) y ya figura como skill en el
  map. Leer sus tablas es **cero superficie nueva de fs** — mismos primitivos read-only,
  sin implicación de `WriteFirewall`.
- **El frontend NO puede derivarlo de datos que ya tiene.** El map excluye `raw`
  deliberadamente (`contracts:257`) y el `phase` de display miente justo en el caso
  crítico: `jira-ticket-sync` declara `**Phase:** 0` en su body pero es on-demand por
  tabla (digest §D). Derivar región del `phase` en el cliente reproduce el bug actual.
- **Capas**: parseo de markdown = responsabilidad de servicio (`route → service →
  repository → domain`); `ayllu-map.ts` ya concentra todos los helpers de parseo
  (`marker`/`refs`, `ayllu-map.ts:47-70`). Un segundo parser en el frontend duplicaría
  infraestructura (rules/18: ni siquiera nace la duplicación).

**Forma del contrato** (Phase 3 congela el texto exacto):

```ts
export const AylluRegion = z.enum(["cycle", "entry", "on-demand", "unclassified"]);
// AylluAgent gana:
//   region: AylluRegion            (requerido — el fallback garantiza totalidad)
//   cyclePhase: z.string().optional()  // clave de orden de la tabla ("1","2.5","4a"…)
```

**Comportamiento con un agente que no aparece en ninguna tabla**: `region:
"unclassified"` — asignado en build-time por el servicio, así que el enum cerrado
**nunca rechaza** un agente. Esta es la lección de `AgentKey`: lo que quedó obsoleto
fue un vocabulario cerrado sobre un universo ABIERTO (hoy `AgentKey` es regex abierto,
`contracts:22`); acá el universo abierto (ids de agentes) entra, y el vocabulario
cerrado (regiones, concepto de la app como `AylluDocKind`, `contracts:254`) es el que
sale — con función total gracias al fallback.

### 6.2 D2 — Los casos que no encajan

**`jira-ticket-sync` → `on-demand`. La tabla gana — confirmado.** Implementación de
la precedencia: **estructural, no correctiva** — la región se computa ÚNICAMENTE
desde las tablas y la línea de entrada de `kuraka.md`; el marcador `**Phase:**` del
body **nunca es input** de la clasificación (sigue alimentando solo el string `phase`
de display, `extractPhase` intacto). Como `jira-ticket-sync` aparece solo en la tabla
on-demand (`kuraka.md:134`, única ocurrencia — verificado por grep este run), no hay
conflicto que resolver en runtime. Para el caso hipotético de un agente en MÁS de una
tabla, precedencia declarada y testeada: **Phase-Map > Conditional > Entry >
On-demand, first-wins** (el primer match fija región y `cyclePhase`).

**`pattern-detector` → `unclassified`.** Verificado (regla 19 R-CONTROL): no está en
NINGUNA tabla — `grep -n pattern-detector .claude/skills/kuraka.md` da 1 solo hit y es
prosa (`:422`, "feeds `pattern-detector`"), fuera de las tablas `:96-137`; control
positivo: el mismo patrón contra `.claude/agents/pattern-detector.md` da 4 hits.
Ponerlo a mano en una región sería re-cablear la jerarquía — exactamente lo que el
usuario prohibió. La región "Sin clasificar" hace **visible un gap real de declaración
del framework**; el fix correcto es upstream: añadirlo a la tabla on-demand del
`kuraka.md` del VAULT (FU-S9B-1, §11) — hecho eso, la app lo reclasifica sola, con
cero código.

**Agente nuevo sin tabla → `region: "unclassified"`**, renderizado en la región
"Sin clasificar · no declarados en `kuraka.md`", que **solo se dibuja si tiene ≥1
nodo**. Nada queda sin definir: la clasificación es una función total (§6.1).

### 6.3 D3 — Orden dentro del ciclo → columnas por número de fase, apilado vertical por sub-clave

- `cyclePhase` = token de fase de la columna Phase de la tabla, normalizado con
  regex `^(\d+(?:\.\d+)?)([ab])?` → parte numérica + sufijo. `"5 (sub)"` (conditional,
  `kuraka.md:119`) normaliza a `5`.
- **Columna = valor numérico distinto** con ≥1 agente (1, 2, 2.5, 3, 4, 5, 5.5, …, 7),
  ordenadas ascendente. Columnas sin agente no se dibujan (las filas de orquestador
  3.9 y 6.8 no producen nodo: su columna Agent no referencia ningún agente del
  universo — `refs()` ya filtra, `ayllu-map.ts:56-66`).
- **Misma parte numérica = misma columna, apilado vertical** ordenado por clave
  completa y luego id: `backend-developer` (4a) arriba de `frontend-developer` (4b);
  `migration-reviewer` (5) debajo de `code-reviewer` (5). Reproduce las bifurcaciones
  del prototipo (digest §B) sin copiar coordenadas.
- **Agente en varias fases** (`test-engineer` en 2.5 y 6): **first-wins** — un solo
  nodo en su PRIMERA fila de la tabla (2.5), que es donde el prototipo lo pone
  (`test-engineer[640,190]`, digest §B). El string `phase` de display conserva la
  información multi-fase.
- `computeLayout` sigue siendo **pura y determinista** (mismo input → mismas
  posiciones; sin `Date.now()`/`Math.random()`/DOM — contrato actual de
  `graphLayout.ts:1-5`).

### 6.4 D4 — Skills y comandos → región propia para comandos; skills con toggle, ocultas por defecto

- **Comandos: región propia** "Comandos · los workflows que convocan al ayllu"
  (banda inferior, como el prototipo) — vienen del mount (`commands/`) y ya están en
  `map.commands`.
- **Skills: región propia, OCULTA por defecto**, toggle "Mostrar skills". Con ~30
  nodos de skill visibles el mapa vuelve al ruido que motivó la queja ("desordenado");
  el agente y su tooltip/panel ya exponen sus skills. Segundo toggle "Mostrar
  comandos", **ON por defecto**. Al ocultar una categoría se ocultan también sus
  edges/skillLinks.
- **Los toggles son estado React efímero (`useState`)** — Q3 prohíbe PERSISTENCIA
  (localStorage/zustand) y el botón "Reordenar", no estado transitorio de UI. El AC
  negativo con instrumentos calibrados va en B12.
- Accesibilidad (PRODUCT.md): toggles como `<button aria-pressed>` reales, operables
  por teclado, foco visible, labels bilingües español-primero. Los títulos de región
  no son decorativos: cada región es un grupo con `role="group"` + `aria-label`, y su
  título texto real (no solo trazo SVG).
- **Vista por defecto al abrir**: agentes en sus regiones + comandos; skills ocultas.
  (Decisión de gate — si el usuario prefiere todo visible, es un default de un
  booleano en Story B, delta local.)

### 6.5 D5 — Encuadre → el piso del clamp pasa a `min(MIN_SCALE, fitScale)`

`MIN_SCALE = 0.5` (`useCanvasView.ts:34`, clamp en `:39-40` — verificado este run)
impide hoy el encuadre (fitScale necesario: 0.22 `[VERIFICADO digest §C]`). Aunque las
regiones reduzcan el ancho, **el piso se corrige igual**: `clampScale` recibe el
`fitScale` calculado de los bounds del layout vs viewport y usa
`Math.max(Math.min(MIN_SCALE, fitScale), scale)` como piso efectivo — así el usuario
siempre puede alejar hasta ver el grafo completo, con cualquier vault futuro, y el
encuadre inicial usa ese fitScale. `MAX_SCALE` no cambia. Esto **cierra el follow-up
heredado SMOKE-1** (encuadre inicial del grafo, abierto desde S9).

## 7. Affected Services & Repositories (set autorizado — siembra el scope-check de Phase 5)

| Archivo | Acción | Por qué |
|---|---|---|
| `packages/contracts/src/index.ts` | MODIFY | `AylluRegion` + campos `region`/`cyclePhase` en `AylluAgent` (§6.1) |
| `backend/src/services/ayllu-map.ts` | MODIFY | clasificador: parseo de las 3 tablas + línea de entrada, precedencia, fallback (§6.1–6.2) |
| `backend/tests/ayllu-map.test.ts` | MODIFY | fixtures con tablas kuraka.md sintéticas + casos de clasificación (A8–A10) |
| `backend/tests/ayllu-parity.test.ts` | MODIFY | excluir los campos nuevos del diff de paridad (N2 — según regla de Phase 3) |
| `backend/tests/ayllu-routes.test.ts` | MODIFY | solo si asserta el shape del payload (aditivo) |
| `frontend/src/lib/graphLayout.ts` | MODIFY | layout por regiones + orden por fase (§6.3–6.4) |
| `frontend/src/lib/graphLayout.test.ts` | MODIFY | tests del layout nuevo, conteos relativos a fixture |
| `frontend/src/lib/useCanvasView.ts` | MODIFY | piso del clamp `min(MIN_SCALE, fitScale)` (§6.5) |
| `frontend/src/components/graph/GraphCanvas.tsx` | MODIFY | render de regiones tituladas + toggles accesibles |
| `frontend/src/components/graph/GraphCanvas.test.tsx` | MODIFY | regiones + toggles + a11y |
| `frontend/src/components/graph/GraphRegion.tsx` (+ test) | CREATE (opcional) | si el render de región amerita componente propio; si cabe limpio en GraphCanvas, no se crea |
| `frontend/src/routes/Ayllu.tsx` | MODIFY | wiring de toggles/fitScale (hoy copia `computeLayout` en `:171`) |

`aylluRepository.ts`, `routes/ayllu.ts` (salvo cero cambios esperados), `extractPhase`,
`GraphNode.tsx`, `GraphEdge.tsx`, `NodeDetailPanel.tsx`, backend restante y vault:
**intactos**. Cualquier archivo fuera de esta tabla ⇒ BLOCKER de scope en Phase 5.

## 8. Dependencies

- Ninguna dependencia npm nueva; **sin `npm install`** (PF-1 abierto, digest §F).
- Baseline de gates: **709 tests (586 backend + 123 frontend), 6 gates en exit 0,
  `--no-cache` obligatorio, nunca pipeados** `[VERIFICADO digest §F]`.
- rules/18 (duplicación): **una propuesta, no ejecutada** — el parser de tablas
  markdown (Story A) podría servir a futuros lectores de `kuraka.md` (p.ej. un lector
  de modos). Hoy hay UN consumidor ⇒ bajo el umbral (regla 18 §2, YAGNI): se implementa
  local a `ayllu-map.ts` como helpers exportados testeables; extraer a módulo propio
  solo cuando aparezca el segundo consumidor. Sin subtask.

## 9. Risk Assessment

| # | Riesgo | Severidad | Mitigación |
|---|---|---|---|
| R1 | Deriva del formato de `kuraka.md` en una versión futura de la suite (headers de tabla renombrados, tabla movida) → el parser deja de matchear y TODOS los agentes caen a `unclassified` | Media | El fallo es **visible por diseño** (la región "Sin clasificar" se enciende — no hay fallo silencioso, convención del proyecto); Phase 3 congela los locators exactos (headers de sección/tabla) como contrato; tests con fixture derivada de la forma real de las tablas |
| R2 | `ayllu-parity.test.ts` rompe porque los campos nuevos no existen en la referencia Python (N2) | Media | Phase 3 congela la regla: el diff de paridad compara SOLO los campos de S9; `region`/`cyclePhase` son adiciones de la app, excluidas explícitamente con comentario |
| R3 | Tests que fijen conteos absolutos (23/28/14) rompen con cada agente nuevo del vault (restricción digest §E) | Media | AC transversal A10/B11: toda aserción de conteo es relativa a la fixture del test; Phase 5 lo verifica por inspección de los diffs de tests |
| R4 | Los títulos de región quedan decorativos (solo SVG) y fallan WCAG / lector de pantalla | Baja | B7: `role="group"` + `aria-label` por región, títulos como texto real, toggles `<button aria-pressed>`; teclado y foco visibles ya cubiertos por el canvas de S9 |
| R5 | El agrupado cambia posiciones iniciales que `GraphCanvas.test.tsx` fija | Baja | Los tests de layout se reescriben contra el contrato nuevo (regiones/orden), no contra px absolutos |
| R6 | Colisión del puerto `:5174` en el smoke 6.8 (recurrente, 5 ciclos) | Baja | `BACKEND_PORT=5184 make dev` (Express y proxy Vite lo leen) |

## 10. Assumptions

- Las tablas de `kuraka.md` montado son **byte-idénticas** a las del vault (contrato
  del mount: rsync directo, requisito del subsistema de overrides) — clasificar desde
  el `.claude/skills/kuraka.md` del proyecto o desde `<vault>/skills/kuraka.md` es
  equivalente; el backend usa la lectura del VAULT que ya tiene (`readSkillRaw`),
  coherente con adr-003 (el vault es la fuente de verdad, lectura viva).
- Las decisiones D1–D5 quedan pendientes de confirmación del usuario en ESTE gate; las
  stories de §12 asumen las recomendaciones. Un cambio en D4 (defaults de toggles) es
  delta local a Story B; un rechazo de D1-backend re-abre solo §6.1 y el pipeline.
- El string `phase` de display sigue mostrándose en el panel de detalle tal cual hoy
  (puede "mentir" — `jira-ticket-sync` mostrará `0 (pre-flow, conditional)` como texto
  del body — pero ya no gobierna posición ni región).

## 11. Follow-ups (registrados, OUT de este ciclo)

| ID | Qué | Estado / urgencia |
|---|---|---|
| FU-S9B-1 | Añadir `pattern-detector` a la tabla On-demand del `skills/kuraka.md` del VAULT (gap de declaración del framework, §6.2) — hecho eso, la app lo reclasifica sola | Nuevo — tarea de vault/suite, no de esta app |
| SMOKE-1 | Encuadre inicial del grafo `/ayllu` (heredado de S9) | **Se cierra en este ciclo** (D5, §6.5) |
| FU-S9B-2 | Ola B: teñir agentes con overrides por proyecto (`projects/<slug>/overrides/`) — necesita selector de proyecto | Diferido por el usuario — ciclo aparte |
| FU-S9B-3 | Ola C (`firePulse`), colores por tier (`TIERC`), reset `HOME0` (A9) — extras del prototipo | Diferidos |
| PF-1 / PF-3 | `npm install` roto / `npm run build` bloqueado | Abiertos — condicionan gates (digest §F) |

## 12. Proposed Stories (embebidas — orden de ejecución: A → B)

### Story A — El backend clasifica cada agente por región y fase desde `kuraka.md` (4a)

**Complejidad**: M · **Dependencias**: ninguna · **Gate de salida**: gates backend +
contracts del digest §F verdes (corridos por el orquestador, T5 — el developer NO los
auto-verifica).

| AC | Criterio |
|---|---|
| A1 | `packages/contracts`: `AylluRegion = z.enum(["cycle","entry","on-demand","unclassified"])`; `AylluAgent` gana `region: AylluRegion` (requerido) y `cyclePhase: z.string().optional()`; ningún campo existente cambia; `raw` sigue ausente del map |
| A2 | `ayllu-map.ts` lee `skills/kuraka.md` vía `readSkillRaw` (primitivo existente); si el archivo falta o ninguna tabla matchea, el map se construye igual con todos los agentes `unclassified` — **nunca** rompe el endpoint (degradación visible, no 500) |
| A3 | Parser de tablas: de la tabla **Phase-Agent-Skill Map** extrae, por fila, los ids backticked de la columna Agent filtrados al universo de agentes (reuso de `refs()`) + el token de fase de la columna Phase (`^(\d+(?:\.\d+)?)([ab])?` sobre el texto, p.ej. `4a. Backend Impl` → `4a`); filas de orquestador (sin agente del universo) no producen clasificación |
| A4 | Tabla **Conditional agents** → `region: "cycle"` con token de fase (`5 (sub)` → `5`); tabla **On-demand agents** → `region: "on-demand"` sin `cyclePhase`; párrafo que comienza `Entry agents` → `region: "entry"` para sus ids backticked |
| A5 | Precedencia first-wins: Phase-Map > Conditional > Entry > On-demand; agente repetido DENTRO de la Phase-Map (test-engineer) conserva su primera fila (`cyclePhase: "2.5"`); el marcador `**Phase:**` del body NO es input de `region`/`cyclePhase` (`extractPhase` y el campo `phase` quedan byte-idénticos a hoy) |
| A6 | Con el vault real: `jira-ticket-sync` → `on-demand` (pese a su `**Phase:** 0`); `pattern-detector` → `unclassified`; `inti`/`arki`/`amauta` → `entry`; `migration-reviewer` → `cycle`/`5` — **asertado vía fixture que reproduce esas 4 formas**, no contra el vault vivo |
| A7 | Agente del universo ausente de toda tabla → `region: "unclassified"` (función total; el schema requerido nunca falla la validación de un agente desconocido) |
| A8 | `backend/tests/ayllu-map.test.ts`: fixtures con un `kuraka.md` sintético (tablas mínimas) + agentes sintéticos; casos: clasificación por cada tabla, precedencia, multi-fase first-wins, body-marker ignorado, kuraka.md ausente, tabla sin matches |
| A9 | `backend/tests/ayllu-parity.test.ts`: los campos `region`/`cyclePhase` quedan excluidos del diff de paridad con comentario que cite este REQ (regla exacta según freeze de Phase 3) |
| A10 | Ninguna aserción de conteo absoluta sobre el vault real: todo conteo relativo a la fixture del propio test |
| A11 | Ninguna edición fuera del set autorizado de §7 (filas backend/contracts) |

### Story B — El canvas agrupa por regiones tituladas, ordena el ciclo por fase y encuadra (4b)

**Complejidad**: M · **Dependencias**: Story A (consume `region`/`cyclePhase`) ·
**Gate de salida**: gates frontend del digest §F verdes (corridos por el orquestador, T5).

| AC | Criterio |
|---|---|
| B1 | `computeLayout` posiciona por regiones: banda superior "Ciclo /kuraka · fases 1–7"; debajo, "Entrada · una vez por proyecto" y "On-demand · fuera del ciclo"; banda inferior "Comandos · los workflows que convocan al ayllu"; "Sin clasificar · no declarados en `kuraka.md`" SOLO si tiene ≥1 nodo. Sigue pura y determinista (sin `Date.now()`/`Math.random()`/DOM) |
| B2 | Dentro del ciclo: columna por valor numérico distinto de `cyclePhase` presente, orden ascendente; misma parte numérica apila verticalmente ordenado por clave completa y luego id (4a sobre 4b; migration-reviewer bajo code-reviewer); columnas sin agentes no se dibujan |
| B3 | **Cero jerarquía cableada**: `graphLayout.ts` no contiene ningún id de agente ni mapa de coordenadas curado. Instrumento: `grep -n "po-analyst\|story-refiner\|final-auditor" frontend/src/lib/graphLayout.ts` → 0 matches; control positivo: mismo patrón contra `.claude/skills/kuraka.md` matchea (`:100` y otras) |
| B4 | Toggle "Mostrar skills" (default OFF) y "Mostrar comandos" (default ON), estado `useState` local; al ocultar una categoría se ocultan sus nodos y sus edges/`skillLinks`; sin persistencia de ningún tipo |
| B5 | Piso del clamp: `clampScale` usa `min(MIN_SCALE, fitScale)` como piso (reemplaza el piso fijo de `useCanvasView.ts:39-40`); el render inicial encuadra el grafo completo en el viewport; `MAX_SCALE` intacto |
| B6 | Colores/estilos SOLO con `var(--…)` de `theme/tokens.css`. Instrumento: `grep -nE "#[0-9a-fA-F]{3,8}" ` sobre los archivos frontend tocados → 0 matches nuevos; control positivo: mismo patrón contra `frontend/src/theme/tokens.css` matchea |
| B7 | Accesibilidad de regiones y toggles: cada región `role="group"` + `aria-label` bilingüe (español primero); títulos como texto real legible por AT; toggles `<button aria-pressed>` operables por teclado con foco visible; cualquier transición respeta `prefers-reduced-motion` |
| B8 | El drag en sesión (Q3/AC10 de S9) sigue funcionando: `computeLayout` sigue devolviendo solo posiciones iniciales que `Ayllu.tsx` copia a estado local (`Ayllu.tsx:168-171` se adapta, el contrato se conserva) |
| B9 | `graphLayout.test.ts`: regiones correctas por `region` de fixture; orden de columnas por `cyclePhase`; apilado 4a/4b; región unclassified solo-si-no-vacía; determinismo (dos llamadas idénticas → mismo output) |
| B10 | `GraphCanvas.test.tsx`: títulos de región presentes y accesibles; toggles cambian visibilidad de nodos Y edges; defaults correctos al montar |
| B11 | Ningún test fija 23/28/14 ni ningún conteo absoluto del vault real: conteos relativos a la fixture |
| B12 | **AC negativo Q3 (instrumentos calibrados, N1)**: `grep -rn "localStorage" frontend/src` → 0 matches (control positivo: `grep -c localStorage docs/process/REQ-20260825-S9B-jerarquia-canvas.md` ≥ 1 — este documento contiene el literal); `grep -rn 'from "zustand"' frontend/src` → 0 matches (control positivo: `grep -c zustand frontend/package.json` = 1, verificado — la palabra suelta NO sirve de instrumento: es dato de fixture en `ConfigCard.test.tsx:26,64,241`); ningún botón "Reordenar" |
| B13 | Ninguna edición fuera del set autorizado de §7 (filas frontend) |

### Verificación 6.8 (no es story — la corre el orquestador en navegador)

Con el vault real (`BACKEND_PORT=5184 make dev` si `:5174` colisiona): `/ayllu` abre
con el grafo COMPLETO en pantalla; se ven las 4 regiones tituladas (+ "Sin clasificar"
con `pattern-detector` mientras FU-S9B-1 no se aplique); dentro del ciclo el orden
izquierda→derecha sigue las fases con backend/frontend apilados en la columna 4;
`jira-ticket-sync` está en On-demand, `inti`/`arki`/`amauta` en Entrada; el toggle de
skills las muestra/oculta con sus edges; zoom-out llega hasta ver todo el grafo.

---

**Gate de Fase 1+2**: ¿Este REQ captura fielmente el requerimiento? Decisiones
pendientes de tu confirmación: **D1** (clasificación en backend + campos
`region`/`cyclePhase` → añade 4a al pipeline, §6.1), **D2** (tabla manda /
`pattern-detector` y desconocidos → "Sin clasificar" visible + FU-S9B-1, §6.2),
**D3** (columnas por fase, apilado por sub-clave, first-wins, §6.3), **D4** (comandos
región propia ON, skills toggle OFF por defecto, §6.4), **D5** (piso del clamp
`min(MIN_SCALE, fitScale)` — cierra SMOKE-1, §6.5).
