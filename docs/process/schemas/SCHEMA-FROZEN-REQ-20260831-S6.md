# SCHEMA-FROZEN — REQ-20260831-S6 (tabs RETRO + Telemetría)

**FROZEN AT 2026-08-31T00:00:00Z — NO CHANGES DURING IMPLEMENTATION**

Congelado por `architect-reviewer` (Fase 3) sobre el REQ §6 y **corridas empíricas
de este run** (E1/E2): parse real de los **187 `meta.yaml`** y los **90
`*-telemetry.json`** del vault con las librerías del repo (`yaml` de
`node_modules`, `JSON.parse`), más bordes sintéticos del parser. Todo instrumento
citado abajo corrió con control positivo (LL-002). Dos hallazgos empíricos
**enmiendan** el §6.2 del REQ; las enmiendas son vinculantes para la Fase 4 y
están marcadas `[ENMIENDA-n]`.

Fuente de cifras: probe de este run (`probe.mjs`/`probe2.mjs`, scratchpad).
Resumen: 187/187 meta parsean OK hoy; `archived_at` es `YYYY-MM-DD` string en
187/187; **9/992 runs traen `phase` numérico** (7 en guai-home-marketplace, 2 en
kuraka-control); **4/90 telemetrías no traen `runs`**; 0 duplicados de
frontmatter `name`; 0 ciclos con >1 `RETRO-*.md` o >1 `*-telemetry.json`;
inventario de claves extra: ~180 claves distintas a nivel run, ~48 a nivel
top-level de telemetry (N3 confirmado a escala, no por instancia).

---

## 1. Contrato zod — `packages/contracts/src/cycles.ts` (NUEVO, ver §5)

El contrato describe el **wire format post-curación** (lo que el backend emite y
el frontend parsea). La tolerancia al vault crudo vive en la curación (§2), NO en
zod: el contrato es estricto sobre la salida curada y el backend GARANTIZA
producirla (invariante I-7).

```ts
// packages/contracts/src/cycles.ts  (~55 LOC, re-exportado desde index.ts)
import { z } from "zod";

/** Un run de telemetría — post-curación. `phase` viaja SIEMPRE como string:
 *  la curación coerciona el numérico del JSON crudo (9 instancias vivas,
 *  p.ej. guai-home-marketplace/REQ-20260707 run[0] phase: 1). */
export const CycleRun = z.object({
  phase: z.string(),                      // 992/992 presente; 9 numéricos → String() en curación
  agent: z.string(),                      // 992/992 string
  total_tokens: z.number().optional(),    // 990/992
  tool_uses: z.number().optional(),       // 989/992
  duration_ms: z.number().optional(),     // 977/992
  budget_ok: z.boolean().optional(),      // 936/992
  produced: z.string().optional(),        // 905/992
  mode: z.string().optional(),            // 878/992
  status: z.string().optional(),          // 626/992
});
export type CycleRun = z.infer<typeof CycleRun>;

export const CycleTelemetry = z.object({
  req_name: z.string().optional(),
  mode: z.string().optional(),
  runs: z.array(CycleRun),                // SIEMPRE array: [] cuando el JSON no lo trae (4 vivas)
});
export type CycleTelemetry = z.infer<typeof CycleTelemetry>;

export const Cycle = z.object({
  req: z.string(),                        // dirname de readdir — NUNCA del yaml
  archived_at: z.string().nullable(),     // YYYY-MM-DD verbatim (187/187 hoy), NO Date
  verdict: z.string(),                    // prosa libre; "" = sin veredicto (N1). NO enum (LL-008)
  has_telemetry: z.boolean(),             // DERIVADO: === (telemetry !== null). Nunca del meta.yaml
  branch: z.string().nullable(),          // 158/187
  suite_version: z.coerce.string().nullable(), // 102/187; coerce: semver puede venir numérico del yaml
  retro: z.string().nullable(),           // cuerpo completo; null si ausente/ilegible
  telemetry: CycleTelemetry.nullable(),   // null ⇔ sin archivo o JSON irrecuperable
});
export type Cycle = z.infer<typeof Cycle>;

export const ProjectCyclesResponse = z.object({
  name: z.string(),
  cycles: z.array(Cycle),
  empty: z.boolean(),                     // true ⇔ cycles.length === 0
});
export type ProjectCyclesResponse = z.infer<typeof ProjectCyclesResponse>;
```

