# Function LOC caps — split by kind (logic vs JSX render)

**Decidido en la re-apertura de Fase 3 del ciclo S6 (2026-08-31), por
`architect-reviewer`.** Sustituye la lectura plana de `max_function_loc: 50`
para cuerpos de render JSX. Fuente de verdad de los valores:
`kuraka.config.yaml` → `conventions.max_function_loc` /
`conventions.max_render_function_loc`.

## El problema que esto resuelve

`max_function_loc: 50` no describía lo que la rama acepta. Medido sobre los
cuerpos (orquestador, ciclo S6):

| Función | LOC | Origen |
|---|---|---|
| `ConfirmApplyModal()` | 237 | preexistente |
| `LayerCard()` | 75 | preexistente |
| `LayerTabContent()` | 69 | preexistente |
| `TreeNodeRow()` | 62 | preexistente |
| `CycleRow()` | 95 | nuevo (S6) |
| `TelemetryTabContent()` | 75 | nuevo (S6) |

4 de 5 componentes preexistentes ya superaban el cap. El resultado era una
exención por ciclo de facto — cada review "perdonaba" JSX caso a caso — que es
peor que un cap honesto: el cap deja de ser gate y nadie sabe qué se acepta.

El dictamen con el cuerpo abierto (`CycleRow`, 95 LOC): la mayoría son
literales `style={{…}}` inline; la lógica es un `useState`, un ternario y un
render condicional. Extraer estilos movería líneas sin reducir complejidad —
el cap plano medía volumen de markup, no complejidad.

## Regla (decisión A: cap partido)

| Tipo de función | Cap | Qué es |
|---|---|---|
| **Lógica** | **50 LOC** | Funciones de `services/`, `repositories/`, `domain/`, `lib/`, hooks, handlers, helpers — cualquier función cuyo cuerpo no retorna JSX |
| **Render JSX** | **120 LOC** | El cuerpo de una función componente React (incluido el JSX retornado) o de una función que retorna JSX |

- Una función componente cuya parte NO-JSX (estado, efectos, cálculo) supere
  ~50 LOC por sí sola debe extraer esa lógica a un hook/helper (que vuelve a
  regirse por el cap de 50). El cap de 120 ampara markup, no lógica escondida
  en un componente.
- `telemetryStats.ts` (lógica pura, cumple 50 con holgura) es el patrón a
  seguir: la agregación fuera del componente, el componente solo renderiza.
- El `architect-reviewer` (E6, freeze) y el `code-reviewer` (Fase 5) miden
  contra el cap del TIPO de función, no contra un único número.

## Registro de deuda (no amnistía)

El cap partido no legaliza todo lo preexistente:

- **`ConfirmApplyModal()` — 237 LOC — supera también el cap de render (120).**
  Deuda registrada. Propuesta (rules/18: proponer, NO ejecutar en el ciclo que
  la descubre): extraer los bloques de paso/estado del modal (p. ej. cuerpo de
  confirmación, bloque de conflicto, footer de acciones) a subcomponentes en el
  mismo fichero; complejidad estimada S–M. Va a subtask propia con test de
  paridad de render — no a un fix-run.
- `LayerCard` (75), `LayerTabContent` (69), `TreeNodeRow` (62), `CycleRow`
  (95), `TelemetryTabContent` (75): **conformes** bajo el cap de render.

## Historial

- 2026-08-31 (S6, re-apertura Fase 3): creado; `kuraka.config.yaml` gana
  `max_render_function_loc: 120`.
