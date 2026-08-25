# REQ-20260824-INT2-registry-schema: El registry lee el nivel equivocado del vault

> Ciclo corto de **corrección acotada**: `GET /api/projects` devuelve 0 proyectos porque
> `projectRegistry.ts` lee archivos sueltos `<vault>/projects/*.md` y el vault migró al
> esquema unificado de directorios `projects/<slug>/registry.md`.
> Fase 1+2 COMBINADAS (rules/17 T3 — cambio mecánico acotado). Stories embebidas en §12.
> Fuente de evidencia: `docs/process/DIGEST-INT2-registry.md` (todo lo citado
> `[VERIFICADO digest §X]` fue reproducido por el orquestador — regla 19, no re-derivar).
> Rama de trabajo: `feat/integration-s1-s9`.

## Workflow Status

Pipeline aprobado: **1+2 combinadas · 3 · 4 · 5 · 6.8**

- [x] Phase 1+2: PO Analysis + Story Refinement (combinadas, T3) — ESTE DOCUMENTO
- [ ] ~~Phase 2.5: Test Planning~~ — **SKIPPED**: los tests van embebidos en la propia story (fixtures existentes a actualizar, no plan nuevo)
- [ ] Phase 3: Architect Review + freeze (re-corre el grep de §6.3 antes de congelar)
- [ ] Phase 4: Implementation
- [ ] Phase 5: Code Review (scope-fidelity sobre el set de §7, T9)
- [ ] ~~Phase 5.5: Security Review~~ — **SKIPPED**: no hay superficie nueva de ataque — mismo endpoint read-only, mismo parser, solo cambia de qué archivo sale el frontmatter
- [ ] ~~Phase 6: Tests (fase dedicada)~~ — **SKIPPED**: los tests se actualizan dentro de la story (AC A6–A8); el gate de salida corre las suites igual
- [ ] ~~Phase 6.5: E2E (Playwright)~~ — **SKIPPED**: sin Playwright en el proyecto
- [ ] ~~Phase 6.7: Deploy verification~~ — **SKIPPED**: sin infra de deploy (v1 = localhost)
- [ ] Phase 6.8: Runtime smoke (verifica la outcome sentence de §2, literal, en el navegador)

## 0. GATE0 — requirement-consistency-check

**Veredicto: PROCEED-WITH-NOTES** (0 bloqueantes; 2 decisiones de gate con recomendación
— Q1/Q2 de §6; 1 pregunta resuelta por verificación — Q3 de §6.3; 2 notas).

| # | Check | Resultado |
|---|---|---|
| C1 | DoD / oráculo de aceptación | PASS — outcome sentence §2, verificable en navegador |
| C2 | Decisión reversible sin valor declarado | NOTA→gate — Q1 (retrocompat) y Q2 (dirs sin `registry.md`) tienen default seguro y recomendación en §6; se confirman en este gate, no bloquean el análisis |
| C3 | Traza de comportamiento v1 (esquema plano) | PASS — digest §B/§C traza el comportamiento actual: los 2 `.md` sueltos se rechazan correctamente; no hay rama de comportamiento plano que preservar (Q1, §6.1) |
| C4 | Trabajo ya existente | PASS — verificado que el fix NO existe: `projectRegistry.ts:52-54` sigue filtrando `e.isFile()` (leído completo este run) |
| C5 | Asunción de forma de datos | PASS — frontmatter de `registry.md` coincide campo por campo con `ProjectSummary` `[VERIFICADO digest §D]`; `parseProjectFrontmatter` no cambia |
| C6 | Contradicción | PASS — ninguna |
| C7 | Alcance ambiguo | PASS con verificación — la duda "¿cuántos lectores comparten el supuesto?" se resolvió por grep con control positivo (§6.3): 1 archivo de producción + 2 archivos de fixtures |

**Notas (registradas, se procede):**

