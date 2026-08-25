# SCHEMA-FROZEN — REQ-20260824-INT2 (registry lee `projects/*/registry.md`)

**FROZEN AT 2026-08-24T00:00:00Z — NO CHANGES DURING IMPLEMENTATION**

Sin DB. Lo congelado aquí es el **contrato de lectura del filesystem** del
repositorio `projectRegistry`, los textos de doc-comments, y la migración de
fixtures. Fase 4 implementa desde este documento; no improvisa.

Set autorizado (idéntico a REQ §7 — cualquier archivo extra = BLOCKER en Fase 5):

| Archivo | Acción |
|---|---|
| `backend/src/repositories/projectRegistry.ts` | MODIFY |
| `backend/src/repositories/projectRegistry.test.ts` | MODIFY |
| `backend/src/repositories/projectReader.test.ts` | MODIFY (solo fixtures L349-395) |

---

## F1 — Contrato de lectura (reemplaza `projectRegistry.ts:52-59`)

1. **Filtro** (reemplaza `:52-54`): `entries.filter((e) => e.isDirectory())`.
   Los `.md` sueltos del nivel plano (hoy `INDEX.md`, `README.md`) quedan fuera
   del filtro y **no generan log** (Q1).
2. **Path** (reemplaza `:59`):
   `const filePath = path.join(projectsDir, entry.name, "registry.md");`
3. **Lectura y parseo**: `fs.readFile(filePath, "utf-8")` → `matter` →
   `parseProjectFrontmatter` — **sin cambios** en parser ni contrato
   (`ProjectSummary` intacto, digest §D).
4. **`registry.md` ausente**: el `readFile` falla con `ENOENT` dentro del
   `try/catch` existente. En el `catch`, distinguir por código:

   ```ts
   if ((err as NodeJS.ErrnoException).code === "ENOENT") {
     process.stderr.write(`[projectRegistry] skipped ${entry.name}: no registry.md\n`);
   } else {
     // rama genérica existente (:72-74), sin cambios de forma
   }
   ```

   Un solo `readFile` (sin pre-check de existencia — evita TOCTOU y una syscall).
5. **Frontmatter inválido**: rama existente `summary === null` (`:64-69`)
   intacta; el mensaje loguea `entry.name` = **nombre del directorio** (slug).
6. **`VaultUnreadableError`**: solo el fallo de `readdir(projectsDir)` (`:47-50`)
   la lanza, sin cambios. Un directorio sin `registry.md` NUNCA la lanza.

## F2 — Decisiones ya tomadas (registradas, cerradas)

- **Q1 = sin retrocompatibilidad**: se lee SOLO `projects/*/registry.md`. Cero
  instancias planas válidas en el vault real (digest §C); modo dual descartado.
- **Q2 = skip con log a stderr** por directorio sin `registry.md`, mensaje
  exacto: `[projectRegistry] skipped <dir>: no registry.md` — mismo patrón que
  `:64-69`. Con el vault real: exactamente **4** líneas (los residuos FU-INT2-1).

## F3 — Symlinks: se IGNORAN (no se resuelven)

Un dirent symlink en Node reporta `isFile()===false` **y** `isDirectory()===false`
(trampa que mordió el walk de S4, documentada en `layerReader.ts:145-147`), así
que el filtro de F1 los excluye **sin código extra**. Se congela como decisión,
no como accidente:

- **Justificación de contención**: seguir un symlink en `projects/` podría
  resolver fuera del vault — violaría el invariante de path containment de
  `fs-and-vault-safety.md`. Los 32 directorios reales del vault no son symlinks
  (digest §C); no hay caso de uso que soportar.
- **Obligatorio**: comentario en el filtro citando la trampa dirent y la
  decisión, p. ej.:
  `// Symlinked dirents report neither isFile() nor isDirectory() (Node dirent trap — see layerReader.ts:145-147); symlinks in projects/ are deliberately not followed (path containment).`
- **Riesgo residual documentado (sin código)**: si `<dir>/registry.md` fuese él
  mismo un symlink, `readFile` lo seguiría — misma clase de exposición que
  cualquier `readFile` existente sobre el vault (dato local de confianza, no
  input de usuario). Aceptado; no se añade `lstat` en este ciclo.

