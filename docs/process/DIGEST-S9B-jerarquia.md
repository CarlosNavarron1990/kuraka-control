# Context digest — S9-B: jerarquía del canvas derivada del mount

> Pre-extraído por el ORQUESTADOR el 2026-08-25. Todo reproducido por comando.
> **Reemplaza a `DIGEST-S9B-canvas.md`**: el alcance cambió tras revisar el
> prototipo y la decisión del usuario.

## A. La decisión del usuario (2026-08-25)

> *"revisa como hiciste la jerarquía de los nodos … de agentes debes cablearla
> igual, ahora los agentes principales del kuraka debe verse así como el original
> que es la base que tiene kuraka y se desplegará a los otros agentes"*
>
> Y sobre CÓMO obtener esa jerarquía: **"debe obtenerlo de los elementos que se
> montan de kuraka mount"**.

**No se copian coordenadas.** La jerarquía se DERIVA de lo que el mount instala.

## B. Qué hace el prototipo `[VERIFICADO — artifact bd634131]`

Posiciona los 23 agentes con un mapa **curado a mano** (`const HINT = {...}`,
23 entradas) dentro de **4 regiones con título**:

```js
[["Ciclo /kuraka · fases 1–7",                     30,   60, 2400, 780],
 ["Entrada · una vez por proyecto",                30,  860,  600, 250],
 ["On-demand · fuera del ciclo",                  710,  860, 1250, 250],
 ["Comandos · los workflows que convocan al ayllu", 30, 1170, 2340, 300]]
```

Dentro del ciclo las posiciones dibujan el flujo real, de izquierda a derecha
con bifurcaciones arriba/abajo:
`po-analyst[70,390] → story-refiner[350,390] → test-engineer[640,190] /
architect-reviewer[640,560] → backend[930,430] / frontend[930,635] →
code-reviewer[1220,500] → security-reviewer[1520,560] → final-auditor[1860,190]`

Otros elementos del prototipo, para referencia: toggles vía
`body.classList.toggle("skills-off"/"cmds-off")`, `fit()`, botón reset a `HOME0`,
colores por **tier de modelo** (`TIERC`: fable→`--leg`, opus→`--epi`,
sonnet→`--rar`, haiku→`--com`), y `firePulse` (pulso viajero por arista = Ola C).

## C. Qué hace HOY nuestra implementación `[VERIFICADO]`

`frontend/src/lib/graphLayout.ts:74-95` agrupa por el string crudo del marcador
`**Phase:**` de cada agente → **18 carriles distintos**.

Cálculo del ancho (`LANE_WIDTH=260` + `LANE_GAP_X=60` en `:26-27`):
```
18 fases + 1 carril skills + 1 comandos = 20 carriles x 320px = 6400px
viewport 1400px -> fitScale 0.22 ... pero MIN_SCALE=0.5 (useCanvasView.ts:34)
```
**Sin agrupación semántica y 4.5x más ancho que el prototipo.** Esa es la causa
del "desorden" que reportó el usuario, no el encuadre.

## D. LAS 4 REGIONES SON 100% DERIVABLES DEL MOUNT `[VERIFICADO]`

Fuente: `.claude/skills/kuraka.md` — instalado por `kuraka mount`.

| Región | Fuente exacta | Contenido |
|---|---|---|
| Ciclo · fases 1–7 | tabla **Phase-Agent-Skill Map**, `kuraka.md:96-114` | da agente **y número de fase** (= el orden horizontal) |
| Condicional del ciclo | tabla **Conditional agents**, `:115-120` | `migration-reviewer` |
| On-demand | tabla **On-demand agents**, `:121-135` | los **7**, listados explícitamente |
| Entrada | línea `:136` — "Entry agents (`inti` → `arki` … `amauta`)" | `inti`, `arki`, `amauta` |

La fase da el orden: `1 → 2 → 2.5 → 3 → 4a/4b → 5 → 5.5 → 6 → 6.5 → 6.7 → 7`,
que reproduce el flujo del prototipo **sin copiar coordenadas**.

### La tabla manda; el marcador del cuerpo miente

`jira-ticket-sync` declara en su body `**Phase:** 0 (pre-flow, conditional)`, así
que clasificar por el marcador lo pondría en el ciclo — pero la tabla de
on-demand lo lista explícitamente. **La fuente autoritativa es `kuraka.md`.**

Otro caso a resolver en el análisis: `pattern-detector` declara
`**Auto-triggered by final-auditor every 5 retros**` y no está en la tabla de
fases ni en la de on-demand.

Comando de verificación del marcador por agente (los 23), ya corrido: 6 tienen
`phase` vacío, y son on-demand — pero son 6 de 7, justamente por `jira-ticket-sync`.

## E. Restricciones vigentes

- **Q3 de S9 sigue en pie**: NO `localStorage`, NO zustand, NO botón "Reordenar"
  (el prototipo tiene reset a `HOME0`, pero A9 quedó diferido por decisión del
  usuario). El AC negativo con grep sigue activo.
- `PRODUCT.md`: bilingüe (español primero), WCAG 2.2 AA, teclado completo, foco
  visible, `prefers-reduced-motion`.
- Nunca codificar un color: siempre `var(--…)`.
- Ningún test puede fijar 23/28/14: conteos relativos a la fixture.
- **Ola B queda FUERA** (decisión del usuario): teñir cada agente con los
  overrides del proyecto es un ciclo aparte; necesita selector de proyecto y
  leer `projects/<slug>/overrides/`.

## F. Estado base

Rama `feat/integration-s1-s9`, commit `c3c7edc`. **709 tests** (586 backend +
123 frontend), los 6 gates en exit 0.
Gates con `--no-cache` (PF-1); no correr `npm install`; nunca pipear un gate.