- **N1 (symlinks)**: el filtro nuevo `e.isDirectory()` NO ve un directorio de proyecto
  symlinkeado (en Node un dirent symlink reporta `isFile()===false` Y
  `isDirectory()===false` — la misma trampa que mordió el walk de S4, documentada en
  `layerReader.ts:145-147`). Default seguro: no seguir symlinks en el nivel
  `projects/` (los 32 directorios del vault son reales `[VERIFICADO digest §C]`);
  se documenta en el código, no se soporta.
- **N2 (comentarios mienten tras el fix)**: el doc-comment del archivo
  (`projectRegistry.ts:1-7`) y el JSDoc de `listProjects` (`:34-39`) dicen
  `<vault>/projects/*.md`. Deben actualizarse en la misma edición (regla 19 R-ESPEJO:
  cuerpo primero, resumen después — un comentario que describe el esquema viejo sobre
  un cuerpo nuevo es la mentira que R-CUERPO prohíbe citar).

## 1. Requirement Summary

`GET /api/projects` devuelve `[]` y la pantalla principal muestra el empty state, aunque
el vault tiene 32 directorios de proyecto (28 con `registry.md` válido) `[VERIFICADO
digest §C]`. La causa: `projectRegistry.ts:52-54` filtra `e.isFile() &&
e.name.endsWith(".md")` sobre `<vault>/projects/`, donde solo quedan `INDEX.md` y
`README.md` — que se rechazan correctamente por frontmatter inválido. El dato existe;
el lector busca un nivel más arriba `[VERIFICADO digest §B]`. El fix cambia el filtro y
la construcción del path a `projects/<slug>/registry.md`; el parseo, el manejo de
errores y `VaultUnreadableError` se conservan (digest §E).

## 2. Outcome sentence (verbatim — Phase 6.8 verifica exactamente esta frase)

> **Cuando este ciclo cierre, el usuario abre la app y ve en `/projects` los 28
> proyectos registrados del vault, hace click en uno y llega a su detalle
> `/projects/:name` con sus tabs Config y Layer funcionando con datos vivos.**

## 3. Scope

### In Scope

1. `backend/src/repositories/projectRegistry.ts`: filtrar directorios y leer
   `projects/<dir>/registry.md` en lugar de `projects/*.md` (líneas 52-54 filtro,
   59 construcción del path). Parser, skip-con-log y `VaultUnreadableError` intactos.
2. Directorio sin `registry.md` → skip con log a stderr, mismo patrón que hoy
   (recomendación Q2, §6.2 — pendiente de confirmación en este gate).
3. Actualización de los doc-comments que describen el esquema plano (N2).
4. `backend/src/repositories/projectRegistry.test.ts`: migrar TODAS las fixtures al
   esquema de directorios preservando cada caso existente 1:1, + casos nuevos
   (dir sin `registry.md`; `.md` suelto ignorado).
5. `backend/src/repositories/projectReader.test.ts:352-389`: mismas fixtures planas,
   misma migración (solo setup de fixtures; el código de producción de
   `projectReader.ts` NO cambia — §6.3).

### Out of Scope

- **Rediseño del esquema del vault** — el esquema unificado `projects/<slug>/{layer,
  state,cycles,overrides}` es dato, no decisión de este ciclo.
- **`kuraka-backup.py`** y cualquier script del vault.
- **Cualquier cambio a las pantallas de detalle** — S2/S3/S4 ya están implementadas y
  con tests; este ciclo solo les devuelve la puerta de entrada (digest §G).
- Limpieza de los 4 directorios residuales sin `registry.md` — follow-up FU-INT2-1 (§11).
- Retrocompatibilidad con `projects/*.md` sueltos (recomendación Q1 = no; §6.1).

## 4. Table Inventory

N/A — no hay base de datos en este proyecto (adr-003: el filesystem es el store). Sin cambios.

## 5. Affected Endpoints

Ninguno nuevo, ninguno con contrato modificado. `GET /api/projects` y
`GET /api/projects/:name` recuperan su comportamiento previsto (hoy devuelven
lista vacía / 404 por el bug); el shape `ProjectSummary` no cambia
`[VERIFICADO digest §D]`.