## F4 — Doc-comments (texto congelado — R-ESPEJO)

Header del archivo (reemplaza `:1-7`; se conservan las líneas de aislamiento fs
/ skip / VaultUnreadableError, solo cambia la primera):

```
/**
 * Repository — reads <vault>/projects/<slug>/registry.md and returns ProjectSummary[].
 *
 * Fs access is isolated here; domain layer stays pure.
 * Per-entry faults (missing registry.md, bad YAML, missing name) are skipped (stderr log).
 * Dir missing/unreadable throws VaultUnreadableError for the route to map to 500.
 */
```

JSDoc de `listProjects` (reemplaza `:34-39`):

```
/**
 * Walks the directories of `<vaultRoot>/projects/`, reads each
 * `<dir>/registry.md`, parses frontmatter, and returns all valid
 * ProjectSummary records. Directories without registry.md and malformed
 * files are skipped (logged to stderr). Loose .md files at the flat level
 * are ignored. Symlinks in projects/ are not followed.
 *
 * @throws {VaultUnreadableError} when the projects directory is missing or unreadable.
 */
```

Fase 4 puede ajustar el wrapping, **no** el contenido: ninguna mención al
esquema plano `projects/*.md` puede sobrevivir en este archivo (gate V-1).

## F5 — Migración de fixtures: mapeo 1:1 congelado

Regla: **cambia SOLO el path de escritura del fixture**; contenido
(`_makeValidProjectMd`, YAMLs corruptos), aserciones y títulos de test quedan
idénticos salvo donde el título mencione ".md file" (permitido reformular el
título, nunca la aserción). Ningún test se elimina.

`backend/src/repositories/projectRegistry.test.ts` — 12 tests hoy:

| # | Test (línea hoy) | Fixture hoy | Fixture migrada |
|---|---|---|---|
| 1 | happy: one valid (L86) | `projects/sie_v2.md` | `projects/sie_v2/registry.md` |
| 2 | last_sync "" → null (L104) | `projects/sie_v2.md` | `projects/sie_v2/registry.md` |
| 3 | kuraka_version numérica → string (L119) | `projects/sie_v2.md` | `projects/sie_v2/registry.md` |
| 4 | múltiples proyectos (L150) | `sie_v2.md` + `kuraka_control.md` | `sie_v2/registry.md` + `kuraka_control/registry.md` |
| 5 | dir vacío → [] (L178) | ninguna | sin cambio |
| 6 | ignora no-.md (L188) | `projects/README.txt` | sin cambio (archivo suelto: el filtro de dirs lo excluye) |
| 7 | malformado (sin name) + válido (L209) | `sie_v2.md` + `bad.md` | `sie_v2/registry.md` + `bad/registry.md` |
| 8 | YAML corrupto + válido (L240) | `sie_v2.md` + `corrupt.md` | `sie_v2/registry.md` + `corrupt/registry.md` |
| 9 | todos malformados → [] (L265) | `bad.md` | `bad/registry.md` |
| 10 | vaultRoot inexistente → VaultUnreadableError (L284) | ninguna | sin cambio |
| 11 | error incluye vaultPath (L294) | ninguna | sin cambio |
| 12 | falta `projects/` → VaultUnreadableError (L311) | ninguna | sin cambio |

Tests NUEVOS (AC A7) — exactamente 3:

| # | Caso | Fixture |
|---|---|---|
| N1 | dir sin `registry.md` se salta, la lista no rompe | `mkdir projects/empty-dir` + 1 dir válido → devuelve solo el válido |
| N2 | `.md` suelto en el nivel plano se ignora sin log de skip | escribir literalmente `path.join(tempVaultRoot, "projects", "loose.md")` con frontmatter VÁLIDO → `[]` (literal congelado: es el único match permitido del gate V-3) |
| N3 | mezcla válidos + inválidos (sin registry.md + malformado) → solo válidos | 2 dirs válidos + `empty-dir` + `bad/registry.md` → length 2 |

