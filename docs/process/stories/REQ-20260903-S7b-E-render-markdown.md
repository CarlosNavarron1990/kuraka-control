# REQ-20260903-S7b-E: `LayerPreview` renderiza los `.md` como markdown con `react-markdown` — seguro por construcción, sin HTML crudo

> Fuente: decisión del usuario en el gate de Fase 3 (2026-09-03) + `SCHEMA-FROZEN-REQ-20260903-S7b.md`
> §1 D6/D8, §5, §6, §7 (I-E1..I-E5), §9 CAL-E. Escrita por `architect-reviewer` (Fase 2.5 omitida).
> Solo frontend (4b). Va ANTES de A (A monta `LayerPreview` en la sección jade y su smoke debe ver markdown).
> `LayerPreview` sirve HOY el tab Project Layer (`LayerTabContent.tsx:85`): esto es cambio en superficie existente.

## Description

Como responsable del framework, quiero que el cuerpo de un fichero `.md` del layer (incluidos los
`.append.md` de la capa jade) se lea como documento —títulos, listas, tablas, código— y no como un
`<pre>` de 270 líneas. El contenido sale de ficheros en disco de proyectos: un `.md` con `<script>` o un
`<img onerror>` NO debe ejecutarse nunca. `react-markdown` construye nodos React desde el AST y no tiene
camino a `innerHTML`: la seguridad es estructural (misma familia que `boundedRead`, donde el `throw`
precede al `readFile`). `dangerouslySetInnerHTML` queda explícitamente rechazado.

## Acceptance Criteria

| # | Criterio | Verificación |
|---|---|---|
| AC1 | `frontend/package.json` gana `react-markdown@^10.1.0` y `remark-gfm@^4.0.1` (medido: +84 y +18 paquetes; decisión y porqué en freeze §1 D8). `npm install` normal (PF-1 resuelto; sin `--no-cache`) | `package-lock.json` actualizado; `npm ls react-markdown remark-gfm` |
| AC2 | `LayerPreview.tsx`: cuando `data.content` no es null y `selectedRel.endsWith(".md")` → `<Markdown remarkPlugins={[remarkGfm]} components={MD_COMPONENTS}>{data.content}</Markdown>` dentro de un contenedor `.md-body`; cualquier otra extensión (`.py`, `.gitkeep`, `.yaml`…) → el `<pre>` ACTUAL sin cambios. `MD_COMPONENTS` es una `const` a nivel de módulo (no dentro del render) | RTL: `.md` con `# T` → `getByRole("heading", { level: 1, name: "T" })`; `scripts/x.py` → `querySelector("pre")` con `textContent` verbatim |
| AC3 | Sin HTML crudo: NO se usa `rehype-raw`, ni `dangerouslySetInnerHTML`, ni `skipHtml`, ni se sobreescribe `urlTransform`. El HTML embebido se muestra como TEXTO escapado (comportamiento por defecto, verificado en el freeze §1 D6) | CAL-E (freeze §9): `grep -rnE 'dangerouslySetInnerHTML\|rehype-raw\|rehype-stringify\|skipHtml' frontend/src` → exit 1; `grep -n urlTransform LayerPreview.tsx` → 0 |
| AC4 | Tests de seguridad (sello EC: el estímulo entra por `content`): `<img src=x onerror="alert(1)">` → `querySelector("img")` null y el texto `<img` visible; `[x](javascript:alert(1))` → `a.getAttribute("href") === ""`; `![t](http://x/y.png)` → 0 `<img>` y texto `[imagen: t — http://x/y.png]` | 3 tests RTL |
| AC5 | `MD_COMPONENTS`: `img` → `<span>[imagen: {alt} — {src}]</span>` (ninguna carga de red desde contenido de terceros, freeze ENMIENDA-E1); `a` → `<a href target="_blank" rel="noopener noreferrer">` | tests AC4 + `a[rel]` |
| AC6 | Qué NO cambia (I-E4/I-E5): props `{ name, selectedRel }`; query key `["layerFile", name, selectedRel]`; `retry` no-retryable; los estados `nothing-selected`, `loading`, `too_large`, `binary`, `forbidden`, `not-found` y sus textos; el header con `selectedRel`; `LayerTabContent.tsx` sin diff | los 4 tests no-contenido de `LayerPreview.test.tsx` intactos; `git diff LayerTabContent.tsx` vacío; `LayerTabContent.test.tsx` verde sin cambios |
| AC7 | Los 2 tests de contenido actuales (`LayerPreview.test.tsx:82-108`) se SUSTITUYEN por los de AC2 (con markdown `# …` es un `<h1>`, no texto en `<pre>`); se añaden AC4. Ningún otro test se toca | diff del test = esos bloques |
| AC8 | Estilo por tokens en `.md-body` (`theme/tokens.css` o `<style>` scoped): `h1–h4` `var(--text)`, párrafos `var(--text-2)`, `code`/`pre` sobre `var(--surface-2)`, `table`/`hr` con `var(--border)`, tablas con `overflow-x: auto`; NUNCA colores literales; `/showcase` muestra un `.md` de ejemplo con tabla y código | inspección + smoke 6.8 |
| AC9 | `LayerPreview.tsx` ≤ 300 LOC; `renderContent` ≤ 120; ninguna función lógica > 50 | `wc -l` |

## API Contract

Sin cambio (`/layer/file` intacto).

## Files to Create/Modify

| File | Action | Description |
|---|---|---|
| `frontend/package.json` · `package-lock.json` | MODIFY | `react-markdown`, `remark-gfm` |
| `frontend/src/components/LayerPreview.tsx` | MODIFY | rama `.md` + `MD_COMPONENTS` |
| `frontend/src/components/LayerPreview.test.tsx` | MODIFY | 2 tests sustituidos + 3–4 nuevos |
| `frontend/src/theme/tokens.css` (o estilo scoped) | MODIFY | `.md-body` |
| `frontend/src/routes/Showcase*.tsx` (el que exista) | MODIFY | ejemplo `.md` |

## Dependencies

Ninguna. A (4b) la asume hecha.

## Technical Notes

- Salida ejecutada del freeze (§1 D6): `<script>` → `&lt;script&gt;` texto; `javascript:`/`data:` → `href=""`; tabla GFM → `<table>`; la ÚNICA petición de red del render por defecto era `<img src=http://…>` — de ahí AC5.
- `react-markdown@10` y `remark-gfm@4` son ESM-only: compatibles con `moduleResolution: Bundler`, Vite 5 y vitest 2 (jsdom). No hace falta `deps.inline`.
- Si el usuario retira `remark-gfm` en el gate (−18 paquetes), quitar el plugin y el test de tabla; nada más cambia.

## Confidence: HIGH