## 6. Las tres preguntas abiertas (digest §F) — recomendación por pregunta

### 6.1 Q1 — ¿Retrocompatibilidad con `projects/*.md` sueltos?

**Recomendación: NO — leer SOLO `projects/*/registry.md`.** Razones:

- El vault actual no tiene NINGÚN `.md` plano válido: solo `INDEX.md` y `README.md`,
  que no son proyectos `[VERIFICADO digest §C]`. La retrocompatibilidad protegería un
  caso con cero instancias reales.
- Producto local mono-usuario con UN vault desplegado (adr-003, lectura viva): no hay
  población de vaults viejos que migrar. El modo dual duplicaría la superficie de tests
  y fosilizaría el esquema deprecado.
- Costo de equivocarse: bajo y visible — si apareciera un vault plano, el síntoma es la
  lista vacía + los logs de skip, no corrupción.

Efecto colateral positivo: desaparecen los logs falsos-alarma
`skipped INDEX.md / README.md` (digest §A) porque los `.md` sueltos dejan de leerse.

### 6.2 Q2 — Los 4 directorios sin `registry.md`: ¿skip silencioso, log, o error?

**Recomendación: skip con log a stderr — el mismo patrón que hoy**
(`projectRegistry.ts:64-69`), con mensaje adaptado (`skipped <dir>: no registry.md`). Razones:

- **Error no**: rompería la lista completa (500) por 4 residuos de pruebas de mount
  `[VERIFICADO digest §C]` — castiga a los 28 válidos por los 4 inválidos y contradice
  el patrón de degradación por-entrada que el archivo ya implementa.
- **Silencio no**: la convención del proyecto es "no silent failure"
  (`fs-and-vault-safety.md`); sin log, el caso "un proyecto real perdió su
  `registry.md`" sería indetectable — exactamente el riesgo R2 (§9).
- El log convierte el 28-de-32 en un hecho observable y alimenta el follow-up de
  limpieza FU-INT2-1.

### 6.3 Q3 — ¿Otros lectores asumen el esquema plano? (VERIFICADO este run)

**Veredicto: NO en producción — el alcance es de UN archivo de producción.**
El fix en `listProjects` propaga automáticamente al detalle.

Evidencia (regla 19 R-CONTROL — grep de la operación, con control positivo):

```
$ grep -rn 'join(.*"projects"' backend/src --include="*.ts"      # producción + tests
backend/src/repositories/projectRegistry.ts:43        ← ÚNICO match de producción
backend/src/repositories/projectRegistry.test.ts:74,89,107,137,153,158,191,212,217,243,248,268
backend/src/repositories/projectReader.test.ts:352,354,373,375,389
# Control positivo: el patrón matchea en projectRegistry.ts:43 — el grep puede acertar.
```

- `projectReader.ts` **NO comparte el supuesto**: `findProjectByName` delega en
  `listProjects` (`projectReader.ts:18,30-40` — la delegación en `:34`) y todas sus
  demás funciones construyen paths desde el `path` del registro (el repo del proyecto
  consumidor: `kuraka.lock` en `:47`, `kuraka.config.yaml` en `:82`) o desde
  `vaultRoot/kuraka-init.py` (`:106`) — nunca desde `projects/<name>.md`. Al arreglar
  `listProjects`, el detalle se arregla solo.
- `layerReader.ts` **NO comparte el supuesto**: `walkLayerTree` y `readLayerFile`
  resuelven todo desde `projectPath + ".claude/project"` (`layerReader.ts:45`
  `LAYER_ROOT_REL`, usos en `:84` y `:316`) — cero referencias al vault `projects/`.
- **PERO las fixtures sí**: `projectReader.test.ts:352-389` crea
  `projects/sie_v2.md` plano para testear `findProjectByName` — esos tests quedarían
  ROJOS tras el fix. Entra al alcance (solo setup de fixtures, §3.4-5).

## 7. Affected Services & Repositories (set autorizado — siembra el scope-check de Phase 5)

