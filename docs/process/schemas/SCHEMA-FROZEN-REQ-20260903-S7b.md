# SCHEMA-FROZEN — REQ-20260903-S7b (capa JADE · gemelos · gate · diff de overrides · render markdown)

**FROZEN AT 2026-09-03T18:40:00Z — NO CHANGES DURING IMPLEMENTATION**

Congelado por `architect-reviewer` (Fase 3) sobre el REQ §4–§6, las stories A/B/C
(story-refiner) y las stories D/E (decididas por el usuario en el gate, escritas en
esta fase), con **corridas empíricas de este run** (E1): el extractor+resolutor de
procedencia D-A3 se EJECUTÓ sobre los 11 `.append.md` de guai contra sus 65 ciclos
archivados (y sobre petsuite 8/71 y clinica 6/15); `react-markdown@10.1.0` se instaló
en el scratchpad y se le pasaron 7 payloads hostiles por `renderToStaticMarkup`;
`diff@9.0.0` se corrió sobre los 5 pares override/baseline más grandes del store
`claude` y sobre dos pares patológicos para fijar la cota; y los 4 instrumentos que
este freeze pinea corrieron en las direcciones exigidas (§9), lo que **retiró dos
instrumentos de las stories por rotos** (AC8 de A: exit 2; D-C1 con `xargs`: gate muerto).

**Regla vinculante (heredada de S7, confirmada hoy):** ninguna cifra viva (36
ficheros, 11 de guai, 19/7/1, 65 ciclos, 84 paquetes) entra a un AC, a un `expect()`
ni a este freeze como oráculo. Se congela lo ESTRUCTURAL; las instancias vivas son
evidencia de que un estado existe. El smoke 6.8 re-mide (§13).

Fuente de evidencia: comandos de este run (scratchpad `refs.py`, `xss.mjs`,
`measure.mjs`, `planted.ts`) + REQ `[VERIFICADO]` + prompt del orquestador (T9).
Toda cita sin marca la reprodujo este agente.

---

## 1. Decisiones (las seis pedidas + las dos stories nuevas)

### D1 — Story A no construye un segundo lector de cuerpos (reparto congelado)

| Qué | Camino | Quién lo sirve |
|---|---|---|
| Listado + resumen + procedencia | `GET /api/projects/:name/agent-appends` (NUEVO) — `entries[]` sin `content` | `services/projectAppends.ts` → `repositories/appendsReader.ts` → `domain/appends.ts` |
| Cuerpo | `GET /api/projects/:name/layer/file?path=agents/<n>.append.md` (EXISTENTE, `layerReader.ts:298-394`, 6 pasos SEC1–SEC10) | `LayerPreview` montado por `<details>` al abrir |

Coherencia de raíces (cuerpo abierto): `appendsReader` lista bajo
`path.join(summary.path, LAYER_ROOT_REL, "agents")` (`layerReader.ts:46`,
`LAYER_ROOT_REL = ".claude/project"`) y `readLayerFile` resuelve `rel` bajo
`path.resolve(projectPath, LAYER_ROOT_REL)` (`:317`). Misma raíz, mismo
`summary.path`: el `rel_path` que el listado devuelve es exactamente el que el
cuerpo acepta. El listado LEE cada fichero (para H2 + refs) por `readTextBounded`
pero no lo devuelve (D-A2): `ProjectAppendsResponse` **no tiene campo `content`**
(I-A6).

### D2 — Garantía de la procedencia: hecho textual + resolución por dirname, tres estados

Mecanismo EJECUTADO hoy (`refs.py`, regex `\bRETRO-REQ-\d{8}[\w-]*|\bREQ-\d{8}[\w-]*|\bLL-\d{3}\b`,
normalización sin `RETRO-`, dedupe por ref, resolución `=== ref || startsWith(ref + "-")`):