**[ENMIENDA-1] `phase` numérico se coerciona, no se descarta.** El REQ §6.2/A4
descartaba runs sin `phase`/`agent` string. Empírico: 9 runs reales (7 del
proyecto de la outcome sentence) traen `phase: 1 | 2 | 3 | 5 | 5.5 | 6 | 6.8`
numérico — descartarlos vacía fases enteras de las budget bars del smoke 6.8.
Regla congelada: `phase` número finito → `String(phase)` (`5.5` → `"5.5"`);
`agent` sigue string-only (0 instancias no-string). Se descarta un run SOLO si
tras la coerción `phase` o `agent` no son string no-vacío, o el run no es objeto.

**[ENMIENDA-2] `runs` ausente/no-array → `[]`, telemetry NO se nulifica.** 4
telemetrías vivas (forma alternativa con `invocations`) no traen `runs`. La
curación default `runs: []` y el ciclo conserva `telemetry` no-null (el archivo
existe). NO se mapea `invocations`→`runs` (especulativo; fuera de alcance). El
tab Telemetría muestra para ese ciclo el estado "Sin runs registrados / No runs
recorded" en el área de barras (delta de C4/C5, §4).

**[ENMIENDA-3] `has_telemetry` es derivado, nunca leído.** El flag del meta.yaml
puede desacordar con el filesystem (dos fuentes de verdad). Congelado
estructuralmente (LL-004): `has_telemetry := telemetry !== null`, calculado en
`domain/cycles.ts`. El valor del meta.yaml se ignora. El desacuerdo se vuelve
irrepresentable.

Enums: **cero enums nuevos**. `verdict`, `status`, `mode`, `agent`, `phase` son
vocabulario externally-owned → `z.string()` (LL-008; precedente `ProjectConfig`,
`TriageFinding`). Claves desconocidas (~180 vivas a nivel run): descartadas por
el strip por defecto de zod v3 — verificado: `grep -rn "strict()"` sobre
`packages/contracts/src`, `backend/src`, `frontend/src` → **0 matches**, control
positivo del patrón → hit (scratchpad/ctrl.ts). Ningún `.strict()`/`passthrough`
se introduce en este ciclo.

## 2. Curación — `backend/src/domain/cycles.ts` (pura: sin fs/spawn/env)

Patrón `curateProjectConfig` (`projectReader.ts:81-98`): campo a campo, jamás
`.parse()` del yaml/JSON crudo. Los tres caminos de caída, cubiertos con el
comportamiento OBSERVADO del parser (bordes sintéticos corridos este run):

| Entrada cruda | Comportamiento del parser (observado) | Regla congelada |
|---|---|---|
| meta.yaml vacío | `yaml.parse("")` → `null` | guard `isRecord` → curar como `{}` (defaults) |
| meta.yaml prosa plana | `yaml.parse("texto")` → **string** | `isRecord` falla → `{}` |
| meta.yaml YAML inválido (flow truncado, tabs) | **throw** `YAMLParseError` | catch por-ciclo en `cyclesReader` → campos default, ciclo sobrevive |
| telemetry.json inválido | `JSON.parse` throw | catch por-ciclo → `telemetry: null` |
| telemetry parsea a no-objeto (`"x"`, `3`, `null`, array) | retorna el valor | `isRecord` falla → `telemetry: null` |
| `runs` ausente / no-array (string incluido — iterar un string itera chars: prohibido `for..of` sin `Array.isArray` previo) | — | `Array.isArray(runs) ? … : []` [ENMIENDA-2] |

`isRecord(v)` ≡ `typeof v === "object" && v !== null && !Array.isArray(v)` —
guard OBLIGATORIO antes de todo acceso a campo. Defaults por campo del meta:
`verdict: ""` (no-string → `""`), `archived_at: null` (no-string → null),
`branch: null`, `suite_version: null` (número → `String()`, coerce).
`yaml.parse` se invoca con el **schema por defecto** (sin `customTags`): así
`2026-07-30` queda string (verificado 187/187) — NUNCA habilitar timestamps.

**Orden**: `archived_at` desc por comparación de string (`YYYY-MM-DD` es
ordenable lexicográficamente — por eso el formato se congela verbatim);
desempate `req` desc; `archived_at: null` al final. Con precisión de día, el
desempate es load-bearing (ciclos del mismo día abundan): test obligatorio.