| Archivo | Acción | Por qué |
|---|---|---|
| `backend/src/repositories/projectRegistry.ts` | MODIFY | filtro dirs + path `<dir>/registry.md` (líneas 52-54, 59) + doc-comments (1-7, 34-39) + log de skip para dir sin `registry.md` |
| `backend/src/repositories/projectRegistry.test.ts` | MODIFY | migrar fixtures planas (líneas 74-268) al esquema de directorios, 1:1 + casos nuevos |
| `backend/src/repositories/projectReader.test.ts` | MODIFY | solo las fixtures planas de `findProjectByName` (líneas 352-389) |

Sin CREATE. `projectReader.ts`, `layerReader.ts`, `projectList.ts`, rutas, contratos y
frontend: **intactos** (§6.3). Cualquier archivo fuera de esta tabla ⇒ BLOCKER de
scope en Phase 5.

## 8. Dependencies

- Ninguna dependencia npm nueva; sin `npm install` (PF-1 abierto, digest §H).
- Baseline de gates: **706 tests (583 backend + 123 frontend), 6 gates en exit 0,
  `--no-cache` obligatorio, nunca pipeados** `[VERIFICADO digest §H]`.
- rules/18 (duplicación): **sin propuesta** — el cambio no crea ni toca lógica
  duplicable; la extracción del helper de contención ya está registrada como FU-7 del
  ciclo INT-1 y no se re-propone aquí.

## 9. Risk Assessment

| # | Riesgo | Severidad | Mitigación |
|---|---|---|---|
| R1 | El detalle `/projects/:name` dependa del mismo supuesto y quede roto tras arreglar la lista (fix parcial: peor que no hacer nada) | **Alta a priori → DESCARTADO por verificación** | §6.3: `findProjectByName` delega en `listProjects` (`projectReader.ts:34`); grep con control positivo confirma un único punto de producción. La 6.8 igualmente recorre lista→detalle (outcome §2) como red final |
| R2 | 28 de 32 proyectos aparecen y 4 no — un usuario podría creer que perdió proyectos, o un proyecto real sin `registry.md` desaparecería en silencio | Media | Q2 (§6.2): skip CON log a stderr por directorio; los 4 actuales son residuos de pruebas de mount identificados por nombre `[VERIFICADO digest §C]`; limpieza en FU-INT2-1 |
| R3 | La migración de fixtures pierde cobertura (un caso del esquema plano se cae en la traducción) | Media | AC A6: mapeo 1:1 explícito de cada test existente al esquema nuevo — ningún test se elimina, solo cambia su setup; Phase 5 verifica el conteo de tests ≥ baseline |
| R4 | Un directorio de proyecto symlinkeado no pasa `isDirectory()` y desaparece (N1, trampa Node 22 documentada en `layerReader.ts:145-147`) | Baja | Los 32 dirs del vault son reales; decisión explícita: no seguir symlinks en `projects/`, documentada en el código |
| R5 | Colisión del puerto `:5174` en el smoke 6.8 (recurrente, 5 ciclos) | Baja | `BACKEND_PORT=5184 make dev` (Express y proxy Vite lo leen) |

## 10. Assumptions

- El frontmatter de los 28 `registry.md` es homogéneo con el ejemplo de `adela`
  `[VERIFICADO digest §D — coincidencia campo por campo con `ProjectSummary`]`;
  cualquier `registry.md` malformado cae en el skip-con-log existente, sin romper la lista.
- `parseProjectFrontmatter` y el contrato `ProjectSummary` NO cambian (digest §D).
- Las decisiones Q1/Q2 quedan pendientes de confirmación del usuario en ESTE gate;
  las stories de §12 asumen las recomendaciones (§6.1/§6.2). Si el usuario elige otra
  opción, el delta es local a la story A (no re-abre el análisis).

## 11. Follow-ups (registrados, OUT de este ciclo)

