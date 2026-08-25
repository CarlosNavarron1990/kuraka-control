# Context digest — INT-2: el registry lee el nivel equivocado

> Pre-extraído por el ORQUESTADOR el 2026-08-24. Todo reproducido por comando.
> No re-derives nada marcado `[VERIFICADO]`.

## A. El síntoma

`/projects` muestra **0 proyectos** y la UI dice *"No projects registered in the
vault yet"*. El backend loguea:

```
[projectRegistry] skipped INDEX.md: invalid or missing required fields
[projectRegistry] skipped README.md: invalid or missing required fields
```

## B. La causa `[VERIFICADO]`

`backend/src/repositories/projectRegistry.ts:51-53`:

```ts
const mdFiles = entries.filter(
  (e) => e.isFile() && e.name.endsWith(".md"),
);
```

Lee **archivos sueltos** `<vault>/projects/*.md`. Pero el vault migró al
**esquema unificado de directorios**: `projects/<slug>/{layer,state,cycles,overrides}`,
con los metadatos en `projects/<slug>/registry.md`.

Los únicos `.md` sueltos que quedan son `INDEX.md` y `README.md`, que
**correctamente** se rechazan por no tener frontmatter de proyecto.

**El dato existe; el lector busca un nivel más arriba.**

## C. El inventario real `[VERIFICADO]`

| Medición | Resultado |
|---|---|
| Directorios de proyecto | **32** |
| Con `registry.md` | **28** |
| Sin `registry.md` | **4** — `kuraka-codex-verify-euceqs`, `kuraka-codex-mount-gwycb1`, `kuraka-codex-final-hkucvl`, `parplus-src-package-json-2-appparplus-slugified` (todos artefactos de pruebas de mount) |
| `.md` sueltos | 2 (`INDEX.md`, `README.md`) — no son proyectos |

## D. El frontmatter YA coincide con el schema `[VERIFICADO]`

`<vault>/projects/adela/registry.md`:

```yaml
name: adela
path: /Users/xmn/Desarrollos/Adela
repo_url: ""
stack: "unknown"
kuraka_version: 0.3.4
has_project_layer: false
default_mode: normal
focus_scope: ""
status: onboarding
last_mount: 2026-07-22
last_sync: ""
tags: [kuraka-project]
```

`ProjectSummary` (`packages/contracts/src/index.ts`) pide exactamente:
`name, path, stack, kuraka_version, has_project_layer, default_mode, status,
repo_url, focus_scope, last_mount, last_sync, tags` + `governance` (que inyecta
el parser).

**Coincidencia campo por campo. `parseProjectFrontmatter` NO necesita cambiar** —
solo cambia de qué archivo sale el frontmatter.

## E. Alcance del cambio

El único punto a tocar es el filtro y la construcción del path. Todo lo demás
del lector (parseo, manejo de errores, `VaultUnreadableError`, el skip con log)
se conserva.

## F. Preguntas abiertas para la Fase 1

1. **¿Retrocompatibilidad?** ¿Leer SOLO `projects/*/registry.md`, o TAMBIÉN los
   `projects/*.md` sueltos por si algún vault viejo los tiene? El vault actual
   no tiene ninguno válido en el nivel plano.
2. **Los 4 directorios sin `registry.md`**: ¿se saltan en silencio, se loguean
   como hoy, o son un error? Son residuos de pruebas de mount.
3. **`ProjectRepository`/otros lectores**: ¿hay otro sitio que asuma el esquema
   plano? Verificar `projectReader.ts` y `layerReader.ts` antes de congelar.

## G. Lo que este fix DESBLOQUEA (el retorno real)

Con 0 proyectos no se puede hacer click en ninguno, así que **la ruta
`/projects/:name` es inalcanzable hoy**. Ahí vive, ya implementado y con tests:

- **S2** — header de detalle + indicador de drift (`DriftBadge.tsx`)
- **S3** — tab Config/Overview (`ConfigCard.tsx`)
- **S4** — tab Project Layer, árbol + preview (`LayerCard`, `LayerPreview`, `LayerTabContent`)

`ProjectDetailShell.tsx:14` ya define `type ActiveTab = "config" | "layer"`.

**Un fix acotado devuelve tres stories completas de trabajo ya hecho.**

## H. Gates (6, nunca pipeados; `--no-cache` obligatorio por PF-1)

Baseline actual: **706 tests** (583 backend + 123 frontend), los 6 en exit 0.
No correr `npm install`. `npm run build` sigue bloqueado por PF-3.
