# SCHEMA-FROZEN — REQ-20260901-S7 (pestaña Agentes · SEC-3 · deriva del registry)

**FROZEN AT 2026-09-02T12:00:00Z — NO CHANGES DURING IMPLEMENTATION**

> **ENMIENDA Fase 7 (2026-09-02, final-auditor, R-ESPEJO: cuerpo corregido primero, este
> encabezado al final).** Re-apertura acotada de Fase 3 a tres correcciones FACTUALES ya
> probadas por el código entregado (checkpoint `defectos_del_freeze_para_fase_7`):
> **d1** §10 `domain/overrides.test.ts` 17 → 23 (desglose real, `grep -cE '^\s*(it|test)\(' = 23`);
> **d2** §5.3 `overridesReader.ts` plan ≤ 200 → cap duro ≤ 400 con el real anotado (272);
> **d3** §3 `import { promises as fsp }` → `import fsp from "node:fs/promises"` (default),
> la desviación que cegó al espía del test (Fase 5 F#2). Ningún contrato, tipo, orden
> total ni instrumento CAL cambia.

Congelado por `architect-reviewer` (Fase 3) sobre el REQ §4–§6, las stories A/B/C y
**corridas empíricas de este run** (E1): el mecanismo de comparación se EJECUTÓ sobre
los 7 stores `claude` vivos (32 ficheros: **16 `divergent` · 16 `no_baseline` · 0
`identical` · 0 sin mapear**), la regex de `snapshot` sobre los 9 `MANIFEST.md` (9/9),
el parser de `.git/HEAD` sobre las 11 rutas registradas con git (11/11 `ref: refs/heads/`)
y los 4 instrumentos que este freeze pinea corrieron en las dos direcciones (§9).

**Regla vinculante de este ciclo (digest §CORRECCION, confirmada hoy):** el store
MUTÓ OTRA VEZ durante la Fase 3 — `petsuite/overrides/antigravity/MANIFEST.md` ya
dice `snapshot: 2026-09-02`. Ninguna cifra viva del store (conteos, fechas, nombres
de fichero) entra a un AC, a un `expect()` ni a este freeze como oráculo. Se congela lo
ESTRUCTURAL. Las instancias vivas se citan como evidencia de que un estado existe,
nunca como valor esperado. El smoke 6.8 **re-mide** antes de abrir el navegador (§13).

Fuente de evidencia: comandos de este run (scratchpad `compare.txt`) + REQ
`[VERIFICADO]` + digest. Toda cita sin marca la reprodujo este agente.

---

## 1. Las cinco decisiones (pedidas por el orquestador)

### D1 — Máquina de estados de `comparison` (Story A): correcta con dos enmiendas

Los 5 estados se conservan. **Criterio de comparabilidad congelado: `platform ===
"claude"`.** Justificación con cuerpo abierto:

- El mount `claude` es copia byte-idéntica del vault (`CLAUDE.md` del vault
  §"Agent frontmatter contract": *"Claude mounts stay byte-identical to the vault —
  required by the override subsystem's byte comparison"*; `kuraka-mount.copy_file`).
  Para `claude`, `sha256(override) vs sha256(vault)` es exactamente la comparación que
  hace `detect_overrides`, así que la vista dice lo mismo que el framework.
- Para cualquier otra plataforma el baseline es un RENDER
  (`kuraka_common.render_for_platform(text, platform, vault)`, `:370`;
  `render_vault_content`, `:440`) que subtrae frontmatter Claude-only, re-expande
  bloques de disciplina y proyecta rutas. Hashear contra el fichero del vault daría
  `divergent` en el 100% de los casos (instancias vivas: camisassis 64 + petsuite 3,
  ambas `antigravity`). **Rechazado** portar el render a TS: dos implementaciones del
  mismo render divergen, y el hash real del baseline del mount vive en
  `.kuraka-mount-manifest.json` del PROYECTO (fuera del vault → S7b).
- Por eso `not_comparable` no es una carencia: es la única respuesta verdadera con los
  datos que hay en el vault. Cuando S7b lea el manifest del mount, este estado se
  refina sin cambiar el enum.

**Enmienda D1.a — `not_comparable` corta ANTES de leer el baseline.** Solo `stat`
para `baseline_exists`; `baseline_lines: null`. Un Δ de líneas contra un fichero que
no es el baseline real sería dato falso en pantalla.

**Enmienda D1.b — `unreadable` también cubre el baseline.** Si el override se lee
pero el baseline (existente) falla al leerse (EACCES, `FileTooLargeError`) →
`unreadable` con `hash/size_bytes/lines` del override presentes y
`baseline_lines: null`. La story solo contemplaba el override ilegible.

**Función total (orden de evaluación congelado, LL-004):**

```
compareOverride(input):
  1. override_read_failed            → unreadable
  2. baseline_rel_path === null
     || baseline_exists === false    → no_baseline
  3. platform !== "claude"           → not_comparable      (no se lee el baseline)
  4. baseline_read_failed            → unreadable
  5. hash === baselineHash           → identical
  6. otherwise                       → divergent
```

Semántica de `identical` (0 instancias vivas hoy = MECANISMO): el vault actual ya
coincide con el override → el override es REDUNDANTE (bloquea mejoras futuras sin
aportar nada). La UI lo dice (§6).

### D2 — SEC-3 (Story B): 1 MiB, error tipado, nunca truncado, tres clases de sitio

- `MAX_READ_BYTES = 1_048_576`. `layerReader.ts:33` pasa a
  `export const LAYER_FILE_MAX_BYTES = MAX_READ_BYTES;` (import desde `boundedRead`).
- **El helper escribe la línea de stderr al lanzar** (`[boundedRead] too large:
  <abs> (<size> B > <max> B)`): un solo sitio, imposible de olvidar por consumidor.
- **`layerReader` CONSERVA `200 + too_large: true`** (contrato S4 congelado, SEC6):
  su propio `stat` de Step 6 sigue siendo el gate; la línea `:370` pasa a
  `readBufferBounded(realTarget)`. Un `FileTooLargeError` ahí solo puede venir de una
  carrera (fichero crece entre los dos `stat`) y se propaga como error inesperado →
  500 por el handler existente. **No es incoherencia**: dos endpoints, dos contratos,
  ambos sin truncado; Fase 5 no lo reporta.
- Comportamiento por clase de sitio: §3.

### D3 — Story C: estados, ubicación, invariante

- Estados: `ok | missing | not_directory | branch_differs | unverified`. Se añade
  `exists: boolean | null` (null = `stat` falló por algo distinto de ENOENT/ENOTDIR,
  p. ej. EACCES) para que un permiso denegado NUNCA se renderice como "la ruta no
  existe" (falso `missing`). Instancias vivas por estado: `ok` adela (HEAD `main` =
  `last_branch: main`); `missing` los 6 `/private/tmp/kuraka-*`; `branch_differs`
  kuraka-control; `unverified` chattubd/cuadrante/cymsso/sie-v2/sisgovari/
  wacertificadonodeudor (existen sin `.git`); `not_directory` MECANISMO.
- **`(no-git)` es un centinela del framework** (`kuraka_common.py:118` devuelve el
  literal cuando el proyecto no tiene git; vivo en 4 `backup.yaml`). El dominio lo
  normaliza a `null` → `unverified`. Sin esto, petsuite renderizaría
  "copia en rama fix/contraste-modo-oscuro · último respaldo desde (no-git)".
- **Ubicación: `DetailHeader`, no el tab Agentes — CONFIRMADO.** La consecuencia
  afecta a los tabs Config y Project Layer (leen la ruta registrada); el tab Agentes
  lee el store del vault, donde la deriva no aplica. Un aviso dentro de Agentes
  avisaría donde no hace falta y callaría donde sí.
- Invariante: la app NUNCA reescribe el registry (§7 I-C1); `registered_path` que se
  echoa es `ProjectSummary.path`, ya público desde S1.

### D4 — Umbral de snapshot antiguo: **14 días, confirmado**

El snapshot se refresca en CADA mount (`mount-kuraka` pre-flight `--overrides-only`)
y en cada Phase 7. Distribución viva: 8/9 stores ≤ 1 día, sie-v2 27 días. 14 días =
"dos semanas sin montar": exactamente el caso en que la vista puede no reflejar el
ajuste actual. Política de UI, no dato del vault: `STALE_SNAPSHOT_DAYS = 14`
exportado de `lib/overrideStats.ts`; el texto del badge NOMBRA el umbral.
`daysSince`: fecha `YYYY-MM-DD` parseada como UTC 00:00, `floor((now − d)/86 400 000)`;
negativo (reloj) → `0`, sin warning.

### D5 — Fase 5.5 acotada a B y C: qué verifica (§11)

No decorativa: 6 comprobaciones para B y 6 para C, cada una con instrumento.

---

## 2. Contratos zod (exactos)

### 2.1 `packages/contracts/src/overrides.ts` (NUEVO, ~45 LOC)

```ts
import { z } from "zod";

/** App-owned: el walk SOLO entra en estos tres dirs (D-A5, LL-004). */
export const OverrideCategory = z.enum(["agents", "skills", "commands"]);
export type OverrideCategory = z.infer<typeof OverrideCategory>;

/** Función total sobre el override (orden §1 D1). */
export const OverrideComparison = z.enum([
  "identical", "divergent", "no_baseline", "not_comparable", "unreadable",
]);
export type OverrideComparison = z.infer<typeof OverrideComparison>;

export const OverrideEntry = z.object({
  category: OverrideCategory,
  rel_path: z.string(),                    // POSIX, relativo a <plataforma>/ (p.ej. "skills/x/SKILL.md")
  name: z.string(),                        // <n> si mapea (AC4); rel_path sin categoría si no
  hash: z.string().nullable(),             // sha256 hex[0:12] del fichero almacenado; null ⇔ unreadable
  size_bytes: z.number().int().nullable(), // null ⇔ unreadable
  lines: z.number().int().nullable(),      // null ⇔ unreadable
  baseline_rel_path: z.string().nullable(),// relativo al vault; null ⇔ no mapea (D-A2)
  baseline_exists: z.boolean(),            // stat; false si baseline_rel_path === null
  baseline_lines: z.number().int().nullable(), // null si not_comparable | no_baseline | unreadable
  comparison: OverrideComparison,
});
export type OverrideEntry = z.infer<typeof OverrideEntry>;

export const OverridePlatform = z.object({
  platform: z.string(),                    // dirname externo (LL-008), NO enum
  snapshot: z.string().nullable(),         // verbatim "YYYY-MM-DD" del MANIFEST; null sin MANIFEST/sin match
  entries: z.array(OverrideEntry),
  truncated: z.boolean(),                  // [ENMIENDA-1] true si MAX_OVERRIDE_ENTRIES o profundidad > 3 omitió ficheros
});
export type OverridePlatform = z.infer<typeof OverridePlatform>;

export const ProjectOverridesResponse = z.object({
  name: z.string(),
  platforms: z.array(OverridePlatform),    // orden alfabético por platform
  empty: z.boolean(),                      // ⇔ Σ entries === 0
});
export type ProjectOverridesResponse = z.infer<typeof ProjectOverridesResponse>;
```

**[ENMIENDA-1]** `truncated` no estaba en la story. Sin él, un store con > 500 ficheros
o con profundidad > 3 ocultaría filas en silencio — la vista mentiría por omisión
(misma clase que `LayerTreeResponse.truncated`, S4). MECANISMO: 0 instancias vivas
(máximo vivo: 64 ficheros, profundidad 3).

### 2.2 `packages/contracts/src/registryPath.ts` (NUEVO, ~30 LOC)

```ts
import { z } from "zod";

export const RegistryPathStatus = z.enum([
  "ok", "missing", "not_directory", "branch_differs", "unverified",
]);
export type RegistryPathStatus = z.infer<typeof RegistryPathStatus>;

export const RegistryPathCheck = z.object({
  name: z.string(),
  registered_path: z.string(),             // = ProjectSummary.path (ya público, S1)
  exists: z.boolean().nullable(),          // [ENMIENDA-2] null ⇔ stat falló por ≠ ENOENT/ENOTDIR
  is_directory: z.boolean().nullable(),    // null ⇔ !exists
  head_branch: z.string().nullable(),      // parseGitHead; null ⇔ detached | gitfile | ausente | ilegible
  last_backup_branch: z.string().nullable(),// backup.yaml.last_branch; null ⇔ ausente | no-string | "(no-git)"
  last_backup: z.string().nullable(),      // backup.yaml.last_backup verbatim
  last_mount: z.string().nullable(),       // ProjectSummary.last_mount
  status: RegistryPathStatus,
});
export type RegistryPathCheck = z.infer<typeof RegistryPathCheck>;
```

### 2.3 `packages/contracts/src/index.ts` (352 → ~356 LOC)

```ts
export const ERROR_CODE = {
  NOT_FOUND: "NOT_FOUND",
  BAD_REQUEST: "BAD_REQUEST",
  VAULT_UNREADABLE: "VAULT_UNREADABLE",
  FILE_TOO_LARGE: "FILE_TOO_LARGE",        // S7-B
} as const;
// ---- S7 ----
export * from "./overrides.js";
export * from "./registryPath.js";
```

Envelope de `FILE_TOO_LARGE`: `{ error: { code, message, detail: { size_bytes, max_bytes } } }`.
**Sin ruta absoluta en `detail`** (familia SEC5): la ruta va SOLO a stderr.

---

## 3. `backend/src/repositories/boundedRead.ts` — API y comportamiento por clase

```ts
import fs from "node:fs";                  // default import (pin F-2, aylluRepository.ts:3-6)
import fsp from "node:fs/promises";        // DEFAULT import (ENMIENDA F7-d3): el test espía sobre ESTE objeto; un namespace `* as fsp` deja al espía ciego (Fase 5 F#2)

export const MAX_READ_BYTES = 1_048_576;

export class FileTooLargeError extends Error {
  readonly size_bytes: number; readonly max_bytes: number;
}
/** stat.isFile() === false (dir, FIFO, socket, device). code = "ENOTREGULAR". */
export class NotRegularFileError extends Error { readonly code = "ENOTREGULAR"; }

export async function readBufferBounded(absPath: string): Promise<Buffer>; // primitiva
export async function readTextBounded(absPath: string): Promise<string>;   // = buffer.toString("utf8")
export function readTextBoundedSync(absPath: string): string;
```

Algoritmo (idéntico en las tres): `stat` → `!isFile()` ⇒ `NotRegularFileError` →
`size > MAX_READ_BYTES` ⇒ stderr + `FileTooLargeError` (**`readFile` nunca se llama**)
→ `readFile`. ENOENT/EACCES/EISDIR se propagan tal cual (AC3). Cero `slice`/`subarray`/
`highWaterMark`.

**[ENMIENDA-3] `readBufferBounded`** es necesaria: `layerReader.ts:371` muestrea
`buf.subarray(0, 8192)` en BYTES para detectar NUL; una variante solo-string cambiaría
la semántica (8192 chars ≠ 8192 bytes). **[ENMIENDA-4] `NotRegularFileError`**: un
FIFO plantado en `.git/HEAD` o en el store haría que `readFile` BLOQUEE el proceso;
`stat.isFile()` cuesta 1 línea y cierra la clase (Story C toca fuera del vault).

| Sitio (`file:line` hoy) | Clase | Al exceder (congelado) |
|---|---|---|
| `aylluRepository.ts:68` (`readRawFile` → doc de command), `:158` (`readDoc`) | documento único | error propaga → `routes/ayllu.ts` mapea `FileTooLargeError` → `500 FILE_TOO_LARGE` **ANTES** del catch-all `VAULT_UNREADABLE` (`ayllu.ts:71-76`, FIX 5 colapsa todo en 500 — el `instanceof` nuevo va primero) |
| `aylluRepository.ts:94` (`SUITE-VERSION`) | por elemento | ya hace `catch → ""` (freeze S9 2.1); sin cambio de contrato; stderr del helper |
| `cyclesReader.ts:68,85,97` | por elemento | `meta`/`retro`/`telemetry` del ciclo → `null`/skip como hoy; el resto del ciclo intacto |
| `projectRegistry.ts:65,138` | por elemento | proyecto omitido como hoy (`[projectRegistry] skipped …`) + stderr del helper |
| `triageReader.ts:56` | por elemento | card omitida como hoy |
| `projectReader.ts:49,84,108` | por elemento | `lock`/`config`/`init.py` → `null` como hoy |
| `triageActions.ts:94,109` | read-after-write | propaga como hoy (el card lo acaba de escribir el firewall; > 1 MiB es imposible salvo corrupción → 500 existente) |
| `layerReader.ts:370` | contrato S4 | `200 + too_large` por su Step 6; carrera → 500 (D2) |

Conteo real de sitios: **15 líneas de código + 2 comentarios = 17 líneas** (§9 CAL-1).
La story dice "17 código + 2 comentarios": error de conteo, sin efecto en el gate
(el gate es el output post-B, no el conteo pre-B).

---

## 4. Dominio puro (sin fs/spawn/env) — firmas congeladas

### 4.1 `backend/src/domain/overrides.ts`

```ts
baselineRelPath(category, rel_path): string | null
  // agents/<n>.md → "agents/<n>.md"; commands/<n>.md → "commands/<n>.md";
  // skills/<n>/SKILL.md | skills/<n>.md → "skills/<n>.md"; cualquier otro → null.
  // <n> = sin "/" (profundidad 1) — espejo de kuraka_common._skill_dir_canonical:609-616
  // (cat == "skills" && name == "SKILL.md" && len(parts) == 2).
displayName(category, rel_path): string          // <n> si mapea; rel_path si no
compareOverride(i: { platform; overrideRead: "ok"|"failed"; hash; baselineRelPath;
                     baselineExists; baselineRead: "ok"|"failed"|"skipped"; baselineHash })
  : OverrideComparison                            // función TOTAL, orden §1 D1
parseSnapshot(manifestText: string | null): string | null
  // /^snapshot:\s*(\d{4}-\d{2}-\d{2})\s*$/m — primera coincidencia; nunca yaml.parse
countLines(text: string): number                  // "" → 0; nº de "\n" + (1 si no termina en "\n")
sortEntries(entries): OverrideEntry[]             // categoría agents→skills→commands, luego rel_path asc
```

### 4.2 `backend/src/domain/registryPath.ts`

```ts
parseGitHead(raw: string | null): string | null
  // primera línea, trim; /^ref:\s*refs\/heads\/(\S+)$/ → grupo; grupo.length > 255 → null;
  // "<40 hex>" (detached), "gitdir: …" (gitfile leído por error), vacío → null
parseLastBranch(v: unknown): string | null
  // typeof v === "string" && v.trim() !== "" && v !== "(no-git)" ? v : null   (kuraka_common.py:118)
classifyRegistryPath(c: { exists; is_directory; head_branch; last_backup_branch }): RegistryPathStatus
  // 1. exists === false        → missing
  // 2. exists === null         → unverified
  // 3. is_directory === false  → not_directory
  // 4. head null || last null  → unverified
  // 5. head === last           → ok
  // 6. otherwise               → branch_differs
```

---

## 5. Lectores (fs) y superficie por fichero — LOC en el freeze (E6)

### 5.1 `repositories/overridesReader.ts` — walk congelado

```
root = <projectDir>/overrides                      (projectDir = findProjectDirByName, I-1)
readdir(root) → dirents.filter(isDirectory) → plataformas (sort asc)   [ENOENT → []]
por plataforma: MANIFEST.md → readTextBounded → parseSnapshot (fallo → null)
  por cat in ["agents","skills","commands"] (solo estos; readdir del cat; ENOENT → skip)
    walk recursivo: isDirectory → desciende (profundidad ≤ 3 bajo cat); isFile → entry;
    symlink (ni isFile ni isDirectory) → ignorado; profundidad > 3 → truncated=true + stderr
    entries ≥ MAX_OVERRIDE_ENTRIES (500) → truncated=true + stderr, se corta
  por entry: readBufferBounded(override) → hash sha256[0:12], size, lines  (fallo → unreadable)
             baseline: stat(<vault>/<baseline_rel_path>) → exists (isFile);
             si platform === "claude" && exists → readTextBounded(baseline) → hash, lines
readdir(<plataforma>) falla → plataforma omitida + stderr (AC9)
```

Paths compuestos SOLO con `projectDir` + nombres de `readdir` (invariante I-1 de
`projectRegistry.ts:98-101`); `:name` jamás entra en un path. `platform` es un dirname
devuelto por `readdir`: se usa como texto y como key de React, nunca se interpola en
otra cosa que `path.join(root, dirent.name)`.

### 5.2 `repositories/registryPathProbe.ts`

```
p = summary.path (frontmatter del registry; NUNCA del request)
stat(p): ok → exists=true, is_directory=stat.isDirectory()
         ENOENT|ENOTDIR → exists=false, is_directory=null
         otro → exists=null, is_directory=null + stderr
si is_directory: readTextBounded(path.join(p, ".git", "HEAD")) → parseGitHead
                 (cualquier error, incl. ENOTDIR por .git-fichero de worktree, FileTooLargeError,
                  NotRegularFileError → head_branch=null; nada se propaga)
backup.yaml: readTextBounded(<projectDir>/backup.yaml) → yaml.parse (default) →
             parseLastBranch(last_branch), last_backup string|null; ausente/malformado → null,null
```

El contenido crudo de `.git/HEAD` **nunca** sale del probe: solo el grupo de la regex.

### 5.3 LOC — cada fichero ALTERADO (cap backend 400 / frontend 300)

| Fichero | Hoy | Δ estimado | Tras | Plan |
|---|---:|---:|---:|---|
| `routes/projects.ts` | 297 | **+110 con el patrón actual (55/ruta) = 407 → SOBRE CAP** | ~345 | **[ENMIENDA-5]** helper nuevo en el mismo fichero: `withRegisteredProject(name, res, load: () => Promise<T \| "NOT_FOUND">)` — guard de `:name` (`:57-71`) + 404 + mapa `VaultUnreadableError` + rethrow, ~30 LOC. Las 2 rutas nuevas lo usan (~8 LOC cada una). **Las 5 rutas existentes NO se tocan** (scope-check Fase 5: diff = helper + 2 rutas) |
| `repositories/layerReader.ts` | 393 | +1 import, `:33` in place, `:370` 1↔1 | 394 | sin extracción; **prohibido** añadir try/catch en `:370` (D2: la carrera propaga) |
| `packages/contracts/src/index.ts` | 352 | +4 | 356 | — |
| `services/triageActions.ts` | 327 | +2 | 329 | — |
| `repositories/aylluRepository.ts` | 159 | ±2 | 161 | — |
| `routes/ayllu.ts` | 81 | +9 | 90 | rama `instanceof FileTooLargeError` antes del catch-all |
| `routes/ProjectDetailShell.tsx` | 249 | −20 (INERT) +6 | ~235 | — |
| `components/AgentsTabContent.tsx` | nuevo | — | ≤ 300 | 3 componentes en el fichero: contenedor + `OverridePlatformSection` + `OverrideRow`, cada render ≤ 120 |
| `components/RegistryPathBadge.tsx` | nuevo | — | ≤ 100 | display-map exportado (LL-009) |
| `repositories/overridesReader.ts` | nuevo | — | ≤ 400 (cap duro; ENMIENDA F7-d2: el plan ≤ 200 no se cumplió — 266 tras 4a, 272 tras el fix-run, `wc -l`; funciones ≤ 44 vs cap 50) | `walkCategory` (recursión) y `buildEntry` separadas, ≤ 50 cada una |

---

## 6. UI ante cada ausencia (español primero · EN como subtítulo/aria)

| Situación | Dónde | Texto ES | Texto EN | Instancia |
|---|---|---|---|---|
| Sin `overrides/` o vacío | tab Agentes | "Este proyecto no tiene overrides" + "Se capturan al montar (`kuraka-mount.py`) y al cerrar Phase 7" | "This project has no overrides" | `projects/kuraka-control/overrides/` (vacío) |
| Plataforma sin MANIFEST | cabecera sección | "sin fecha de snapshot" | "no snapshot date" | MECANISMO (9/9 tienen MANIFEST) |
| Snapshot > 14 días | badge `warning` en cabecera | "snapshot antiguo (más de 14 días)" | "stale snapshot (over 14 days)" | sie-v2 (`2026-08-06`) |
| `identical` | badge `jade` | "idéntico al baseline actual — override redundante" | "identical to current baseline — redundant" | MECANISMO (0/32) |
| `divergent` | badge `accent` | "diverge del baseline actual" | "differs from current baseline" | 16 vivos en claude (p.ej. sie-integraciones `agents/jira-ticket-sync.md`) |
| `no_baseline` | badge `muted` | "sin baseline (custom)" | "no baseline (custom)" | 16 vivos (p.ej. sie-integraciones `skills/case-debug/SKILL.md`) |
| `not_comparable` | badge `neutral` | "no comparable (render de plataforma)" | "not comparable (platform render)" | camisassis/petsuite (`antigravity`) |
| `unreadable` | badge `warning` | "ilegible (no se pudo comparar)" | "unreadable (could not compare)" | MECANISMO |
| `truncated` | aviso bajo la sección | "Listado incompleto: se omitieron ficheros por tamaño del store" | "Incomplete list: files omitted (store size cap)" | MECANISMO |
| Δ líneas | fila | `Δ +N / −N líneas` solo si `lines` y `baseline_lines` no-null | — | claude divergent |
| Error de fetch | tab | `ErrorPanel` existente | — | — |
| Registry `ok` | badge `jade` (header) | "ruta verificada" | "path verified" | adela |
| `missing` | badge `warning` | "la ruta registrada no existe en disco" | "registered path does not exist on disk" | `/private/tmp/kuraka-*` |
| `not_directory` | badge `warning` | "la ruta registrada no es un directorio" | "registered path is not a directory" | MECANISMO |
| `branch_differs` | badge `accent` | "copia en rama X · último respaldo desde Y" | "copy on branch X · last backup from Y" | kuraka-control |
| `unverified` | badge `muted` | "ruta sin verificar" | "path unverified" | sie-v2 y 5 más (sin `.git`) |
| Consecuencia (title + texto al foco) | header | "Los tabs Config y Project Layer leen esta ruta; si no es la copia real, lo que muestran está desfasado" | "Config and Project Layer tabs read this path; if it is not the real copy, what they show is stale" | — |
| Consecuencia del override | cabecera tab | "Un override es una copia entera del fichero: mientras exista, no recibe mejoras del framework" | "An override is a full copy: while it exists, the file receives no framework updates" | — |

---

## 7. Invariantes / tabla de ataque (columna "dónde")

| # | Invariante / ataque | Dónde se hace cumplir | Cómo se verifica |
|---|---|---|---|
| I-B1 | Un solo lector: ningún `readFile*` fuera de `boundedRead.ts` | gate CAL-1 (§9) | grep post-B = exactamente las 2 líneas de comentario `aylluRepository.ts:4-5` |
| I-B2 | `readFile` nunca se invoca sobre un fichero > cap | `boundedRead.ts` (stat primero) | test: fichero `MAX+1` → throw; spy `readFile` 0 llamadas |
| I-B3 | Nunca truncado | `boundedRead.ts` | CAL-3 (§9) |
| I-B4 | FIFO/dir/socket no bloquea ni se lee | `boundedRead.ts` `isFile()` | test con `mkfifo` (skip si no POSIX) → `NotRegularFileError` en < 1 s |
| I-B5 | `FILE_TOO_LARGE` sin ruta absoluta en el body | `routes/ayllu.ts` | supertest: `detail` tiene solo `size_bytes`, `max_bytes` |
| I-B6 | `layerReader` conserva S4 `too_large` | `layerReader.ts:358-368` intacto | suite SEC6 verde sin cambiar aserciones |
| I-A1 | `:name` nunca entra en un path | `services/projectOverrides.ts` → `findProjectDirByName` | grep `name` en `overridesReader.ts` → 0 usos en `path.join` |
| I-A2 | Symlinks del store excluidos | `overridesReader.ts` walk (`isFile`/`isDirectory`) | test symlink plantado → 0 filas, sin throw |
| I-A3 | `not_comparable` no lee el baseline | `overridesReader.ts` (`platform === "claude"` gate) | test: fixture `antigravity` con spy en `readTextBounded` → 0 lecturas del vault |
| I-A4 | Sin omisión silenciosa | `truncated` + stderr | test: 501 ficheros → `truncated: true`, 500 filas |
| I-A5 | Cero acciones (adr-007) | `AgentsTabContent.tsx` | RTL: `queryAllByRole("button")` = 0 |
| I-A6 | Ninguna cifra viva en tests | todos los `*.test.*` de A/C | Fase 5: grep de `sie-integraciones\|camisassis\|2026-09-0` en tests nuevos → 0 |
| I-C1 | La app NUNCA reescribe el registry ni nada | 4 ficheros nuevos de C | CAL-2 (§9): 0 hits; control positivo `writeFirewall.ts` = 3 |
| I-C2 | Ruta viene del frontmatter, no del request | `services/projectRegistryPath.ts` | test: `:name` con `..` → 404 sin `stat` (spy) |
| I-C3 | Contenido crudo de `.git/HEAD` nunca en la respuesta | `registryPathProbe.ts` → `parseGitHead` | test: HEAD con basura de 1000 chars → `head_branch: null` |
| I-C4 | EACCES no es `missing` | `classifyRegistryPath` paso 2 | test de tabla |
| I-C5 | `(no-git)` no es una rama | `parseLastBranch` | test con yaml verbatim de petsuite |
| I-C6 | `ProjectDetail` intacto | Fase 5 | `git diff` vacío en `projectDetail.ts` + test |
| I-U1 | Fecha del vault se muestra verbatim; `new Date()` solo para `daysSince` | `lib/overrideStats.ts` | test con reloj fijo (`vi.setSystemTime`) |

---

## 8. Deltas vinculantes sobre las stories (Fase 4 implementa story + esto; el freeze gana)

| # | Story | Delta |
|---|---|---|
| E-1 | A AC2 | `OverridePlatform.truncated: boolean` (§2.1) |
| E-2 | A AC5 | orden total §1 D1; `unreadable` también por baseline ilegible; `not_comparable` sin leer baseline (`baseline_lines: null`) |
| E-3 | A AC3 | profundidad > 3 o ≥ 500 entries → `truncated: true` + stderr (no omisión silenciosa) |
| E-4 | A AC12 | textos de badge de §6 (incluye "redundante" en `identical` y "no se pudo comparar" en `unreadable`); badge de snapshot antiguo nombra los 14 días |
| E-5 | B AC1 | añade `readBufferBounded` (primitiva) y `NotRegularFileError`; stderr lo escribe el helper |
| E-6 | B AC4 | conteo: 15 código + 2 comentarios; gate = output post-B exacto (§9 CAL-1) |
| E-7 | B AC5 | `FileTooLargeError` se mapea ANTES del catch-all de `ayllu.ts:71`; `detail` sin ruta |
| E-8 | B AC8 | `layerReader.ts:370` → `readBufferBounded`, sin try/catch nuevo (carrera → 500) |
| E-9 | C AC2/AC3 | `exists: boolean \| null`; stat error ≠ ENOENT/ENOTDIR → `exists: null` → `unverified` |
| E-10 | C AC5 | `parseLastBranch`: `(no-git)` y no-string → `null` |
| E-11 | C AC6 | precedencia de 6 pasos (§4.2) |
| E-12 | C AC9 | instrumento sustituido por CAL-2 (el original dispara en comentarios) |
| E-13 | A/C routes | `withRegisteredProject` helper (§5.3, ENMIENDA-5); rutas existentes intactas |
| E-14 | A AC11 | `daysSince` UTC, negativo → 0 |

---

## 9. Calibración registrada (R-CONTROL #4 / LL-002 — pares HIT/MISS pegados)

### CAL-1 — gate "un solo lector" (B AC4, I-B1)

```
$ grep -rn "readFile" backend/src --include='*.ts' | grep -v '\.test\.ts' | grep -v boundedRead.ts
```
Árbol HOY (pre-B, estado real — 17 líneas = 15 código + 2 comentarios):
```
cyclesReader.ts:68,85,97 · layerReader.ts:370 · projectRegistry.ts:65,138 · triageReader.ts:56
aylluRepository.ts:4,5 (comentarios) · aylluRepository.ts:68,94,158 · projectReader.ts:49,84,108
triageActions.ts:94,109                                           → exit 0, 17 líneas
```
Plantado (`scratchpad/planted-read.ts`, `const c = await fs.readFile(p, "utf-8");`):
```
planted-read.ts:1:const c = await fs.readFile(p, "utf-8");        → exit 0 (HIT)
```
**Estado limpio esperado post-B (el gate):** exit 0 con EXACTAMENTE estas 2 líneas y
ninguna más:
```
backend/src/repositories/aylluRepository.ts:4: * (F-2, PINNED): a named import (`import { readFileSync }`) would make
backend/src/repositories/aylluRepository.ts:5: * `vi.spyOn(fs, "readFileSync")` silently fail to intercept in tests.
```
Control positivo post-B: `grep -c "readFile" backend/src/repositories/boundedRead.ts` ≥ 2.
Nota para Fase 4: el gate es por línea — **ningún fichero nuevo escribe el token
`readFile` ni en comentarios** (LL-001, trampa inversa).

### CAL-2 — "nada escribe / nada spawnea" (C AC9, I-C1) — instrumento SUSTITUIDO

El patrón de la story (`writeFile\|mkdir\|rm(\|spawn`) dispara en comentarios:
`layerReader.ts:19 "SEC7: Zero fs.writeFile / fs.mkdir / fs.rm / spawn"`, `triageActions.ts:14,275`
(141 matches en 14 ficheros sobre el backend actual). Los ficheros nuevos llevarán la
cabecera de estilo de la casa ("no writes, no spawns") → gate muerto por falso positivo.

Patrón congelado (anclado a llamada + import de `child_process`; `exec(` a secas
excluido porque `RegExp.exec(` vive en 5 sitios legítimos):
```
P='\b(writeFile|writeFileSync|appendFile|appendFileSync|mkdir|mkdirSync|rm|rmSync|rmdir|rmdirSync|unlink|unlinkSync|rename|renameSync|spawn|spawnSync|execFile|execFileSync|execSync)\(|child_process'
$ grep -nE "$P" backend/src/{domain/registryPath,repositories/registryPathProbe,services/projectRegistryPath}.ts \
    frontend/src/components/RegistryPathBadge.tsx          # esperado post-C: exit 1 (0 líneas)
```
HIT — control positivo sobre el writer legítimo:
```
$ grep -cE "$P" backend/src/repositories/writeFirewall.ts   → 3   (:160 writeFile, :161 rename, :164 rm)
```
HIT — plantados:
```
planted-write.ts:3:export function bad(p: string) { fs.writeFileSync(p, "x"); }   → exit 0
planted-spawn.ts (import child_process + spawn("ls",[…]))                        → 2 hits
```
MISS — árbol actual sin firewall ni tests (prueba que no dispara en comentarios ni en `.exec(`):
```
$ grep -rnE "$P" backend/src --include='*.ts' | grep -v '\.test\.ts' | grep -v writeFirewall.ts   → exit 1 (0 líneas)
```
Extensión: el mismo `P` corre también sobre los ficheros nuevos de A (`overridesReader.ts`,
`projectOverrides.ts`, `domain/overrides.ts`) — esperado exit 1.

### CAL-3 — "nunca truncado" (B AC7, I-B3)

```
$ grep -nE 'slice\(|subarray\(|highWaterMark' backend/src/repositories/boundedRead.ts   # esperado post-B: exit 1
```
Control positivo (muestreo legítimo post-lectura de un fichero YA dentro del cap):
```
$ grep -nE 'slice\(|subarray\(|highWaterMark' backend/src/repositories/layerReader.ts
371:  const sample = buf.subarray(0, BINARY_SAMPLE_BYTES);                            → exit 0
```
Estado hoy sobre el target: `boundedRead.ts` no existe → exit 2 (INSTRUMENT-ABSENT, no
verde). Se re-corre post-B: exit 1 o BLOCKER.

### CAL-4 — parsers contra el vault real (E1, no gates: evidencia de forma)

```
snapshot: grep -lE '^snapshot:[[:space:]]*[0-9]{4}-[0-9]{2}-[0-9]{2}[[:space:]]*$' projects/*/overrides/*/MANIFEST.md | wc -l → 9 (de 9)
HEAD:     11/11 rutas registradas con .git → "ref: refs/heads/<b>" (ramas con "/" incluidas; 0 detached, 0 gitfile vivos)
last_branch: 19 backup.yaml → strings; 4 con el centinela "(no-git)"; 0 números/booleans
mecanismo D-A2+D1 sobre 32 ficheros claude: 16 divergent · 16 no_baseline · 0 identical · 0 sin mapear
```

---

## 10. Matriz de tests (Fase 2.5 omitida — la carga este freeze)

Baseline a preservar: **656 backend · 234 frontend**, gates en 0, `--no-cache`.

| Fichero de test | Casos | Cubre |
|---|---:|---|
| `repositories/boundedRead.test.ts` | 9 | ok async/sync/buffer; `MAX` exacto pasa; `MAX+1` throw + spy `readFile` 0 + stderr; ENOENT rethrow `code`; dir → `NotRegularFileError`; FIFO (skip no-POSIX); utf8 round-trip |
| `routes/ayllu.test.ts` (+) | 2 | doc > cap → `500 FILE_TOO_LARGE` sin ruta en `detail`; doc normal sigue 200 |
| `repositories/cyclesReader.test.ts` (+) | 1 | RETRO > cap → `retro: null`, stderr, resto del ciclo intacto (AC6) |
| `repositories/layerReader.test.ts` | 0 | SEC6 sin cambios (I-B6) |
| `domain/overrides.test.ts` | 23 | `baselineRelPath` 6 casos (AC4) · `displayName` 3 · `compareOverride` 7 casos (orden §1 D1 incl. baseline ilegible y `not_comparable`) · `parseSnapshot` 3 (verbatim digest, sin línea, YAML-like con espacios) · `countLines` 3 (`""`, sin `\n` final, con) · `sortEntries` 1 — todos con fixtures sintéticos. ENMIENDA F7-d1: el plan declaraba 17, su desglose sumaba 19 y omitía `displayName`/`sortEntries`, firmas congeladas en §4.1; el fichero entregado tiene 23 `it(` |
| `repositories/overridesReader.test.ts` | 9 | 2 plataformas (MECANISMO) · symlink plantado excluido · categoría extra ignorada · profundidad 4 → `truncated` · 501 → `truncated` · `readdir` de plataforma falla → omitida + stderr · override > cap → `unreadable` fila conservada · `antigravity` no lee baseline (spy) · sin `overrides/` → `[]` |
| `services/projectOverrides.test.ts` | 3 | NOT_FOUND · `empty: true` con `overrides/` vacío · hash 12 hex |
| `routes/projects.test.ts` (+) | 6 | overrides 200/404/500 · registry-path 200/404/500 (guard `:name` con `/`) |
| `domain/registryPath.test.ts` | 12 | `parseGitHead` 6 (ref con `/`, detached, gitfile, vacío, > 255, null) · `parseLastBranch` 3 (string, `(no-git)`, número) · `classifyRegistryPath` 6 — 1 caso solapado |
| `repositories/registryPathProbe.test.ts` | 5 | dir con `.git/HEAD` · ruta muerta · fichero-no-dir · dir sin `.git` · `.git` fichero (worktree) |
| `services/projectRegistryPath.test.ts` | 3 | ok · `unverified` sin backup.yaml · NOT_FOUND sin `stat` (spy, I-C2) |
| `lib/overrideStats.test.ts` | 5 | agrupación/orden · `daysSince` con reloj fijo · negativo → 0 · `isStaleSnapshot` 14/15 · null |
| `components/AgentsTabContent.test.tsx` | 6 | lazy 1 fetch / 0 refetch · 5 labels · vacío · 2 plataformas · 0 botones · `truncated` aviso |
| `components/RegistryPathBadge.test.tsx` | 6 | 5 estados + `title`/teclado |
| `routes/ProjectDetailShell.test.tsx` (+) | 2 | tab Agentes activo · badge en header con query propia |
| **Total nuevos** | **~86** | esperado ≈ 656+30 backend · 234+19 frontend (cifras orientativas, no gate) |

Regla LL-001 para cada AC negativo (I-A2, I-A3, I-A5, I-C1..C3): sello EC — el estímulo
alcanza el código (spy que SÍ se adjunta: import default de `node:fs`, F-2), y el oráculo
no lo calcula el código bajo prueba.

---

## 11. Fase 5.5 — qué verifica (acotada a B y C; instrumento por ítem)

| # | Story | Comprobación | Instrumento |
|---|---|---|---|
| S-1 | B | Un solo lector | CAL-1 exacto (2 líneas) |
| S-2 | B | `stat` precede a `readFile`; gate estricto `>`; `isFile()` rechaza FIFO/dir | cuerpo de `boundedRead.ts` + tests I-B2/I-B4 aislados (`vitest -t`) |
| S-3 | B | Cero truncado | CAL-3 |
| S-4 | B | `FILE_TOO_LARGE` sin ruta absoluta; rama antes del catch-all | `routes/ayllu.ts` cuerpo + supertest I-B5 |
| S-5 | B | `layerReader` Steps 1–6 intactos (SEC1–SEC10) | `git diff` de `layerReader.ts` = 3 líneas (import, `:33`, `:370`) |
| S-6 | B | stderr no viaja al cliente | grep `process.stderr` solo en helper/consumidores, nunca en `res.json` |
| S-7 | C | Ruta compuesta SOLO como `path.join(summary.path, ".git", "HEAD")`; `:name` solo comparado | cuerpo `registryPathProbe.ts` + test I-C2 |
| S-8 | C | Contenido de HEAD nunca en la respuesta; grupo ≤ 255 | test I-C3 |
| S-9 | C | Cero escrituras/spawn en los 4 ficheros nuevos | CAL-2 |
| S-10 | C | Symlink en `.git` o `.git/HEAD` no lee fuera de lo que devuelve la regex | revisión: el único dato extraído es `<b>`; ningún `realpath` necesario porque no se devuelve contenido |
| S-11 | C | EACCES → `unverified`, no `missing` | test I-C4 |
| S-12 | C | `registered_path` echoado = `ProjectSummary.path` (ya público S1) | diff de contrato: ningún campo nuevo expone rutas que S1 no expusiera |

---

## 12. Cobertura R-DERIVA (REQ I-1..I-15 + 5 decisiones del orquestador → este freeze)

| # | Ítem fuente | Disposición | Dónde / instancia (auditoría por fila) |
|---|---|---|---|
| I-1 | Endpoint overrides | INCLUIDO | §5.1, §5.3 helper; instancia sie-integraciones (claude) |
| I-2 | Contrato en `overrides.ts` | INCLUIDO | §2.1 |
| I-3 | Campos por override | INCLUIDO | §2.1 (+`truncated` ENMIENDA-1) |
| I-4 | `comparison` por hash | INCLUIDO | §1 D1 — `divergent`/`no_baseline` con instancia viva (16/16); `identical`/`unreadable` MECANISMO |
| I-5 | `snapshot` verbatim | INCLUIDO | §4.1 `parseSnapshot`; 9/9 MANIFEST |
| I-6 | Estados de ausencia | INCLUIDO | §6 — multi-plataforma **MECANISMO**; sin MANIFEST MECANISMO; resto con instancia |
| I-7 | Tab + query lazy | INCLUIDO | §10 `AgentsTabContent.test` |
| I-8 | Agrupación + Δ | INCLUIDO | §6; Δ solo claude (D1.a) |
| I-9 | Copy bilingüe / a11y / solo lectura | INCLUIDO | §6, I-A5 |
| I-10 | Lector acotado | INCLUIDO | §3 (+`readBufferBounded`, `NotRegularFileError`) |
| I-11 | 17 sitios | INCLUIDO (corregido: 15 código) | §3 tabla, CAL-1 |
| I-12 | Comportamiento al exceder | INCLUIDO | §3 por clase; §1 D2 layerReader |
| I-13 | Endpoint registry-path | INCLUIDO | §2.2, §5.2; instancias por estado en §1 D3 |
| I-14 | Badge en cabecera | INCLUIDO | §1 D3 (confirmado header), §6 |
| I-15 | No reescritura | INCLUIDO | I-C1 + CAL-2 |
| O-1 | Decisión: máquina de estados | INCLUIDO | §1 D1 |
| O-2 | Decisión: SEC-3 valor/clases/no-truncado/layerReader | INCLUIDO | §1 D2, §3 |
| O-3 | Decisión: estados C / dónde / invariante | INCLUIDO | §1 D3 |
| O-4 | Decisión: umbral 14 días | INCLUIDO | §1 D4 |
| O-5 | Decisión: qué verifica 5.5 | INCLUIDO | §11 |

Conteo: 15 + 5 = 20 filas = 20 ítems. Auditoría: las filas cuya verdad depende de
instancia viva la citan; las que no la tienen están marcadas MECANISMO dentro de la
fila (I-4, I-6) — el smoke NO debe buscarlas.

---

## 13. Regla para el smoke 6.8 (por la mutación del store)

Antes de abrir el navegador, el orquestador **re-mide** con comando y sustituye las
cifras del REQ §9 / §1.1 por las medidas en ese momento:

```
for m in $KURAKA_VAULT/projects/*/overrides/*/MANIFEST.md; do
  echo "$(grep -m1 '^snapshot:' $m) rows=$(grep -c '^| \`' $m) $(echo $m | sed "s|$KURAKA_VAULT/projects/||")"; done
cat /Users/xmn/Desarrollos/kuraka-control/.git/HEAD; grep '^last_branch' $KURAKA_VAULT/projects/kuraka-control/backup.yaml
```

La frase-outcome del REQ §1.1 se verifica en su ESTRUCTURA (una sección por
plataforma, badges por estado, cabecera con deriva, ruta muerta) — el `12`, el
`2026-09-01` y el `2/8/2` son los valores del momento de escribirla, no el oráculo.
Hoy ya hay un MANIFEST con `2026-09-02`.

## Confidence: HIGH