```
guai-home-marketplace: files=11 cycles=65
  ambiguous (distintas): REQ-20260703 REQ-20260722-DD REQ-20260724 REQ-20260806 REQ-20260820 REQ-20260826 REQ-20260901-DD-1156   (7 — coincide con el orquestador)
  unresolved: REQ-20260722-DD-ILG                                                                                                   (1)
  reverse-prefix (ref.startsWith(dir + "-")) resolvería: []                                                                         → NO se añade
  refs con las DOS formas (RETRO-REQ-X y REQ-X) en el mismo fichero: 6 ficheros (p. ej. final-auditor.append.md REQ-20260812)
petsuite: files=8 cycles=71 → ambiguous REQ-20260810 REQ-20260822 REQ-20260825 · unresolved 0
clinica-dental-2026: files=6 cycles=15 → 16 refs LL-* (not_applicable) · 1 ambiguous REQ-20260707
codeblock+dedupe: ref dentro de ``` cuenta (first_line=2, occ=3) — es hecho textual, no se filtra
```

Congelado:
- **Cuatro estados**, función total: `lesson → not_applicable`; 1 dir → `resolved` +
  `cycle`; >1 → `ambiguous` (`cycle: null`); 0 → `unresolved`.
- **[ENMIENDA-A1] `kind` en dedupe = el de la PRIMERA aparición por línea** (6 ficheros
  vivos con las dos formas; la story no lo fijaba). `first_line` y `occurrences`
  acumulan sobre las dos formas.
- **Copy: nunca causalidad.** Chip `title`: resolved → `cita el ciclo <dirname>
  (archivado)`; ambiguous → `cita un prefijo que coincide con N ciclos archivados`;
  unresolved → `sin ciclo archivado con este nombre`; lesson → `lección del proyecto`.
  Prohibido en cualquier texto: "causado por", "originado por", "provocó" (CAL-A4 §9).
- Los refs dentro de bloques de código CUENTAN (hecho textual; filtrarlos requeriría un
  parser markdown en el backend — fuera de alcance, y una cita en un ejemplo sigue
  siendo una cita).

### D3 — Deriva del registry: se DECLARA, no se reconcilia (confirmada con una mejora)

Confirmada: la sección jade dice `Leído de <registered_path>` y reusa
`useQuery(["registry-path", name])` — la misma key que `DetailHeader`
(`ProjectDetailShell.tsx:109`), así que con `staleTime` compartido no hay fetch extra.
**Mejora [ENMIENDA-A2]:** cuando `status === "branch_differs"` la nota jade añade
`— los ajustes mostrados son los de la copia en rama <head_branch>`; y el texto de
consecuencia del header (S7 §6: "Los tabs Config y Project Layer leen esta ruta…")
pasa a **"Los tabs Config, Project Layer y la sección jade de Agentes leen esta ruta;
si no es la copia real, lo que muestran está desfasado"** (EN análogo). Sin esto el
header afirmaría, tras S7b, algo falso (S7 D3 razonó "el tab Agentes lee el store,
donde la deriva no aplica" — ya no es cierto para la mitad jade). Toca
`RegistryPathBadge.tsx` (1 string) + su test (1 aserción). kuraka-control (6 vs 7)
queda como instancia viva de `branch_differs`.

### D4 — Story B: orden de instalación del espía congelado (trampa N6)

`ayllu-routes.test.ts:147-150` calcula `expectedRaw` con `fs.readFileSync` desde el
propio test `[VERIFICADO sed]`. El camino 200 del servidor SÍ llega a `fs.readFileSync`:
`readDoc` (`aylluRepository.ts:110`) → `readTextBoundedSync` (`:163`) →
`fs.readFileSync` (`boundedRead.ts:97`, default import `:26`) `[VERIFICADO grep]`.
Congelado en el gemelo del 200:

```
1. expectedRaw = fs.readFileSync(fixture)      // ANTES del espía
2. const spy = vi.spyOn(fs, "readFileSync");   // una sola línea, forma `const spy =` (regex SPY del detector, script :18)
3. const res = await fetch(...)                // el handler llama a readFileSync
4. expect(res.status).toBe(200); expect(spy).toHaveBeenCalled(); spy.mockRestore();
```

Calibración AC3 (binding roto en `boundedRead.ts:26`): **exactamente 2 rojos** —
ambos gemelos pasan por `boundedRead.ts`, así que un solo cambio los apaga a los dos;
los dos negativos siguen verdes (esa es la prueba de que eran huérfanos).

### D5 — Story C: los dos papeles se confirman; el comando de diff se REESCRIBE (gate muerto)

Contradicción C6 resuelta: **diff en 4/5, árbol en 3.9/7**, papeles distintos. Pero el
comando D-C1 del REQ/story (`git diff … | xargs python3 …; echo $?`) es un gate
muerto en macOS — medido hoy (§9 CAL-B):

```
empty-stdin | xargs (script exits 2) → xargs exit=0        ← diff vacío se lee VERDE
one arg     | xargs (script exits 1) → xargs exit=1
one arg     | xargs (script exits 2) → xargs exit=1        ← N/A se lee como huérfano
$(git diff --name-only HEAD..HEAD -- '*.test.ts' '*.test.tsx') → exit=2, stderr INSTRUMENT-NO-TARGET
```

Comando congelado (sustituye a D-C1 en `green-gate-reach.md` y §13; **nunca `xargs`**):

```
python3 .claude/project/scripts/orphan-negatives.py $(git diff --name-only <baseline_3.9>..HEAD -- '*.test.ts' '*.test.tsx'); echo "orphan-gate exit=$?"
```

Veredictos: `0` limpio · `1` IMPORTANT (líneas `ORPHAN` pegadas) · `2` `N/A (sin tests
en el diff)` — nunca verde. El pytest de árbol (`tests/kuraka/test_orphan_negatives.py`)
recolecta `backend/**` y `frontend/**` `*.test.ts(x)` con `vi.spyOn(` excluyendo
`node_modules`/`dist` (hoy 7 ficheros `[VERIFICADO grep -rl | wc]`) y llama al script
con lista de argumentos (`subprocess.run([...])`, sin shell). Estado hoy: exit 1, 2
`ORPHAN` (`boundedRead.test.ts`, `ayllu-routes.test.ts`) = deuda de B (N5), por eso C
va después de B.

### D6 — Story E: `react-markdown` sin HTML crudo; qué NO debe romperse

Comportamiento **ejecutado** (`xss.mjs`, `react-markdown@10.1.0` + `remark-gfm@4.0.1`,
`renderToStaticMarkup`):

```
script      → <p>hola &lt;script&gt;alert(1)&lt;/script&gt; mundo</p>          (texto escapado, no nodo)
img_onerror → &lt;img src=x onerror=&quot;alert(1)&quot;&gt;                     (texto escapado)
js_link     → <p><a href="">click</a></p>                                        (urlTransform por defecto vacía javascript:)
data_link   → <p><a href="">d</a></p>                                            (data: vaciado)
html_a      → <p>&lt;a href=&quot;javascript:alert(1)&quot;&gt;x&lt;/a&gt;</p>   (texto)
table       → <table><thead>…</thead><tbody>…</tbody></table>                    (GFM)
remote_img  → <p><img src="http://evil.example/x.png" alt="t"/></p>              ← ÚNICO nodo activo: carga remota
```

Congelado:
- **Seguro por construcción:** `react-markdown` produce nodos React desde el AST; no
  existe camino a `innerHTML`. Prohibidos en `frontend/src`: `dangerouslySetInnerHTML`,
  `rehype-raw`, `rehype-stringify`, `skipHtml={false}` explícito (CAL-E §9). El HTML
  crudo se muestra como TEXTO escapado (comportamiento por defecto verificado arriba) —
  es honesto: el fichero contiene ese texto.
- **[ENMIENDA-E1] Imágenes no se cargan:** `components={{ img: ImgPlaceholder }}` renderiza
  `<span>[imagen: <alt> — <src>]</span>`. Es el único nodo del render por defecto que
  dispara una petición de red desde contenido de disco de terceros. Enlaces: `a` con
  `target="_blank" rel="noopener noreferrer"` (el href ya viene saneado por
  `defaultUrlTransform`).
- **Solo `.md` se renderiza como markdown.** `selectedRel.endsWith(".md")` → `<Markdown>`;
  cualquier otro (`.py`, `.gitkeep`, `.yaml` — instancias vivas en `.claude/project/`
  `[VERIFICADO find]`) → `<pre>` idéntico al actual. Los `.append.md` entran por la rama
  markdown.
- **Qué NO se rompe** (LayerPreview sirve hoy el tab Project Layer,
  `LayerTabContent.tsx:85`): la interfaz `{ name, selectedRel }`; la query key
  `["layerFile", name, selectedRel]` (cache compartida con Story A AC11); los 5 estados
  no-contenido (`nothing-selected`, `loading`, `too_large`, `binary`, `forbidden`,
  `not-found`) y sus textos; el header con `selectedRel`; `retry` no-retryable. Los 2
  tests de `LayerPreview.test.tsx:82-108` que asertan `<pre>` con `# TypeScript
  conventions` **cambian** (con markdown, `#` es un `<h1>`): se sustituyen por (a)
  `getByRole("heading", { level: 1, name: "TypeScript conventions" })` para un `.md` y
  (b) un test NUEVO con `selectedRel = "scripts/x.py"` que conserva `document.querySelector("pre")`
  + `textContent` verbatim. Los otros 4 tests no se tocan.
- **Estilo:** los nodos markdown heredan tokens (`var(--text)`, `var(--text-2)`,
  `var(--surface-2)` para `code`/`pre`, `var(--border)` para `table`/`hr`) desde una
  clase `.md-body` en `theme/tokens.css` o un `<style>` scoped — NUNCA colores
  literales (`/showcase` ya lo audita).

### D7 — Story D: diff en el backend, `diff@9` en `domain/`, contrato por hunks, cota medida

**Caso peor vivo re-medido** — el prompt decía "170 vs 248 líneas"; ese par es una
**reescritura completa**, no un ajuste, y ni siquiera es el mayor:

```
sie-integraciones agents/story-refiner.md    override=170 baseline=248 → hunks=1  lines=365 (+117 −195)  5.4 ms
sie-integraciones agents/jira-ticket-sync.md override=206 baseline=140 → hunks=1  lines=305 (+165 −99)   3.4 ms
bol-cert-no-deudor skills/kuraka.md          override=362 baseline=544 → hunks=16 lines=307 (+11 −193)   3.6 ms   ← mayor par (906 líneas de entrada)
patológico 3000 vs 3000 (todo distinto)                                → hunks=1  lines=6002            692 ms
patológico 12000 vs 12000                                              →                               11 392 ms
```

- **Algoritmo:** `structuredPatch` de `diff@^9.0.0` (jsdiff, Myers; **0 dependencias,
  1 paquete, BSD-3, tipos incluidos** `[VERIFICADO package.json]`), envuelto en
  `domain/overrideDiff.ts` (puro: sin fs/env/spawn; una librería pura no rompe la
  pureza — `layers.md` prohíbe I/O, no imports). Rechazado escribir un Myers propio:
  casos de borde (fin sin `\n`, hunks contiguos, contexto) ya resueltos y probados
  por la librería; 1 paquete es coste despreciable frente al riesgo.
- **Cotas (E1, medidas):** `DIFF_CONTEXT_LINES = 3` · `MAX_DIFF_INPUT_LINES = 4000`
  (suma de líneas de los dos ficheros; vivo máx. 906; 3000+3000 = 692 ms → 4000 ≈
  < 400 ms) — si se supera, **no se calcula**: `hunks: []`, `truncated: true` ·
  `MAX_DIFF_OUTPUT_LINES = 2000` (suma de `lines` de los hunks; vivo máx. 365) — se
  conservan hunks ENTEROS mientras el acumulado quepa, luego `truncated: true`. Ambos
  ficheros ya están bajo `MAX_READ_BYTES` (1 MiB) por `readTextBounded`.
- **`not_comparable` y `no_baseline` no tienen contra qué diffear → no se diffea:** el
  endpoint responde `200` con `comparison` re-evaluado (misma función total
  `compareOverride`, D1 de S7), `hunks: []`, `empty: true`. Para `not_comparable` el
  baseline **no se lee** (D1.a de S7 se mantiene). La UI solo ofrece el `<details>` de
  diff en filas `divergent`; si por carrera (store mutó entre listado y diff) llega
  otro estado, muestra la frase de §6 para ese estado — nunca un error.
- **Dirección:** vault (baseline, "old") → override (store, "new"). `add` = solo en el
  override; `del` = solo en el vault. Leyenda visible: `+ solo en el override · − solo
  en el vault`.
- **Contención de un path que viene del REQUEST** (novedad: en S7 todos los paths
  nacían del `readdir`): `platform` se COMPARA con los dirnames `isDirectory()` de
  `readdir(<projectDir>/overrides)` y se usa el nombre del dirent, nunca el del
  request (LL-004); `path` pasa por los pasos 1–5 de `readLayerFile` (§4.2) con raíz
  `<projectDir>/overrides/<platformDirent>`; la categoría (primer segmento) debe ser
  `OverrideCategory`. Tres sentinels → `400 BAD_REQUEST` (zod) · `403 PATH_FORBIDDEN`
  · `404 NOT_FOUND`.

### D8 — Huella de dependencias: decisión y porqué (medida, no estimada)

```
npm install --cache <scratch> react@18 react-dom@18                              → 5 paquetes (baseline)
+ react-markdown@10                                                               → 89  (Δ +84, node_modules 13 MB)
+ remark-gfm@4                                                                    → 107 (Δ +18 sobre la anterior, 14 MB)
diff@9                                                                            → 1   (Δ +1, 0 deps)
package-lock.json del repo hoy: 493 paquetes → +102 = +20,7 %
familias: micromark-* 28 · mdast-* 15 · @types/* 8 · unist-* 5 · remark-* 4 · vfile 2 · hast-* 2 · otros 43 (unified, property-information, style-to-js…)
tablas GFM en el corpus: guai 1/11 append; kuraka-control layer 2 ficheros; etiquetas HTML en guai: 0
```

Decisión: **`react-markdown` ENTRA** (la seguridad manda: la alternativa `marked +
DOMPurify` acaba en `dangerouslySetInnerHTML` — rechazada por el usuario y por este
freeze; un parser propio es exactamente la superficie que no queremos). **`remark-gfm`
ENTRA** con criterio explícito: +18 paquetes (~1 MB) a cambio de que las tablas — que
existen en el corpus y son la forma nativa de review-checks/conventions Kuraka — no
se rendericen como un párrafo de barras; un markdown "casi" renderizado parece roto.
`diff` entra (coste 1). Todo ESM-only (`type: module`, `exports: ./index.js`): compatible
con `moduleResolution: Bundler` (`tsconfig.base.json`), Vite 5 y vitest 2 `[VERIFICADO]`.
Opción para el gate: si el usuario prefiere −18, se retira `remark-gfm` y las tablas
se muestran como texto; nada más cambia.

---

## 2. Contratos zod (exactos)

### 2.1 `packages/contracts/src/appends.ts` (NUEVO, ~55 LOC)

```ts
import { z } from "zod";

/** App-owned (D-A5). */
export const AppendRefKind = z.enum(["req", "retro", "lesson"]);
export type AppendRefKind = z.infer<typeof AppendRefKind>;