**Conteo congelado**: `projectRegistry.test.ts` pasa de 12 a **15** tests.

`backend/src/repositories/projectReader.test.ts` (bloque `findProjectByName`,
L349-395) — 3 tests, solo cambia el setup en 2:

| Test | Fixture hoy | Migrada |
|---|---|---|
| happy: nombre existe (L354) | `projects/sie_v2.md` | `projects/sie_v2/registry.md` |
| nombre ausente → null (L375) | `projects/sie_v2.md` | `projects/sie_v2/registry.md` |
| registry vacío → null (L389) | solo `mkdir projects` | sin cambio |

**Conteo congelado**: `projectReader.test.ts` conserva su conteo exacto actual
(0 tests añadidos/eliminados). `projectReader.ts` (producción) NO se toca.
Baseline global: 583 backend → **586** (+3), 123 frontend sin cambio.

---

## Gates de verificación (con calibración CAL — cada grep probado antes de congelarse)

Los corre el ORQUESTADOR post-Fase-4 (T5/T9, 0 tokens). Nunca pipeados.
Calibración ejecutada 2026-08-24 sobre el árbol actual (= violación plantada,
el fix no existe) + control limpio; salidas literales:

**V-1 — sin referencia al esquema plano en el archivo de producción**

```
grep -Fn 'projects/*.md' backend/src/repositories/projectRegistry.ts
```
- Esperado post-fix: **0 matches (exit 1)**.
- CAL disparo (hoy): `2:` y `35:` (los dos doc-comments), exit 0.
- CAL limpio: mismo grep sobre `projectReader.ts` → exit 1.

**V-2 — el filtro plano desapareció**

```
grep -Fn 'endsWith(".md")' backend/src/repositories/projectRegistry.ts
```
- Esperado post-fix: **0 matches (exit 1)** (el nuevo código lee el nombre fijo
  `registry.md`; no necesita `endsWith`).
- CAL disparo (hoy): `53:`, exit 0. CAL limpio (`projectReader.ts`): exit 1.

**V-3 — fixtures migradas (conteo exacto por archivo)**

```
grep -cE '"projects", "[^"]*\.md"' backend/src/repositories/projectRegistry.test.ts
grep -cE '"projects", "[^"]*\.md"' backend/src/repositories/projectReader.test.ts
```
- Esperado post-fix: **1** (solo la fixture N2 `"projects", "loose.md"`) y **0**.
- CAL disparo (hoy): **10** y **2**. CAL limpio (`layerReader.ts`): 0, exit 1.
- CAL anti-colisión: el patrón NO matchea la forma migrada
  `"projects", "sie_v2", "registry.md"` (probado: 0 matches).

**V-4 — conteos de tests** (del output de la suite, no un grep):
`projectRegistry.test.ts` = 15 · `projectReader.test.ts` = conteo baseline
exacto · backend total = 586.

**V-5 — scope** (T9): set de archivos cambiados == tabla del encabezado.

## Invariantes / tabla de ataque (columna "dónde")

| Invariante | Dónde se aplica |
|---|---|
| Un dir sin `registry.md` nunca tira `VaultUnreadableError` ni rompe la lista | catch por-entrada, rama ENOENT (F1.4); test N1 |
| `.md` suelto jamás se parsea ni loguea | filtro `isDirectory()` (F1.1); test N2 |
| Symlink en `projects/` no se sigue (contención) | filtro `isDirectory()` + comentario obligatorio (F3) |
| Nombres de dir vienen de `readdir` del vault, no de input de usuario — sin segmento controlable en el path | construcción F1.2 (`path.join(projectsDir, entry.name, "registry.md")`) |
| `projects/` ausente/ilegible → `VaultUnreadableError` → 500 | `:47-50` intacto; tests 10-12 |
| Cambio confinado a la capa repository | §6.3 re-verificado este run: único match de producción `projectRegistry.ts:43`; service/route/contracts intactos |

## Freeze status

- [x] 0 BLOCKER pendientes
- [x] Documento de freeze creado (este archivo)
- [ ] Aprobación del usuario (gate de Fase 3)