| ID | Qué | Estado / urgencia |
|---|---|---|
| FU-INT2-1 | Limpiar del vault los 4 directorios residuales sin `registry.md` (`kuraka-codex-verify-euceqs`, `kuraka-codex-mount-gwycb1`, `kuraka-codex-final-hkucvl`, `parplus-src-package-json-2-appparplus-slugified`) — o darles `registry.md` si alguno importa | Nuevo — tarea de vault, no de esta app |
| FU-8a | Heredado del ciclo INT-1 (registro en su REQ/RETRO) | Abierto |
| SMOKE-1 | Encuadre inicial del grafo `/ayllu` | Heredado de S9, abierto |
| SEC-3 | Límite de tamaño de lectura en endpoints que leen archivos de proyectos registrados | Abierto — con la lista poblada, S1/S2 pasan a uso real: elevar prioridad |
| PF-1 / PF-3 | `npm install` roto / `npm run build` bloqueado | Abiertos — condicionan gates (digest §H) |

## 12. Proposed Stories (embebidas — orden de ejecución)

### Story A — `projectRegistry` lee `projects/*/registry.md` (+ tests migrados)

**Complejidad**: S · **Dependencias**: ninguna · **Gate de salida**: gates del digest §H
verdes (corridos por el orquestador, T5 — el developer NO los auto-verifica).

| AC | Criterio |
|---|---|
| A1 | El filtro de `listProjects` selecciona **directorios** de `<vault>/projects/` (reemplaza `projectRegistry.ts:52-54`); los `.md` sueltos del nivel plano se ignoran sin log (Q1, §6.1) |
| A2 | Por cada directorio se lee `<dir>/registry.md`; frontmatter → `parseProjectFrontmatter` sin cambios; el path se construye con `path.join` (reemplaza `:59`) |
| A3 | Directorio sin `registry.md` → skip + log a stderr `[projectRegistry] skipped <dir>: no registry.md` (Q2, §6.2); `registry.md` malformado → skip-con-log existente, intacto |
| A4 | `VaultUnreadableError` se conserva: `projects/` ausente/ilegible sigue tirando (→ 500 en la ruta); symlinks en `projects/` no se siguen, con comentario que cite la trampa dirent (N1) |
| A5 | Doc-comment del archivo (`:1-7`) y JSDoc de `listProjects` (`:34-39`) describen el esquema nuevo (N2, R-ESPEJO) |
| A6 | `projectRegistry.test.ts`: cada test existente migrado 1:1 al esquema de directorios (mismo caso, nuevo setup — ninguno eliminado); conteo de tests ≥ baseline |
| A7 | Tests nuevos: (a) dir sin `registry.md` se salta y no rompe la lista; (b) `.md` suelto en el nivel plano se ignora; (c) mezcla de dirs válidos e inválidos devuelve solo los válidos |
| A8 | `projectReader.test.ts:352-389`: fixtures de `findProjectByName` migradas al esquema de directorios; el código de producción de `projectReader.ts` NO se toca |
| A9 | Ninguna edición fuera del set autorizado de §7 |

**Archivos autorizados** — MODIFY: `backend/src/repositories/projectRegistry.ts` ·
`backend/src/repositories/projectRegistry.test.ts` ·
`backend/src/repositories/projectReader.test.ts`. CREATE: ninguno.

### Verificación 6.8 (no es story — la corre el orquestador en navegador)

Con el vault real (`BACKEND_PORT=5184 make dev` si `:5174` colisiona): `/projects`
muestra 28 proyectos; click en uno navega a `/projects/:name` con tabs Config y Layer
poblados; stderr muestra exactamente 4 líneas de skip (los residuos de FU-INT2-1).

---

**Gate de Fase 1+2**: ¿Este REQ captura fielmente el requerimiento? Decisiones
pendientes de tu confirmación: **Q1** (sin retrocompatibilidad plana, §6.1) y
**Q2** (skip con log para dirs sin `registry.md`, §6.2). Q3 quedó resuelta por
verificación (§6.3): el alcance de producción es de UN archivo.