**Degradación por ciclo, jamás por respuesta** (I-6): todo catch vive DENTRO del
loop por-ciclo de `cyclesReader`, con `process.stderr.write` (patrón
`projectRegistry.ts:75-86`). `cycles/` ausente **o no-directorio** (ENOTDIR) →
`{ cycles: [], empty: true }`, no 500. Solo `projects/` ilegible →
`VaultUnreadableError` → 500.

## 3. Resolución `:name` → dir — `findProjectDirByName` (D5, invariante)

**Invariante I-1 (estructural, no memorable):** el path del proyecto se compone
EXCLUSIVAMENTE de `vaultRoot` + strings devueltos por `readdir`. El `:name` del
request se **compara** (`===` estricto contra el frontmatter `name` de cada
`registry.md`), **nunca se concatena**. Firma congelada:

```ts
// backend/src/repositories/projectRegistry.ts (MODIFY, +~30 LOC)
export async function findProjectDirByName(
  name: string,
  options: ProjectRegistryOptions,
): Promise<string | null>;
```

- Reusa el walk de `listProjects`: dirents con `isDirectory()` (symlinks quedan
  fuera solos — un dirent symlink no reporta ni `isFile()` ni `isDirectory()`,
  `projectRegistry.ts:55-58`).
- Duplicado de `name` en dos frontmatter → primero en orden readdir + stderr
  (R7; 0 instancias vivas hoy — mecanismo, verificado este run `dupNames: []`).
- Dentro del dir: `cyclesReader` enumera dirents de `cycles/` (skip symlink) y
  lee SOLO nombres de readdir (`meta.yaml`, primer `RETRO-*.md`, primer
  `*-telemetry.json` en orden readdir — hoy 0 ciclos con más de uno de cada).
