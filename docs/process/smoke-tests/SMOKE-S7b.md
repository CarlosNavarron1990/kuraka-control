# SMOKE-S7b — capa jade, procedencia, diff y markdown

> Phase 6.8 mandatory runtime smoke. **GREEN.** Ejecutado 2026-09-04 en navegador
> real (Playwright) contra el vault REAL en solo lectura. **0 errores de consola**
> en las tres pantallas. PF-1 resuelto: sin rodeo de `cacheDir`, config normal.

## §13 — store re-medido ANTES de abrir el navegador

Obligatorio: el store MUTA durante el ciclo (tres veces en dos dias). Al momento
del smoke, 9 proyectos con overrides (camisassis 64 · sie-integraciones 12 ·
sie-v2 10 · adela 3 · bol-cert 3 · petsuite 3 · dbcanvas 2 · trackingunidades 1 ·
wacertificadonodeudor 1). Capa jade: 5 proyectos / 36 ficheros.

## Verificado en pantalla

**Story A — capa jade con procedencia** (`guai-home-marketplace`):
- Badge **jade** con su consecuencia: "fragmentos aditivos al prompt — el agente
  SIGUE recibiendo mejoras del framework"; **gold** con la opuesta. Orden
  jade -> gold, como se congelo.
- Los 11 agentes con sus lineas (`final-auditor` 270, `architect-reviewer` 182 —
  coinciden con la medicion previa al codigo).
- Referencias a ciclos como chips, tres estados por color. `REQ-20260722-DD-ILG`
  en gris = la UNICA sin resolver, que coincide con la medicion independiente
  del orquestador (27 refs -> 19 resueltas / 7 ambiguas / 1 sin resolver).
- La deriva se DECLARA: "Leido de /Users/xmn/Desarrollos/GuaiHome/... — copia en
  rama `feature/DD-1159-panel-cache-redis`".
- Estado vacio de gold correcto y explicado.

**Story D — diff** (`sie-integraciones`, `agents/story-refiner.md`):
- Cabecera `@@ −1,248 +1,170 @@`; signos `+`/`−` EN EL TEXTO, no solo color
  (WCAG 1.4.1); cero colores literales.
- **Sin la linea fantasma** del marcador `\ No newline at end of file` (fix F3).
- Contenido revelador: sie-integraciones le quito a `story-refiner` el `maxTurns`,
  los `skills`, la seccion *Workflow Position* y el protocolo de digest — le
  arranco la integracion con el pipeline. Eso explica el `Δ −78` mucho mejor que
  el numero.
- Caso que justifica la story: `clean-cases` y `run-tests` marcan
  "diverge · **Δ +0 lineas**" — mismo recuento, contenido distinto. La fila sola
  parecia decir que no cambio nada.

**Story F — markdown** (cuerpo del RETRO de guai-home):
```
h2: 7 · tablas: 3 · li: 4 · img: 0 · pre dentro de .md-body: 0
```
**3 tablas en un solo RETRO** justifican `remark-gfm` con dato vivo (la estimacion
previa era 14% de ficheros). **0 `<img>`**: la mitigacion ENMIENDA-E1 se sostiene
sobre contenido real.

## El hallazgo que solo aparece midiendo

El parser GFM es **superlineal**. Medido por el orquestador con el `micromark` del
propio repo:

| tamano | tabla GFM | texto plano |
|---|---:|---:|
| 16 KiB | 75 ms | 6 ms |
| 32 KiB | 203 ms | 6 ms |
| 64 KiB | 796 ms | 14 ms |
| 128 KiB | **2.549 ms** | 33 ms |

8x el tamano -> **34x el tiempo**, mientras el texto plano crece lineal. Y
`MAX_READ_BYTES` es **1 MiB**, 8x el peor caso medido: un `.md` con una tabla
grande congelaba la pestana.

Corregido con `MD_RENDER_MAX_BYTES = 64 KiB` como **early return en
`markdown.tsx:66`, ANTES del `<Markdown>`**: por encima de la cota el parser es
**inalcanzable**, no solo evitado. Medicion del agente sobre 128 KiB:
**1.075,4 ms -> 0,001 ms**.

Nadie lo habria deducido leyendo el codigo.

## Gates en el momento del smoke

backend **827/827** · frontend **333/333** · pytest **29 passed / 7 skipped** ·
los seis gates en exit 0 · gate de huerfanos 0.

Arranque del ciclo: 741 / 273.

**Veredicto de Fase 6.8: GREEN.**
