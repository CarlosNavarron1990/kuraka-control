# DIGEST S7 — pestaña Agentes (overrides)

Pre-extraído por el orquestador (rules/17 T1 + T1.1). **Todo lo de aquí está
MEDIDO con comando, no supuesto.** No re-derives estas cifras: cítalas.

## Decisiones del usuario que fijan el alcance

1. **Solo GOLD en S7** (overrides, dentro del vault) + **SEC-3 como story propia**.
   La mitad JADE (`.append.md` de cada proyecto) queda para S7b, desbloqueada por SEC-3.
2. **La deriva del registry se DETECTA y se MUESTRA** en la vista.

## Las dos fuentes (solo la primera entra en S7)

| | GOLD — overrides | JADE — `.append.md` |
|---|---|---|
| Dónde | `<vault>/projects/<slug>/overrides/<plataforma>/{agents,skills,commands}/` | `<proyecto>/.claude/project/agents/*.append.md` |
| Semántica | copia ENTERA que diverge del baseline | fragmento ADITIVO al prompt |
| Consecuencia | **congela** ese agente: deja de recibir mejoras del framework | sigue recibiendo mejoras |
| Cobertura medida | **16 proyectos** (ver §CORRECCION) | 4 proyectos vivos (28 ficheros) |
| Lectura | dentro del vault | FUERA del vault -> **SEC-3** |
| En S7 | **SÍ** | NO (S7b) |

## Inventario medido (2026-09-01)

Por categoría, todos los proyectos: **agents 8 · skills 86 · commands 5** = **99 filas**.
(Corregido — ver §CORRECCION al final. El digest decía 104 skills.)

Los 8 overrides de AGENTES, con su delta de líneas vs el baseline del vault:

| Proyecto | Agente | Δ |
|---|---|---:|
| adela | `arki` | +7 |
| adela | `inti` | −6 |
| bol-cert-no-deudor | `story-refiner` | −71 |
| bol-cert-no-deudor | `frontend-developer` | −66 |
| dbcanvas | `code-reviewer` | −44 |
| dbcanvas | `po-analyst` | −21 |
| sie-integraciones | `jira-ticket-sync` | +66 |
| sie-integraciones | `story-refiner` | −78 |

**Señal cross-proyecto:** casi todos los deltas son NEGATIVOS — los proyectos
RECORTAN los prompts, no los extienden. `story-refiner` fue recortado ~70 líneas
por DOS proyectos independientes, y es el agente con peor historial de presupuesto
(15/38 runs pasado). La vista existe en parte para hacer visible esto.

Plataformas: `claude` en casi todos; `antigravity` en camisassis/petsuite/sisgovari.
**NINGUN proyecto tiene dos plataformas hoy** — multi-plataforma es MECANISMO, no
instancia viva: entregalo con fixture y que el smoke NO la espere. (Corregido.)

## Forma del dato (verbatim — T1.1 (f))

`overrides/<plataforma>/MANIFEST.md`:

```
# Overrides — project-specific tunings snapshotted from .claude/

project: sie-integraciones
snapshot: 2026-09-01

Re-applied on top of the vault copy after every mount (project wins).

| Archivo | Hash |
|---|---|
| `agents/jira-ticket-sync.md` | `395011dfac68` |
| `skills/case-debug/SKILL.md` | `8176b3d1d780` |
```

Frescura de snapshot: **todos 2026-09-01 salvo `sie-v2` (2026-08-06)** — ese
proyecto lleva un mes sin montarse; su vista puede estar desfasada y hay que decirlo.

## La deriva del registry (hallazgo, story C)

`registry.md` trae `path:`. Para `kuraka-control` apunta a
`/Users/xmn/Desarrollos/kuraka-control`, **rama `test/overrides-drift-badge`,
HEAD 2026-07-07**. La copia donde se trabaja de verdad es
`/Users/xmn/Documents/Agentes/AgentesTrabajos/kuraka/kuraka-control`,
rama `feat/integration-s1-s9`, HEAD 2026-08-31.

Root commit IDÉNTICO (`52966db`) y mismo origin: **es el mismo repo en dos copias**.
El control plane leyendo por el registry mostraría el proyecto congelado en julio.

Además: **9 de 26 rutas registradas NO existen en disco** (6 temporales de pruebas
de paridad bajo `/private/tmp/kuraka-*`, 2 en un volumen Windows desmontado,
1 `facturacion`). Ruta muerta es un estado NORMAL y frecuente, no un error.

## Reuso disponible (no reinventes)

- `projectRegistry.findProjectDirByName(name, opts)` (`projectRegistry.ts:117`) ya
  devuelve `projects/<slug>` — es exactamente la raíz del store de overrides. Su
  `:name` nunca se concatena a un path (aparece una sola vez, en un `!==`).
- `cyclesReader.ts` es el patrón de lectura por-entrada con try/catch POR ELEMENTO
  y `isDirectory()` en el walk (un dirent symlink no es `isFile()` ni `isDirectory()`).
- Mapa error->HTTP ya establecido en `routes/projects.ts`: `VaultUnreadableError`
  -> 500 `VAULT_UNREADABLE`; no encontrado -> 404 `NOT_FOUND`; envelope
  `{ error: { code, message, detail? } }`.
- Vacío NO es error: `200` + colección vacía + `empty: true`.

## T1.1 (a) — tests que asertan CONTEO sobre el registro

`projectRegistry.test.ts` líneas 99, 172, 243, 270, 308, 353 (`toHaveLength`).
Son fixtures temporales, no el vault real: S7 no debe romperlos ni imitar su forma
horneando cifras reales.

## Línea base a preservar

**234 tests frontend · 656 backend · lint/typecheck/test en 0.**
`--no-cache` obligatorio en todo gate (PF-1, `node_modules` root-owned, 5º ciclo).


---

## §CORRECCION (orquestador, R-ESPEJO — cuerpo arriba ya corregido)

Dos cifras de este digest resultaron falsas al abrirlas en Fase 1+2. Las reproduje:

| Afirmaba | Verdad | Comprobacion |
|---|---|---|
| skills **104** | **86** | `find .../skills -name '*.md'` = 86 Y `grep -h '^| \`skills/'` en los MANIFEST = 86 (dos metodos, mismo numero) |
| petsuite `[antigravity, claude]`, 5 ficheros | **solo `antigravity`, 3** | `ls projects/petsuite/overrides/` |
| multi-plataforma = instancia viva | **MECANISMO** | ningun proyecto del store tiene 2 plataformas |

**Causa — y no es "medi mal".** El store se re-snapshoteo DURANTE este ciclo:
`projects/petsuite/overrides/` tiene mtime `Sep 1 19:37` y `last_overrides: 2026-09-01`
en tres proyectos. `kuraka-backup.py` **limpia el subdir de una plataforma cuando ya
nada diverge**, asi que el `claude/` de petsuite fue purgado entre mi medicion y la
del agente. El digest midio un estado real que dejo de existir.

**Consecuencia de proceso — la parte que importa.** `projects/` esta gitignored en el
vault (`.gitignore:58`), asi que **el store no tiene rastro de auditoria**: no existe
forma de reconstruir como estaba antes del re-snapshot, ni de probar cual de las dos
mediciones describia el estado en su momento. Una cifra tomada del store puede cambiar
bajo los pies sin dejar huella.

**Regla para este ciclo:** ninguna cifra del store entra a un AC ni a un test sin
re-medirse en el momento de usarla. Las que sobreviven a un re-snapshot son las
ESTRUCTURALES (que existe MANIFEST, que hay `<plataforma>/<categoria>/`, que el hash
es sha256[0:12]), no los conteos.