- **Defensa en profundidad conservada**: el guard de `:name` en
  blanco/`/`/`\` del bloque `projects.ts:56-61` se replica idéntico en la ruta
  nueva. No es el mecanismo de seguridad (I-1 lo es); es el cinturón.
- El 7-step de `aylluRepository.readDoc` NO se copia ni se extrae (su
  precondición — interpolación — no existe aquí; rules/18 → FU-S6-2 condicional).

## 4. Superficie por archivo (F4 — nada se decide en vuelo)

| Archivo | Acción | Contenido congelado |
|---|---|---|
| `packages/contracts/src/cycles.ts` | **CREATE** | §1 completo (4 schemas + 4 tipos). **El split NO es contingente: es obligatorio.** 349/400 + ~55 no cabe con aire; decidirlo en Fase 4 repetiría el patrón 3× visto |
| `packages/contracts/src/index.ts` | MODIFY | UNA línea: `export * from "./cycles.js";` (→ 350 LOC). El `exports` del package expone solo `"."` [VERIFICADO package.json] ⇒ consumidores importan SIEMPRE de `@kuraka-control/contracts`, jamás subpath |
| `backend/src/repositories/projectRegistry.ts` | MODIFY | `findProjectDirByName` (§3). `listProjects` intacto. 89 → ~119 LOC |
| `backend/src/repositories/cyclesReader.ts` (+test) | CREATE | walk + lecturas + catch por-ciclo (§2). ≤400 LOC, funciones ≤50 |
| `backend/src/domain/cycles.ts` (+test) | CREATE | `isRecord`, `curateMeta`, `curateRun` (coerción ENMIENDA-1), `curateTelemetry` (ENMIENDA-2), `sortCycles`, `buildCycles`. Pura |
| `backend/src/services/projectCycles.ts` (+test) | CREATE | `getProjectCycles(name, opts)` → `"NOT_FOUND" \| ProjectCyclesResponse` |
| `backend/src/routes/projects.ts` | MODIFY | handler `GET /projects/:name/cycles`: guard `:name` + 404/500/200 con el envelope y constantes existentes. 241 → ~286 LOC |
| `frontend/src/api/projectCycles.ts` | CREATE | fetch + `ProjectCyclesResponse.parse` (espejo `projectDetail.ts:23-42`) |
| `frontend/src/components/RetroTabContent.tsx` (+test) | CREATE | B3–B5; query `["project-cycles", name]` lazy |
| `frontend/src/lib/telemetryStats.ts` (+test) | CREATE | C1 puro + `useMemo` en el consumidor |
| `frontend/src/components/TelemetryTabContent.tsx` (+test) | CREATE | C2–C5 + estado "Sin runs registrados" (ENMIENDA-2) |
| `frontend/src/routes/ProjectDetailShell.tsx` | MODIFY | B2. 234 → ~250 LOC (<300) |

Caps verificados en freeze (E6): los tres MODIFY quedan bajo cap CON margen
gracias al split obligatorio. Cualquier archivo fuera de esta tabla ⇒ BLOCKER de
scope en Phase 5 (tabla idéntica al set autorizado del REQ §5 + `cycles.ts`).

## 5. UI ante cada ausencia (F5 — congelado)

| Dato ausente | Render |
|---|---|
| `archived_at`/`branch`/`suite_version` null | `—` |
| `verdict: ""` | badge neutro "Sin veredicto" |
| `verdict` con prosa | `verdict.split("\n")[0]` + truncado CSS (`text-overflow`) + `title` con el valor completo. (Nota empírica: tras el parse YAML los 187 son single-line — el split es cinturón, el truncado CSS es el mecanismo) |
| `telemetry: null` | ciclo fuera del selector de Telemetría; en RETRO sin punto indicador |
| `telemetry.runs: []` (ENMIENDA-2) | ciclo EN el selector; área de barras: "Sin runs registrados" / *"No runs recorded"* |
| run sin `total_tokens` | cuenta como run; excluido de barras; rótulo "N runs sin tokens" |
| `budget_ok` ausente en todos los runs de una fase | barra `var(--border)` (neutro); alguna `false` → `var(--accent)`; todas `true` → `var(--jade)` |
| % budget_ok | SOLO sobre runs que traen el campo, denominador visible ("87% de 936 runs") |
| Proyecto sin ciclos | `200 {cycles: [], empty: true}`; ambos tabs: **"Este proyecto no tiene ciclos archivados"** + *"This project has no archived cycles"* + pista "Los ciclos se archivan al cerrar Phase 7 (`kuraka-backup.py`)". Nunca 404 para un registrado |
| Ningún ciclo con telemetría (pero hay ciclos) | mensaje bilingüe propio de C4, distinto del vacío D4 |

## 6. Tabla de invariantes / ataque (columna "dónde")

| # | Invariante | Dónde se hace cumplir |
|---|---|---|
| I-1 | `:name` jamás se concatena en un path — solo strings de readdir componen paths | `projectRegistry.findProjectDirByName` + `cyclesReader` (§3); test A2 (frontmatter ≠ dirname resuelve al dir correcto) |
| I-2 | Symlinks jamás seguidos | filtro `isDirectory()` sobre dirents en ambos walks; test A6 (symlink en `cycles/` ignorado) |
| I-3 | Guard `:name` blanco/`/`/`\` → 404 antes de todo | handler nuevo en `routes/projects.ts` (bloque idéntico a `:56-61`) |
| I-4 | Cero escrituras de fs / spawn en el ciclo | AC-T1 (grep calibrado con control vs `writeFirewall.ts`) |
| I-5 | Ningún `.parse()` zod ni acceso a campo sobre yaml/JSON crudo sin `isRecord` | `domain/cycles.ts`; tests A6 (fixtures: meta vacío, meta prosa, meta inválido, JSON roto, runs string) |
| I-6 | Un ciclo corrupto degrada SOLO ese ciclo | catch por-ciclo en `cyclesReader`; test A6 (corrupto entre dos sanos → 200 con 3 ciclos) |
| I-7 | Toda salida del backend satisface el contrato — el `.parse()` del frontend no puede tumbar la respuesta | **test nuevo obligatorio (AC-A7)**: por CADA fixture de A6 (corruptas incluidas), `ProjectCyclesResponse.parse(resultado)` en el test de servicio pasa |
| I-8 | `phase` numérico sobrevive como string | `curateRun` [ENMIENDA-1]; test con fixture `phase: 5.5` → barra en fase `"5.5"` |
| I-9 | `has_telemetry` no puede desacordar con `telemetry` | derivación única [ENMIENDA-3]; test: meta dice `true` sin archivo → `false` en la respuesta |
| I-10 | Orden estable: `archived_at` desc string, desempate `req` desc, null al final | `sortCycles`; test con dos ciclos del mismo día |
| I-11 | Ningún conteo del vault real en **aserciones** (comentarios permitidos) | AC-T4 [ENMIENDA-4, §8bis]: pipeline en dos etapas — literales `\b(51|62|187|700|992)\b` filtrados a líneas de aserción (`expect(`/`toBe(`/`toEqual(`/`toHaveLength(`). Par CAL: `toBe(700)` plantado → HIT; árbol S6 entregado → 0 matches (§8bis, salidas pegadas) |
| I-12 | Colores solo por token CSS | AC-T2 (grep hex calibrado vs `tokens.css`) |

## 7. Deltas vinculantes sobre las stories (la Fase 4 implementa REQ §8 + esto)

- **A1**: los schemas viven en `packages/contracts/src/cycles.ts`, re-export en
  `index.ts` (§4). `suite_version` usa `z.coerce.string().nullable()`.
- **A3**: `cycles/` no-directorio → respuesta vacía (no throw). Lecturas con el
  guard `isRecord` de §2.
- **A4**: sustituir "runs sin phase/agent descartados" por la regla de
  coerción de [ENMIENDA-1]; añadir default `runs: []` de [ENMIENDA-2] y la
  derivación de [ENMIENDA-3].
- **A6**: fixtures adicionales: meta.yaml **vacío** y meta.yaml **prosa plana**
  (retornos `null`/string del parser — distintos del throw); telemetry sin
  `runs`; run con `phase` numérico; dos ciclos con el mismo `archived_at`;
  meta con `has_telemetry: true` sin archivo de telemetría.
- **AC-A7 (nuevo)**: el test de servicio valida cada resultado con
  `ProjectCyclesResponse.parse` (cierra el único camino de caída de respuesta
  entera que quedaba: el rechazo en el seam del frontend).
- **C4/C5**: estado "Sin runs registrados" para telemetry con `runs: []`.
- **C1**: el consumidor de `telemetryStats` memoiza (`useMemo` sobre los datos
  de la query) — la agregación queda en el frontend (decisión ratificada, ver
  informe de fase).

## 8. Calibración registrada (LL-002 — pares CAL de este freeze)

| Instrumento | Disparo contra violación | Estado limpio |
|---|---|---|
| grep `strict()` (N3) | hit en `scratchpad/ctrl.ts` (plantado) | 0 matches en los 3 árboles fuente |
| probe meta.yaml (parser real) | bordes sintéticos: `""`→null, prosa→string, flow truncado→THROW, tabs→THROW (los 4 dispararon) | 187/187 reales parsean a objeto |
| probe telemetry (JSON real) | detectó 4 sin `runs` + 9 `phase` numéricos (violaciones REALES del contrato propuesto — el instrumento dispara) | 86/90 con `runs` array; 983/992 runs conformes |
| AC-T1/T2 (Fase 5) | controles positivos ya especificados en el REQ (writeFirewall / tokens.css) | los árboles nuevos → 0 matches |
| AC-T4 enmendado [ENMIENDA-4] | `toBe(700)` plantado en copia de `telemetryStats.test.ts` → HIT `:176` (§8bis) | árbol S6 entregado → **0 matches en líneas de aserción** (los 3 hits del patrón original eran comentarios, permitidos) |

Los gates de test nuevos (A6/A7, B6, C6) son vitest rojo/verde por construcción;
el par CAL de A7 es el fixture corrupto (dispara si la curación emite algo fuera
de contrato) junto al fixture sano.

## 8bis. [ENMIENDA-4] AC-T4 / I-11 re-calibrado (re-apertura de Fase 3, 2026-08-31)

El AC-T4 original (grep plano `\b(62|187|689|992)\b`, estado limpio declarado
"0 matches") estaba mal calibrado en las DOS direcciones:

- **Falso negativo.** El literal `689` provenía de un self-report de Fase 4a que
  resultó falso. Reproducido en esta re-apertura (conteo Python sobre el vault,
  independiente de las dos reproducciones previas del orquestador): la cifra
  real de `guai-home-marketplace` es **700 runs en 51 telemetrías** (no 689/50).
  Un `toBe(700)` horneado pasaba el AC sin ser detectado — exactamente lo que el
  AC existe para atrapar.
- **Falso positivo.** El patrón original acierta HOY sobre el árbol entregado y
  conforme, en tres **comentarios** (que el digest permite explícitamente):

  ```
  backend/src/repositories/cyclesReader.ts:70:    // string (verified 187/187 in the freeze's probe) — NEVER enable timestamps.
  frontend/src/lib/telemetryStats.ts:26:  /** Sum of `total_tokens` over runs that carry the field (990/992 live). */
  frontend/src/lib/telemetryStats.test.ts:5: * No test fixes a vault-real count (62/187/700/992) — every fixture below
  ```

  Demostración del doble fallo en un solo run: sobre la copia con el `toBe(700)`
  plantado, el patrón original devuelve SOLO el comentario de la línea 5 — la
  violación real de la línea 176 no aparece en su salida.

**AC-T4 congelado (sustituye al original):**

```bash
FILES="packages/contracts/src/cycles.ts backend/src/repositories/cyclesReader.ts \
backend/src/repositories/cyclesReader.test.ts backend/src/domain/cycles.ts \
backend/src/domain/cycles.test.ts backend/src/services/projectCycles.ts \
backend/src/services/projectCycles.test.ts backend/src/routes/projects.ts \
frontend/src/api/projectCycles.ts frontend/src/components/RetroTabContent.tsx \
frontend/src/components/RetroTabContent.test.tsx frontend/src/lib/telemetryStats.ts \
frontend/src/lib/telemetryStats.test.ts frontend/src/components/TelemetryTabContent.tsx \
frontend/src/components/TelemetryTabContent.test.tsx frontend/src/routes/ProjectDetailShell.tsx"
echo $FILES | tr ' ' '\n' \
  | xargs grep -nE '\b(51|62|187|700|992)\b' \
  | grep -E 'expect\(|\btoBe\(|\btoEqual\(|\btoHaveLength\('
# estado limpio: exit 1 (0 matches). Cualquier match ⇒ BLOCKER I-11.
```

Decisiones de diseño del pipeline:

- El filtro de literales va en la **primera** etapa (el patrón se aplica al
  contenido ANTES de que `-n` prefije el número de línea): un `file:187:...` no
  puede falsear el match por su número de línea.
- Set de literales = las cifras **circuladas por los artefactos del ciclo**
  (REQ/digest/freeze), corregidas: `689→700`, y se añade `51` (verificada en la
  misma reproducción). NO se persiguen los conteos vivos del vault — hoy ya van
  por 189 metas / 102 telemetrías / 1036 runs, y esa deriva diaria es
  precisamente la razón de ser de I-11 (una aserción sobre el vault vivo se
  pudre en días).
- El control positivo deja de ser "vs este REQ": el REQ contiene los literales
  en prosa, no en líneas de aserción, así que el pipeline enmendado (correcto)
  NO acierta sobre él. El par CAL es el plantado de abajo.
- Limitación residual asumida: una aserción partida en varias líneas
  (`toBe(\n  700\n)`) separaría el literal del token de aserción. Prettier
  mantiene `toBe(N)` en una línea en este repo; si un futuro reviewer ve exit 1
  con sospecha, el fallback es leer los hits de la primera etapa a ojo.

**Par CAL ejecutado en esta re-apertura (rules/19 R-CONTROL #4, salidas verbatim):**

```
== CAL-LIMPIO: AC enmendado sobre el arbol S6 entregado ==
exit=1  (1 = 0 matches)

== CAL-VIOLACION: mismo pipeline sobre copia con toBe(700) plantado ==
176:it("planted", () => { expect(stats.totalRuns).toBe(700); });
exit=0  (0 = HIT)
```

Reproducción de la cifra (Python sobre
`projects/guai-home-marketplace/cycles/*/*-telemetry.json`, este run):
`telemetry files: 51` · `total runs: 700` · `unparseable: []`.

---
**FROZEN AT 2026-08-31T00:00:00Z — NO CHANGES DURING IMPLEMENTATION**
(Enmiendas 1–3 incluidas; cualquier cambio posterior requiere re-abrir Fase 3.)

**RE-ABIERTO Y RE-CONGELADO 2026-08-31 (Fase 3, alcance acotado por el
orquestador): ENMIENDA-4 — AC-T4/I-11 re-calibrado en las dos direcciones con
salidas pegadas (§8bis). Ningún otro contenido cambió. Cualquier cambio
posterior requiere re-abrir Fase 3.**