export const AppendRefResolution = z.enum(["resolved", "ambiguous", "unresolved", "not_applicable"]);
export type AppendRefResolution = z.infer<typeof AppendRefResolution>;

export const AppendRef = z.object({
  ref: z.string(),                          // normalizado sin "RETRO-" (texto externo, LL-008)
  kind: AppendRefKind,                      // el de la PRIMERA aparición (ENMIENDA-A1)
  first_line: z.number().int().min(1),      // 1-based
  occurrences: z.number().int().min(1),     // total de apariciones (ambas formas)
  resolution: AppendRefResolution,
  cycle: z.string().nullable(),             // dirname de <store>/cycles; no-null ⇔ resolved
});
export type AppendRef = z.infer<typeof AppendRef>;

export const AgentAppend = z.object({
  agent: z.string(),                        // stem antes de ".append.md" (del readdir)
  rel_path: z.string(),                     // "agents/<agent>.append.md" (POSIX; apto para /layer/file)
  size_bytes: z.number().int().nullable(),  // null ⇔ !readable
  lines: z.number().int().nullable(),       // null ⇔ !readable
  headings: z.array(z.string()),            // "## " sin prefijo, en orden, cap MAX_HEADINGS = 20
  refs: z.array(AppendRef),                 // orden por first_line asc
  framework_agent_exists: z.boolean(),      // stat(<vault>/agents/<agent>.md).isFile()
  readable: z.boolean(),
});
export type AgentAppend = z.infer<typeof AgentAppend>;

export const AppendsState = z.enum(["ok", "no_agents_dir", "path_missing", "unverified"]);
export type AppendsState = z.infer<typeof AppendsState>;

export const ProjectAppendsResponse = z.object({
  name: z.string(),
  registered_path: z.string(),              // = ProjectSummary.path (ya público desde S1)
  state: AppendsState,
  entries: z.array(AgentAppend),            // orden por agent asc (localeCompare)
  empty: z.boolean(),                       // ⇔ entries.length === 0
  truncated: z.boolean(),                   // MAX_APPEND_ENTRIES = 200 alcanzado (+ stderr)
});
export type ProjectAppendsResponse = z.infer<typeof ProjectAppendsResponse>;
```

**Sin campo `content`** en ningún objeto (I-A6, CAL-A3).

### 2.2 `packages/contracts/src/overrideDiff.ts` (NUEVO, ~45 LOC)

```ts
import { z } from "zod";
import { OverrideComparison } from "./overrides.js";

export const OverrideDiffQuery = z.object({
  platform: z.string().regex(/^[A-Za-z0-9_-]+$/),   // se COMPARA con los dirents; nunca se une
  path: z.string().min(1),                           // rel_path del listado; pasos 1–5 §4.2
});
export type OverrideDiffQuery = z.infer<typeof OverrideDiffQuery>;

export const DiffLineKind = z.enum(["context", "add", "del"]);
export type DiffLineKind = z.infer<typeof DiffLineKind>;

export const DiffLine = z.object({ kind: DiffLineKind, text: z.string() }); // sin el prefijo +/-/espacio
export type DiffLine = z.infer<typeof DiffLine>;

export const DiffHunk = z.object({
  old_start: z.number().int(), old_lines: z.number().int(),   // baseline (vault)
  new_start: z.number().int(), new_lines: z.number().int(),   // override (store)
  lines: z.array(DiffLine),
});
export type DiffHunk = z.infer<typeof DiffHunk>;

export const OverrideDiffResponse = z.object({
  name: z.string(),
  platform: z.string(),                     // dirent, no request
  rel_path: z.string(),                     // rel validado (echo), nunca la ruta absoluta
  baseline_rel_path: z.string().nullable(),
  comparison: OverrideComparison,           // re-evaluada en ESTA lectura
  baseline_lines: z.number().int().nullable(),
  override_lines: z.number().int().nullable(),
  hunks: z.array(DiffHunk),                 // [] salvo comparison === "divergent"
  truncated: z.boolean(),                   // input > MAX_DIFF_INPUT_LINES o output > MAX_DIFF_OUTPUT_LINES
  empty: z.boolean(),                       // ⇔ hunks.length === 0
});
export type OverrideDiffResponse = z.infer<typeof OverrideDiffResponse>;
```

### 2.3 `packages/contracts/src/index.ts` (359 → 362 LOC)

```ts
export const ERROR_CODE = {
  NOT_FOUND: "NOT_FOUND", BAD_REQUEST: "BAD_REQUEST", VAULT_UNREADABLE: "VAULT_UNREADABLE",
  FILE_TOO_LARGE: "FILE_TOO_LARGE",
  PATH_FORBIDDEN: "PATH_FORBIDDEN",         // S7b-D (hoy literal local en routes/projects.ts:25)
} as const;
// ---- S7b ----
export * from "./appends.js";
export * from "./overrideDiff.js";
```

`LayerFileResponse`, `ProjectOverridesResponse`, `RegistryPathCheck`: **sin cambio**.

---

## 3. Dominio puro (sin fs/spawn/env) — firmas congeladas

### 3.1 `backend/src/domain/appends.ts`

```ts
export const APPEND_FILE_PATTERN = /^[A-Za-z0-9_-]+\.append\.md$/;
export const REF_PATTERN = /\bRETRO-REQ-\d{8}[\w-]*|\bREQ-\d{8}[\w-]*|\bLL-\d{3}\b/g;   // orden de alternativas fijo
export const MAX_HEADINGS = 20;

