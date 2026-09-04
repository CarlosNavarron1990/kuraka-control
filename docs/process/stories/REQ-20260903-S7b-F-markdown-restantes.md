# S7b-F — completar el render de markdown en los 3 sitios restantes

> **Nota de procedencia (R-ESPEJO).** Esta story se AÑADIÓ después del freeze y se
> implementó antes de documentarse: el usuario detectó, mirando la pantalla, que
> la Story E solo había arreglado `LayerPreview` y que **otros tres sitios seguían
> pintando markdown en crudo**. Se documenta a posteriori por el orquestador para
> que los artefactos reflejen las SEIS stories que el código entrega, no cinco.
>
> **No reabrió el freeze**: los tres campos (`retro`, `rationale`, `raw`) ya
> existían en los contratos (`cycles.ts:46`, `index.ts:189`, `index.ts:334`).
> La story cambia cómo se PINTAN, no el contrato — por eso fue barata.

## Contexto

`SCHEMA-FROZEN-REQ-20260903-S7b.md` §6 y los invariantes I-E de la Story E se
aplican **igual** aquí: mismo componente, mismas garantías.

## Sitios (verificados en el cuerpo por el orquestador antes de abrir la story)

| Fichero | Qué pintaba en `<pre>` |
|---|---|
| `components/RetroTabContent.tsx:136` | `cycle.retro` — el cuerpo entero del RETRO |
| `components/graph/PromptViewer.tsx:72` | `data.raw` — agentes, skills y comandos |
| `routes/TriageDetailPage.tsx:218` | `rationale` — el contrato lo dice: `// raw md` |

**NO es un sitio a corregir:** `OverrideDiffView.tsx:111` conserva `<pre>` a
propósito — un diff necesita alineación monoespaciada.

## Criterios de aceptación

| # | Criterio |
|---|---|
| AC1 | `MD_COMPONENTS` + plugins se extraen a un módulo compartido; **una sola definición** |
| AC2 | `LayerPreview` consume el módulo compartido; sus tests previos pasan **sin tocarlos** |
| AC3 | Los tres sitios renderizan markdown por ese módulo |
| AC4 | Las garantías de I-E se cumplen en **todos** los consumidores por construcción: sin HTML crudo, `img` → texto, `a` con `rel="noopener noreferrer"` |
| AC5 | `PromptViewer`: decisión razonada y explícita sobre verbatim vs render |
| AC6 | Bilingüe español primero, WCAG 2.2 AA; un encabezado renderizado sigue siendo encabezado para tecnología asistiva |
| AC7 | Colores solo por token; tema claro y oscuro |

## Entregado

- `frontend/src/lib/markdown.tsx` (85 LOC) — `MD_COMPONENTS`, `MarkdownBody`,
  `MD_RENDER_MAX_BYTES`. **Cinco** consumidores.
- `PromptViewer`: **toggle Crudo/Renderizado con "Crudo" por defecto** (AC5).
  Razón: el componente existe para mostrar el texto EXACTO que recibe el modelo,
  y un test congelado (`GraphCanvas.test.tsx` S3.18) lo compara byte a byte.
  Renderizar por defecto habría colapsado líneas en blanco e indentación —justo
  lo que necesita quien depura un prompt— y habría obligado a tocar ese test.
  **Verificado: `GraphCanvas.test.tsx` quedó intacto.**

## Verificado en el smoke 6.8

Cuerpo del RETRO de guai-home: **7 `h2` · 3 tablas · 4 `li` · 0 `img` · 0 `pre`**
dentro de `.md-body`. Las 3 tablas justifican `remark-gfm` con dato vivo; los
0 `img` confirman la mitigación sobre contenido real.

## Hallazgo posterior (Fase 5.5) que esta story hizo posible

Al centralizar el render en un solo sitio, la revisión de seguridad pudo medir su
coste: el parser GFM es **superlineal** (128 KiB → 2.549 ms frente a 33 ms de
texto plano) y `MAX_READ_BYTES` es 1 MiB. Se corrigió con `MD_RENDER_MAX_BYTES`
como early return **antes** del parser. **Un solo sitio que arreglar es la razón
de que la corrección costara cinco líneas** en vez de cinco parches.