isAppendFile(name: string): boolean                   // APPEND_FILE_PATTERN.test(name)
agentFromFile(name: string): string                   // "x.append.md" → "x"
extractHeadings(text: string): string[]               // líneas /^## (.+)$/ → grupo trim, orden, slice(0, MAX_HEADINGS)
extractRefs(text: string): Omit<AppendRef, "resolution" | "cycle">[]
  // por línea (1-based); raw → kind: LL- → lesson · RETRO- → retro · else req;
  // ref = raw sin "RETRO-"; dedupe por ref: first_line/kind de la primera, occurrences += 1; orden first_line asc
resolveRef(ref: string, kind: AppendRefKind, cycleDirs: string[]): { resolution; cycle }
  // lesson → not_applicable/null; hits = dirs.filter(d => d === ref || d.startsWith(ref + "-"));
  // 1 → resolved/hits[0]; >1 → ambiguous/null; 0 → unresolved/null
sortAppends(entries: AgentAppend[]): AgentAppend[]    // agent asc (localeCompare), copia
```

### 3.2 `backend/src/domain/overrideDiff.ts`

```ts
import { structuredPatch } from "diff";
export const DIFF_CONTEXT_LINES = 3;
export const MAX_DIFF_INPUT_LINES = 4000;
export const MAX_DIFF_OUTPUT_LINES = 2000;

diffTexts(baseline: string, override: string): { hunks: DiffHunk[]; truncated: boolean }
  // countLines(a) + countLines(b) > MAX_DIFF_INPUT_LINES → { hunks: [], truncated: true } (no se llama a structuredPatch)
  // structuredPatch("baseline", "override", baseline, override, "", "", { context: DIFF_CONTEXT_LINES })
  // mapea hunks: line[0] "+" → add · "-" → del · " " → context; text = line.slice(1)
  // acumula hunks enteros mientras Σ lines ≤ MAX_DIFF_OUTPUT_LINES; el primero que no cabe corta → truncated: true
```

`countLines` se importa de `domain/overrides.ts` (ya existe; 1 consumidor más — rules/18:
no es extracción, es reuso).

---

## 4. Lectores (fs) — algoritmos congelados

### 4.1 `repositories/appendsReader.ts`

```
listAgentAppends(summary.path, vaultRoot):
  !path.isAbsolute(p)                    → state unverified + stderr "[appendsReader] refusing relative path" (registryPathProbe.ts:48-51)
  stat(p): ENOENT|ENOTDIR                → path_missing
           otro error (EACCES…)          → unverified + stderr        [ENMIENDA-A3: permiso ≠ "no existe", E-9 de S7]
  dir = path.join(p, LAYER_ROOT_REL, "agents")          (LAYER_ROOT_REL importado de layerReader.ts:46)
  readdir(dir, withFileTypes): ENOENT|ENOTDIR → no_agents_dir · otro → unverified + stderr
  dirents.filter(d => d.isFile() && isAppendFile(d.name))   (symlinks: ni isFile ni isDirectory → fuera; README.md fuera)
  sort by name; corte en MAX_APPEND_ENTRIES = 200 → truncated + stderr
  por fichero: readTextBounded(path.join(dir, dirent.name)) → size (Buffer.byteLength utf8), lines (countLines), headings, refs
               fallo (FileTooLargeError, NotRegularFileError, EACCES…) → readable:false, size/lines null, headings/refs [] + stderr; hermanos siguen
               framework_agent_exists = stat(path.join(vaultRoot, "agents", agent + ".md")).isFile() (fallo → false)
listCycleDirNames(projectDir): readdir(path.join(projectDir, "cycles")).filter(isDirectory).map(name)  (ENOENT/otro → [])
```

Paths compuestos SOLO con `summary.path` (frontmatter del registry, nunca `:name`) +
nombres de `readdir` + `vaultRoot` + `agent` (stem que ya cumplió `APPEND_FILE_PATTERN`,
sin `/`). El servicio (`services/projectAppends.ts`) une `findProjectByName`
(`repositories/projectReader.ts` `[VERIFICADO grep]`, da `summary.path`) +
`findProjectDirByName` (`projectRegistry.ts:118`, da el store) → reader → `resolveRef`
por ref → `sortAppends` → `{ name, registered_path: summary.path, state, entries,
empty: entries.length === 0, truncated }`.

### 4.2 `repositories/overrideDiffReader.ts`

```
readOverridePair(projectDir, vaultRoot, platform, rel):
  overridesRoot = path.join(projectDir, "overrides")
  dirent = readdir(overridesRoot).find(d => d.isDirectory() && d.name === platform)   → ausente ⇒ "NOT_FOUND"
  root = path.join(overridesRoot, dirent.name)
  Paso 1 (sin fs): rel === "" → "BAD_REQUEST"; NUL | isAbsolute | /^[A-Za-z]:[\\/]/ | normalize startsWith("..") | segmento ".." → "FORBIDDEN"
  category = rel.split("/")[0] ∉ OverrideCategory → "NOT_FOUND"
  Paso 2: candidate = path.resolve(root, rel)
  Paso 3: realRoot = realpath(root) (fallo → "NOT_FOUND"); realTarget = realpath(candidate) (ENOENT/ENOTDIR → "NOT_FOUND"; EACCES → "FORBIDDEN"; otro → "NOT_FOUND")
  Paso 4: realTarget !== realRoot && !realTarget.startsWith(realRoot + path.sep) → "FORBIDDEN"
  Paso 5: stat(realTarget).isFile() === false → "FORBIDDEN"
  override: readBufferBounded(realTarget) → hash12, lines (fallo → overrideRead "failed")
  baseline: baselineRelPath(category, rel) → null ⇒ no_baseline; stat(path.join(vaultRoot, brp)).isFile() → exists
            platform === "claude" && exists → readTextBounded → hash12, lines (fallo → baselineRead "failed"); else "skipped"
  comparison = compareOverride({...})  (domain/overrides.ts:86, función total S7 D1)
  divergent → diffTexts(baselineText, overrideText); else hunks [] / truncated false
```

`hash12` se EXPORTA desde `overridesReader.ts` (hoy `_hash12`, `:270-272`; renombrar +
`export`, 3 call sites en el mismo fichero) — rules/18: 2 consumidores reales, < 10 LOC,
destino el módulo que ya lo tiene. `readLayerFile` NO se reutiliza (su raíz es el layer
del proyecto, no el store; su paso 6 devuelve `too_large` con contrato S4) — se replica el
algoritmo de 5 pasos, no el código de 6.

---

## 5. Rutas y LOC en el freeze (E6 — cap backend 400/50 · frontend 300 · render 120)

**[ENMIENDA-R1] Router hermano `routes/projectAgents.ts`** para las DOS rutas nuevas:
`projects.ts` está en 378; A sumaría 11 (389) y D, con zod de query + 3 sentinels,
~45 → 434 > 400. `withRegisteredProject` (`projects.ts:40`) gana la palabra `export`
(mismo LOC) y `index.ts:39` monta `createProjectAgentsRouter({ vaultRoot })` tras
`createProjectsRouter`. Las 7 rutas existentes de `projects.ts` no se tocan (scope-check
Fase 5: diff de `projects.ts` = 1 token).

```
GET /api/projects/:name/agent-appends            → 200 ProjectAppendsResponse | 404 NOT_FOUND | 500 VAULT_UNREADABLE   (withRegisteredProject)
GET /api/projects/:name/overrides/diff?platform=&path= → 400 BAD_REQUEST (OverrideDiffQuery.safeParse) | 403 PATH_FORBIDDEN | 404 NOT_FOUND (proyecto o fichero) | 500 VAULT_UNREADABLE | 200 OverrideDiffResponse
```

El 400 se decide ANTES de tocar el registry (zod primero, como `layer/file`). Los códigos
salen de `ERROR_CODE` (contracts), no de literales.

| Fichero | Hoy | Δ | Tras | Plan |
|---|---:|---:|---:|---|
| `routes/projects.ts` | 378 | 0 | 378 | solo `export` en `:40` |
| `routes/projectAgents.ts` | nuevo | — | ≤ 160 | 2 rutas + factory; ninguna función > 50 |
| `index.ts` | 59 | +2 | 61 | import + `app.use` |
| `packages/contracts/src/index.ts` | 359 | +3 | 362 | §2.3 |
| `repositories/overridesReader.ts` | 272 | 0 | 272 | `_hash12` → `export function hash12` |
| `domain/appends.ts` · `appendsReader.ts` · `services/projectAppends.ts` | nuevos | — | ≤ 150 · ≤ 200 · ≤ 60 | `extractRefs` ≤ 50 |
| `domain/overrideDiff.ts` · `repositories/overrideDiffReader.ts` · `services/overrideDiff.ts` | nuevos | — | ≤ 80 · ≤ 170 · ≤ 60 | contención (pasos 1–5) en función propia ≤ 50 |
| `components/AgentsTabContent.tsx` | 264 | −~150 | ≤ 120 | **[ENMIENDA-F1] extracción OBLIGATORIA en 4b de A** de `OverridesSection.tsx` (mueve `OverrideRow`, `CategoryDisclosure`, `PlatformHeader`, `TruncatedNotice`, `OverridePlatformSection`, `EmptyPanel`, `LoadingPanel`, `ErrorPanel`, `COMPARISON_DISPLAY_MAP` — movimiento puro, sin cambio de comportamiento); `AgentsTabContent` re-exporta `COMPARISON_DISPLAY_MAP` (LL-009: owner nuevo `OverridesSection`, consumidores hoy: solo el propio fichero `[VERIFICADO grep]`) y queda como contenedor: cabecera de dos capas + `<AppendsSection>` + `<OverridesSection>` |
| `components/OverridesSection.tsx` | nuevo | — | ≤ 300 | tras D: `OverrideRow` envuelve en `<details>` SOLO si `divergent` y monta `OverrideDiffView` al abrir (+~12) |
| `components/AppendsSection.tsx` · `OverrideDiffView.tsx` | nuevos | — | ≤ 300 · ≤ 200 | render ≤ 120 cada componente; display-maps exportados |
| `components/LayerPreview.tsx` | 166 | +~40 | ≤ 210 | rama `.md` + `MD_COMPONENTS` a nivel de módulo (no dentro del render); `renderContent` ≤ 120 |
| `components/RegistryPathBadge.tsx` (+ test) | — | 1 string | — | D3 ENMIENDA-A2 |
| `api/projectAppends.ts` · `api/overrideDiff.ts` | nuevos | — | ≤ 40 | patrón `api/projectOverrides.ts:13-28` |
| `backend/package.json` · `frontend/package.json` · `package-lock.json` | — | +1 · +2 | — | `diff@^9.0.0` · `react-markdown@^10.1.0`, `remark-gfm@^4.0.1` (`npm install` viable: PF-1 resuelto) |

---

## 6. UI ante cada situación (español primero · EN como subtítulo/`title`/aria)

| Situación | Dónde | Texto ES | Texto EN | Instancia |
|---|---|---|---|---|
| Cabecera jade | sección jade | "Ajustes del proyecto (jade): fragmentos aditivos al prompt — el agente sigue recibiendo mejoras del framework" | "Project adjustments (jade): additive prompt fragments — the agent keeps receiving framework updates" | guai |
| Cabecera gold | sección gold | copy S7 intacto ("Un override es una copia entera…") | intacto | — |
| Nota de fuente | bajo cabecera jade | "Leído de `<registered_path>`" | "Read from …" | todas |
| `branch_differs` | nota de fuente | "+ copia en rama X — los ajustes mostrados son los de esa copia" | "+ copy on branch X — adjustments shown are that copy's" | kuraka-control |
| `path_missing` | panel jade | "La ruta registrada no existe en disco" | "The registered path does not exist on disk" | `/private/tmp/kuraka-*` |
| `no_agents_dir` / vacío | panel jade | "Este proyecto no tiene ajustes de agente" | "This project has no agent adjustments" | adela |
| `unverified` | panel jade | "Ruta sin verificar (no absoluta o sin permiso)" | "Path unverified (not absolute or permission denied)" | MECANISMO |
| `truncated` (appends) | aviso bajo sección | "Listado incompleto: se omitieron ficheros (cap 200)" | "Incomplete list: files omitted (cap 200)" | MECANISMO |
| chip `resolved` | fila, `Badge jade` | texto = `ref`; `title` = "cita el ciclo <cycle> (archivado)" | "cites archived cycle <cycle>" | guai `REQ-20260812` |
| chip `ambiguous` | `Badge accent` | `title` = "cita un prefijo que coincide con varios ciclos archivados" | "prefix matches several archived cycles" | guai `REQ-20260901-DD-1156` |
| chip `unresolved` | `Badge muted` | `title` = "sin ciclo archivado con este nombre" | "no archived cycle with this name" | guai `REQ-20260722-DD-ILG` |
| chip `not_applicable` | `Badge neutral` | `title` = "lección del proyecto" | "project lesson" | clinica `LL-*` |
| `!framework_agent_exists` | badge `warning` | "el framework no tiene este agente" | "the framework has no such agent" | MECANISMO (36/36 mapean) |
| `readable:false` | badge `warning` | "ilegible" | "unreadable" | MECANISMO |
| `<details>` cerrado | fila | `summary` = fila; `headings` como lista bajo la fila | — | — |
| `<details>` abierto | fila | `LayerPreview` (markdown, D6) | — | guai `final-auditor` |
| Diff — leyenda | `OverrideDiffView` | "+ solo en el override · − solo en el vault" | "+ override only · − vault only" | sie-integraciones |
| Diff `truncated` | aviso | "Diff incompleto: supera la cota (N líneas)" | "Diff incomplete: over the cap" | MECANISMO |
| Diff `identical` | panel | "Sin diferencias con el baseline actual" | "No differences from current baseline" | MECANISMO |
| Diff `no_baseline`/`not_comparable` | panel | "Sin baseline contra el que comparar" | "No baseline to compare against" | MECANISMO (UI no lo ofrece) |
| Diff `unreadable` | panel | "No se pudo leer uno de los dos ficheros" | "Could not read one of the two files" | MECANISMO |
| Diff cargando / error | panel | "Calculando diferencias…" / `ErrorPanel` | "Computing differences…" | — |
| Markdown: imagen | `LayerPreview` | "[imagen: <alt> — <src>]" | — | MECANISMO |
| Consecuencia (header) | `RegistryPathBadge` | "Los tabs Config, Project Layer y la sección jade de Agentes leen esta ruta; si no es la copia real, lo que muestran está desfasado" | "Config, Project Layer and the jade Agents section read this path; …" | kuraka-control |

Colores del diff: `add` → `var(--jade)`, `del` → `var(--accent)`, `context` →
`var(--text-3)`, cabecera de hunk `var(--text-3)` sobre `var(--surface-2)`; el signo
(`+`/`−`/espacio) va en el texto, no solo en el color (WCAG 1.4.1).

---

## 7. Invariantes / tabla de ataque (columna "dónde")

| # | Invariante / ataque | Dónde se hace cumplir | Cómo se verifica |
|---|---|---|---|
| I-A1 | `:name` nunca entra en un path | `services/projectAppends.ts` (solo `findProjectByName`/`findProjectDirByName`) | grep `name` en `appendsReader.ts` → 0 usos en `path.join` |
| I-A2 | Solo `*.append.md` regulares; symlinks y `README.md`/agentes custom fuera | `appendsReader` `isFile() && isAppendFile` | test: symlink plantado + `README.md` + `x.md` → 0 filas de ellos |
| I-A3 | Toda lectura por `readTextBounded`; nunca `fs.readFile*` directo; cero escrituras/spawn | ficheros nuevos de A y D | CAL-A (§9) |
| I-A4 | Ruta relativa en el registry no se stat-ea | `appendsReader` guard `isAbsolute` | test: `path: "rel"` → `unverified`, spy `stat` 0 llamadas |
| I-A5 | EACCES no es `path_missing` | ENMIENDA-A3 | test de tabla |
| I-A6 | El listado no viaja con cuerpos | `ProjectAppendsResponse` (sin `content`) | CAL-A3 + test `expect(body).not.toHaveProperty("entries.0.content")` |
| I-A7 | La UI nunca afirma causalidad | copy §6 | CAL-A4 |
| I-A8 | Fallo por elemento no tumba la lista | `readable:false` + hermanos | test: fichero > cap entre dos válidos → 3 filas |
| I-A9 | Cero acciones (adr-007) | `AppendsSection`, `OverrideDiffView` | RTL `queryAllByRole("button")` = 0 (`<summary>` no es button) |
| I-D1 | `platform` del request nunca se une a un path | `overrideDiffReader` (dirent) | test: `platform=../x` → 400 (regex); `platform=zzz` → 404 sin `realpath` |
| I-D2 | `path` contenido (5 pasos) | `overrideDiffReader` pasos 1–5 | tests: `..`, absoluto, `C:\`, NUL, symlink fuera → 403; dir → 403 |
| I-D3 | `not_comparable` no lee el baseline | reader (`platform === "claude"` gate) | test: fixture `antigravity` + spy `readTextBounded` → 1 lectura (override) |
| I-D4 | Cota de diff: input y output | `domain/overrideDiff.ts` | tests: 2001+2000 líneas → `truncated`, `structuredPatch` no llamado (spy); output > 2000 → hunks enteros + `truncated` |
| I-D5 | Ruta absoluta nunca en la respuesta | `rel_path` = rel validado | test `expect(JSON.stringify(body)).not.toContain(projectDir)` |
| I-D6 | Fresco por request (adr-003) | sin cache backend | — (staleTime solo en cliente) |
| I-E1 | Sin HTML crudo ejecutable | `react-markdown` por construcción | CAL-E + test RTL: `content` con `<img onerror>` → `querySelector("img")` null, texto visible |
| I-E2 | `javascript:`/`data:` vaciados | `defaultUrlTransform` | test RTL: `[x](javascript:alert(1))` → `a.getAttribute("href") === ""` |
| I-E3 | Ninguna carga de red desde contenido | `MD_COMPONENTS.img` | test RTL: `![t](http://x/y.png)` → 0 `<img>` |
| I-E4 | No-`.md` sigue en `<pre>` verbatim | rama por extensión | test nuevo `scripts/x.py` |
| I-E5 | Cache compartida con Project Layer | key `["layerFile", name, selectedRel]` intacta | test cross-tab: abrir en Agentes y luego en Project Layer → 1 fetch |
| I-B1 | Los negativos existentes no cambian | `git diff` de B | solo líneas añadidas (`git diff --stat` + ninguna línea `-` fuera de whitespace) |
| I-C1 | El gate no colapsa exit 2 | comando §1 D5 (sin `xargs`) | CAL-B |
| I-C2 | pytest sin efectos secundarios | `tmp_path` únicamente | `git status --porcelain` tras la suite = vacío |
| I-U1 | Copy bilingüe / a11y | §6; `<details>` nativo | tests de estado + `title` en chips |

---

## 8. Deltas vinculantes sobre las stories (el freeze gana)

| # | Story | Delta |
|---|---|---|
| E-1 | A AC1 | ruta en `routes/projectAgents.ts` (ENMIENDA-R1), no en `projects.ts`; tests con `fetch` contra `createApp` en puerto efímero (idiom `backend/tests/projects.test.ts`) — no supertest |
| E-2 | A AC2 | contrato §2.1 exacto (`registered_path`, `min(1)` en enteros, orden de `refs`) |
| E-3 | A AC3 | ENMIENDA-A3: stat/readdir con error ≠ ENOENT/ENOTDIR → `unverified` + stderr |
| E-4 | A AC5 | ENMIENDA-A1: `kind` = primera aparición; refs en bloques de código cuentan |
| E-5 | A AC8 | instrumento SUSTITUIDO por CAL-A (el de la story es exit 2 — §9) |
| E-6 | A AC9 | ENMIENDA-F1: extracción de `OverridesSection.tsx` obligatoria (no "≤ 20 líneas"); `COMPARISON_DISPLAY_MAP` re-exportado |
| E-7 | A AC12 | ENMIENDA-A2: nota `branch_differs` + texto de consecuencia del header (`RegistryPathBadge.tsx` + test) |
| E-8 | B AC2 | orden de instalación §1 D4; declaración en una línea `const spy = vi.spyOn(fs, "readFileSync")` |
| E-9 | C AC4 | comando de diff §1 D5 (sin `xargs`); `echo "orphan-gate exit=$?"` |
| E-10 | C AC1 | recolección excluye `node_modules` y `dist`; `subprocess.run([sys.executable, script, *files])` |
| E-11 | D | story `REQ-20260903-S7b-D-diff-overrides.md` (escrita en esta fase) + §1 D7/D8, §2.2, §3.2, §4.2 |
| E-12 | E | story `REQ-20260903-S7b-E-render-markdown.md` (escrita en esta fase) + §1 D6/D8; ENMIENDA-E1 |
| E-13 | orden | **B → C → E → A (4a, 4b) → D (4a, 4b)**, secuencial, `make check` entre stories (T6); E antes de A para que el smoke de A vea markdown |

---

## 9. Calibración registrada (R-CONTROL #4 / LL-002 — pares pegados; `grep` = shim ugrep 7.8.4 del harness, patrones ERE válidos también en BSD grep 2.6 `[VERIFICADO \b]`)

### CAL-A — "solo lectura acotada, un solo lector" sobre los ficheros nuevos (A AC8, D; I-A3)

El instrumento de la story A (`grep -nE "writeFile\|mkdir\|rm(\|spawn\|fs\.readFile"`) es
INSTRUMENT-BROKEN: mezcla BRE/ERE y deja un `(` sin cerrar:

```
$ grep -nE "writeFile\|mkdir\|rm(\|spawn\|fs\.readFile" planted.ts
ugrep: error: error at position 46 … mismatched ( )        → exit 2 (roto, ni verde ni rojo)
```

Patrón congelado (llamada anclada — `rm(` a secas dispararía en `confi**rm**(`):

```
P='\b(writeFile|writeFileSync|appendFile|appendFileSync|mkdir|mkdirSync|rm|rmSync|rmdir|rmdirSync|unlink|unlinkSync|rename|renameSync|spawn|spawnSync|execFile|execFileSync|execSync|readFile|readFileSync)\(|child_process'
$ grep -nE "$P" <ficheros nuevos de A y D> | grep -vE '^[^:]+:[0-9]+:\s*(//|\*|/\*)'      # esperado post-4: exit 1 (0 líneas)
```

Tres direcciones (planted.ts = `const x = confirm(1);` · `// mkdir is not used here` · `await fsp.rm(p);`):

```
HIT  llamada plantada:      3:await fsp.rm(p);                                  → exit 0
MISS comentario plantado:   línea 2 (`// mkdir …`) NO aparece                    (filtro de comentarios)
MISS nombre-no-llamada:     `confirm(1)` NO aparece                              (\b + paréntesis)
MISS árbol limpio:          overridesReader.ts → exit 1 (0 líneas)
HIT  control positivo:      writeFirewall.ts → 2 · boundedRead.ts → 1 (readFile()
```

CAL-A3 (sin cuerpo en el listado): `grep -c '"content"\|content:' backend/src/domain/appends.ts backend/src/repositories/appendsReader.ts packages/contracts/src/appends.ts` → esperado 0 por fichero; control positivo `packages/contracts/src/index.ts` (`LayerFileResponse.content`) ≥ 1.
CAL-A4 (sin causalidad): `grep -rniE 'causad|originad|provoc' frontend/src/components/AppendsSection.tsx` → esperado exit 1; control positivo: este freeze `grep -c 'causado por' docs/process/schemas/SCHEMA-FROZEN-REQ-20260903-S7b.md` ≥ 1.
CAL-1 de S7 (token `readFile` en todo `backend/src` fuera de `boundedRead.ts` y tests) sigue vigente: esperado post-4 EXACTAMENTE las 2 líneas de comentario `aylluRepository.ts:4-5` — ningún fichero nuevo escribe el token ni en comentarios.

### CAL-B — gate de diff no colapsa exit 2 (C AC4, I-C1)

```
$ echo -n "" | xargs sh exit2.sh; echo $?     → 0    (macOS xargs no ejecuta con stdin vacío: VERDE FALSO)
$ echo a | xargs sh exit2.sh; echo $?         → 1    (xargs colapsa 2 en 1: N/A leído como huérfano)
$ python3 .claude/project/scripts/orphan-negatives.py $(git diff --name-only HEAD..HEAD -- '*.test.ts' '*.test.tsx'); echo $?
  usage: orphan-negatives.py <test files>
  INSTRUMENT-NO-TARGET: 0 ficheros; esto NO es un arbol limpio     → 2   (MISS correcto: N/A)
```

HIT sobre el árbol de hoy (pre-B) — el gate del árbol que C hereda:

```
$ python3 .claude/project/scripts/orphan-negatives.py $(grep -rlE 'vi\.spyOn\(' backend/src backend/tests frontend/src --include='*.test.ts' --include='*.test.tsx'); echo $?
ORPHAN backend/src/repositories/boundedRead.test.ts target=fs.readFileSync neg=1 pos=0
ORPHAN backend/tests/ayllu-routes.test.ts target=fs.readFileSync neg=1 pos=0
FAIL                                                              → 1   (7 ficheros mirados)
```

Estado limpio esperado post-B: el mismo comando → `clean: …`, exit 0. El pytest AC2 planta
el huérfano en `tmp_path` (HIT interno permanente).

### CAL-D — cota de diff contra el store real (E1, evidencia de forma, no gate)

Ver §1 D7. `structuredPatch` sobre los 5 pares mayores: máx. 16 hunks / 365 líneas /
5,4 ms; 3000 vs 3000 → 6002 líneas / 692 ms; 12000 vs 12000 → 11,4 s. Las cotas
4000/2000 dejan ×4 de margen sobre el vivo y cortan el patológico por debajo de 0,5 s.

### CAL-E — render seguro (E; I-E1..E3)

Salidas ejecutadas en §1 D6. Gate estático adicional para Fase 5:

```
$ grep -rnE 'dangerouslySetInnerHTML|rehype-raw|rehype-stringify|skipHtml' frontend/src   # esperado exit 1
HIT plantado: printf 'x = <div dangerouslySetInnerHTML={{__html: s}} />' > planted.tsx → 1 línea
```

### CAL-F — mecanismo de procedencia contra el store real (E1, evidencia de forma)

Ver §1 D2 (`refs.py`): distribución de guai 7 ambiguos / 1 sin resolver reproducida
independientemente del `grep -ohE` del orquestador; reverse-prefix no aporta; 6 ficheros
con doble forma → ENMIENDA-A1.

---

## 10. Matriz de tests (Fase 2.5 omitida — la carga este freeze)

Baseline a preservar: **741 backend · 273 frontend**, seis gates en 0 `[VERIFICADO INPUT §Línea base]`
(se re-mide en 3.9; `python3 -m pytest tests/kuraka/` pasa a ser un gate más — C AC5).

| Fichero de test | Casos | Cubre |
|---|---:|---|
| `domain/appends.test.ts` | 14 | `isAppendFile` 4 (ok, `README.md`, `x.md`, `a/b.append.md`) · `extractHeadings` 3 (orden, cap 20, `###` fuera) · `extractRefs` 6 (dos formas → 1 ref kind primera, `LL-`, en bloque de código, línea repetida, sin refs, `SCHEMA-FROZEN-REQ-…` cuenta) · `resolveRef` tabla 4 estados con dirnames sintéticos que REPRODUCEN la forma de N3 (1 / 3 / 0 / lesson) · `sortAppends` 1 |
| `repositories/appendsReader.test.ts` | 10 | vivo 2 appends · `path_missing` · `no_agents_dir` · relativo → `unverified` sin `stat` (spy) · EACCES → `unverified` (spy `stat` rejects `{code:"EACCES"}`) · symlink + `README.md` ignorados · > cap → `readable:false` hermanos siguen · 201 → `truncated` · `framework_agent_exists` false con vault sin el agente · `listCycleDirNames` sin `cycles/` → `[]` |
| `services/projectAppends.test.ts` | 3 | NOT_FOUND · `empty:true` · resolución cableada (fixture store con 3 dirs de prefijo) |
| `backend/tests/projectAgents.test.ts` | 9 | appends 200/404/500 · sin `content` (I-A6) · diff 200 divergent · 400 (platform inválido, path vacío) · 403 (`..`, absoluto, symlink fuera) · 404 (platform/fichero inexistente) · ruta absoluta ausente del body (I-D5) |
| `domain/overrideDiff.test.ts` | 6 | hunk simple mapeado · sin diferencias → `[]` · fin sin `\n` · input > cap → `[]` + `truncated` + `structuredPatch` no llamado · output > cap → hunks enteros + `truncated` · orden +/− |
| `repositories/overrideDiffReader.test.ts` | 8 | 5 sentinels de contención · `antigravity` no lee baseline (spy) · `no_baseline` (fichero sin mapeo) · override > cap → `unreadable` |
| `services/overrideDiff.test.ts` | 2 | NOT_FOUND · pass-through |
| `boundedRead.test.ts` (+B) | 1 | gemelo sync |
| `ayllu-routes.test.ts` (+B) | 1 | gemelo 200 tras `expectedRaw` |
| `tests/kuraka/test_orphan_negatives.py` (C) | 3 | árbol limpio · plantado → 1 · sin args → 2 |
| `components/AppendsSection.test.tsx` | 9 | 1 fetch / 0 refetch · 4 chips → 4 `title` · `!framework_agent_exists` · `readable:false` · `<details>` abre → 1 fetch layer-file, cerrado → 0 · 4 estados (`path_missing`, `no_agents_dir`, `unverified`, `truncated`) · 0 botones · nota `branch_differs` con query compartida (patrón `crossTabQuerySharing.test.tsx`) |
| `components/OverridesSection.test.tsx` | 6 | los 6 casos actuales de `AgentsTabContent.test.tsx` MOVIDOS (mismo oráculo) |
| `components/AgentsTabContent.test.tsx` | 3 | jade antes que gold · dos `GovernanceBadge` · ambas queries lazy |
| `components/OverrideDiffView.test.tsx` | 6 | hunks con signos y colores por token · `truncated` · `identical` · `no_baseline` · error · abre → 1 fetch |
| `components/LayerPreview.test.tsx` | 6 (2 cambian, +2) | h1 desde `.md` · `.py` en `<pre>` · `<img onerror>` → 0 img + texto · `javascript:` → href vacío · resto intacto |
| `components/RegistryPathBadge.test.tsx` (±1) | 1 | texto de consecuencia nuevo |
| **Total nuevos** | **~88** | orientativo, no gate |

Regla LL-001 para cada AC negativo (I-A3, I-A4, I-D1..D3, I-E1..E3): sello EC — el
estímulo alcanza el código (spy sobre el mismo default import) y el oráculo no lo calcula
el código bajo prueba; cada `not.toHaveBeenCalled` nace con su gemelo positivo (detector
de C corre sobre el diff al cerrar cada story).

---

## 11. Fase 5.5 — acotada a A, D y E (instrumento por ítem)

| # | Story | Comprobación | Instrumento |
|---|---|---|---|
| S-1 | A | Lectura fuera del vault solo bajo `summary.path` + `LAYER_ROOT_REL` + dirents; `:name` solo comparado | cuerpo `appendsReader.ts` + I-A1 grep |
| S-2 | A | Symlink en `agents/` o en un `.append.md` no lee fuera (dirent symlink excluido) | test I-A2 |
| S-3 | A | Cuerpo por `/layer/file` (SEC1–SEC10 intactos: `git diff layerReader.ts` vacío) | diff |
| S-4 | A/D | CAL-A exit 1; CAL-1 exacto | §9 |
| S-5 | D | `platform` y `path` del request: 400/403/404 según §4.2; symlink fuera del store → 403 | tests I-D1/I-D2 aislados (`vitest -t`) |
| S-6 | D | Ruta absoluta nunca en `res.json` ni en `err.message` echoado | I-D5 + review-check §14 |
| S-7 | D | `not_comparable` no lee el vault | I-D3 |
| S-8 | E | CAL-E exit 1; `MD_COMPONENTS.img` sin `src` en el DOM | §9 + I-E3 |
| S-9 | E | `urlTransform` por defecto no se sobreescribe (`grep -n urlTransform LayerPreview.tsx` → 0) | grep |
| S-10 | todas | `git status --porcelain` = set autorizado (green-gate-reach §1) | listado |

---

## 12. Cobertura R-DERIVA (prompt del orquestador → este freeze; auditada por fila)

| # | Ítem del prompt | Disposición | Dónde / instancia |
|---|---|---|---|
| P-1 | A no construye segundo lector; reparto listado vs cuerpo | INCLUIDO | §1 D1 — instancia `GET …/layer/file?path=agents/final-auditor.append.md` 200/270 líneas (verificado por el orquestador, no repetido) |
| P-2 | Garantía de procedencia: "cita", nunca "causado por"; tres estados | INCLUIDO | §1 D2 (cuatro estados con `not_applicable`), §6 chips, CAL-A4 — instancias guai 7/1 |
| P-3 | Deriva del registry: declarar, no reconciliar (confirmar/mejorar) | INCLUIDO (mejorado) | §1 D3 ENMIENDA-A2 — instancia kuraka-control |
| P-4 | B: trampa `expectedRaw`, orden congelado | INCLUIDO | §1 D4 — cuerpo `ayllu-routes.test.ts:147`, `aylluRepository.ts:163` |
| P-5 | C: dónde corre el detector (contradicción) | INCLUIDO | §1 D5 ambos papeles + comando reescrito (CAL-B) |
| P-6 | E toca `LayerPreview` (tab Project Layer): qué NO se rompe | INCLUIDO | §1 D6 lista + I-E4/I-E5 |
| P-7 | D: forma del contrato (hunks) | INCLUIDO | §2.2 |
| P-8 | D: algoritmo o librería | INCLUIDO | §1 D7 `diff@9` en `domain/` (medido) |
| P-9 | D: cota (caso peor vivo) | INCLUIDO (re-medido: 906 líneas de entrada, 365 de salida) | §1 D7, CAL-D |
| P-10 | D: `not_comparable` / `no_baseline` sin baseline | INCLUIDO | §1 D7 → `hunks: []`, 200, no se lee baseline |
| P-11 | E: `react-markdown` sin HTML crudo; rechazar `dangerouslySetInnerHTML` | INCLUIDO | §1 D6, CAL-E — ejecutado, no asumido |
| P-12 | Medir huella transitiva antes de congelar deps | INCLUIDO | §1 D8 (84 / +18 / +1; +20,7 % del lock) |
| P-13 | Agentes propios FUERA (FU-S7b-1) | INCLUIDO (no reabierto) | I-A2 `isAppendFile`; REQ C7 |
| P-14 | adr-003 sin BD; capas; domain puro | INCLUIDO | §3 (librería pura ≠ I/O), §4, §5 |
| P-15 | Solo lectura: cero write/mkdir/rm/spawn | INCLUIDO | CAL-A |
| P-16 | Toda lectura por `readTextBounded` | INCLUIDO | §4 + CAL-1 |
| P-17 | Contención: guard `isAbsolute` | INCLUIDO | §4.1 + I-A4; D añade pasos 1–5 |
| P-18 | Vacío no es error; bilingüe; WCAG | INCLUIDO | §6, I-A9, signo en texto |
| P-19 | Caps LOC (378/400 → router hermano; 264/300; 359/400) | INCLUIDO | §5 ENMIENDA-R1, ENMIENDA-F1 |
| P-20 | PF-1 resuelto: no arrastrar `--no-cache` | INCLUIDO | §5 última fila; §10 baseline sin `--no-cache` |
| P-21 | Forma: contratos exactos, invariantes con "dónde", ausencia→render, matriz de tests | INCLUIDO | §2, §7, §6, §10 |
| P-22 | CAL doble (violación plantada + árbol) y contra comentario plantado | INCLUIDO | §9 CAL-A tres direcciones; CAL-B; CAL-E |
| P-23 | R-DERIVA auditada | INCLUIDO | esta tabla; filas MECANISMO marcadas en §6 |
| P-24 | R-ESPEJO: REQ actualizado a 5 stories, cuerpo primero | INCLUIDO | REQ §2/§4/§5/§6/§7/§8/§9/§10 editados antes que el encabezado (commit de docs pendiente del orquestador) |
| P-25 | No escribir código, no commit | INCLUIDO | solo `docs/process/` tocado; scratchpad para las corridas |

Conteo: 25 ítems enumerables del prompt (6 decisiones + 4 de D + 2 de E + 1 exclusión + 7 restricciones + 5 de forma) = 25 filas. Auditoría: P-1 depende de instancia viva y la cita (verificada por el orquestador con comando, T9); P-9 corrige la cifra del prompt con la medida de hoy; ninguna fila `INCLUIDO` descansa en un estado sin instancia sin decirlo (MECANISMO en §6).

### 12.1 REQ (I-1..I-14) → stories + freeze

| I-1..I-12 | INCLUIDO en A/B/C (REQ §10.2, sin cambio) + deltas §8 |
| I-13 (D) | INCLUIDO — story D + §1 D7/D8 |
| I-14 (E) | INCLUIDO — story E + §1 D6/D8 |

---

## 13. Regla para el smoke 6.8 (el store y los proyectos mutan)

Antes de abrir el navegador, el orquestador re-mide y sustituye las cifras de la
frase-outcome (11 · 6 · `REQ-20260812-…`) por las del momento:

```
for p in guai-home-marketplace kuraka-control; do r=$(grep -m1 '^path:' $KURAKA_VAULT/projects/$p/registry.md | sed 's/^path: *//'); echo "$p $(ls $r/.claude/project/agents/*.append.md 2>/dev/null | wc -l | tr -d ' ') appends"; done
ls $KURAKA_VAULT/projects/guai-home-marketplace/cycles | grep -c '^REQ-20260812'      # 1 ⇒ resolved sigue siendo instancia viva
curl -s localhost:$BACKEND_PORT/api/projects/guai-home-marketplace/agent-appends | grep -c '"content"'   # 0 (I-A6)
curl -s "localhost:$BACKEND_PORT/api/projects/sie-integraciones/overrides/diff?platform=claude&path=agents/story-refiner.md" | python3 -c 'import sys,json;d=json.load(sys.stdin);print(d["comparison"],len(d["hunks"]),d["truncated"])'
```

Se verifica la ESTRUCTURA (sección jade antes que gold, chips con `title`, cuerpo en
markdown con `<h2>` reales, `<details>` de diff en una fila `divergent` con signos, ruta
muerta, `no_agents_dir`, nota de rama) — los números son los del momento de escribir.

## Confidence: HIGH
