# Context digest — S9-C: paridad visual con el prototipo

> Pre-extraído por el ORQUESTADOR el 2026-08-29 del artifact `bd634131`, leído
> este run. Todo lo de abajo es **verbatim del prototipo**, no reconstruido.

## A. El problema `[VERIFICADO]`

S9-B resolvió la **estructura** (jerarquía por regiones derivada del mount, orden
por fase, cero ids cableados). Pero la **presentación** quedó muy por debajo del
prototipo. El usuario: *"ya lo veo mejor pero no está igual… el prototipo que
habías planteado era mejor"*.

Y no es decoración: el tier de modelo, los permisos y las skills precargadas son
**información de gobernanza** que hoy no se ve en ninguna pantalla del producto.

## B. El nodo — cinco datos vs uno

**Prototipo** (HTML verbatim del generador):
```js
mk(a.id, "t-"+(a.model||"opus"),
  '<div class="aid">'+a.id+'</div>' +
  '<div class="sub">'+a.model+' · '+phaseShort(a.phase)+'</div>' +
  '<div class="row">'+chips+turns+lock+mem+'</div>', ...)
```
donde:
- `chips` = hasta 2 skills **preloaded**, `'<span class="skc">◆ '+s+'</span>'`, más `+N` si hay más
- `turns` = `'<span class="mini mono">'+a.maxTurns+'⟳</span>'`
- `lock`  = `a.disallowed.includes("Write")` → `'<span class="mini lock">🛇</span>'`
- `mem`   = `a.memory` → `'<span class="mini memb">◈</span>'`

**Hoy en nuestra app:** un dot de color + el id. Nada más.

## C. El color codifica el TIER DE MODELO, no el agente `[VERIFICADO]`

```css
.node.t-fable  { border-color: var(--leg); box-shadow: 0 0 14px #e8a33d40 }
.node.t-opus   { border-color: var(--epi); box-shadow: 0 0 11px #a35de838 }
.node.t-sonnet { border-color: var(--rar); box-shadow: 0 0 12px #3f9be038 }
.node.t-haiku  { border-color: var(--com); box-shadow: 0 0 11px #58c06b33 }
.node.t-fable .aid { color: var(--leg) }   /* … idem por tier */
```
Un vistazo dice **qué agentes son los caros**. Nuestro dot por agente no comunica nada.

## D. Paleta del prototipo (verbatim)

```css
--ground:#0d0a13  --panel:#171021  --panel2:#201730  --line:#372b4a
--ink:#efe6d2     --dim:#a196a8    --faint:#6f6480   --gold:#e8b23c
--leg:#ffb84d     --rar:#6cb8f2    --com:#86dd98     --epi:#c084fc
--ok:#7fd6c9      --deny:#e0705f   --sk:#cbb36a      --cmd:#9d8fd8
```
Mapeo tier→color: `fable→--leg` · `opus→--epi` · `sonnet→--rar` · `haiku→--com`.
**Decisión para Fase 1:** ¿se añaden como tokens nuevos a `tokens.css` o se mapean
a los de S12? Los componentes **nunca** codifican un color: siempre `var(--…)`.

## E. Estilo del nodo y sus piezas (verbatim)

```css
.node { width:200px; border-radius:10px;
  background: linear-gradient(180deg,var(--panel2) 0%, var(--panel) 100%);
  border:1.5px solid var(--line); padding:9px 11px 8px; transition:box-shadow .15s }
.node:focus-visible { outline:2px solid var(--gold); outline-offset:3px }
.node .aid { font-family:"Spline Sans Mono",monospace; font-weight:600; font-size:13.5px }
.node .sub { font-size:9.5px; letter-spacing:.07em; text-transform:uppercase; color:var(--faint) }
.node .row { display:flex; gap:5px; margin-top:6px; flex-wrap:wrap }
.skc  { font-family:"Spline Sans Mono"; font-size:8.5px; color:var(--sk);
        background:#141019; border:1px dashed #8a6f3555; border-radius:4px; padding:1px 5px }
.lock { color:var(--deny) }   .memb { color:var(--ok) }
.node.sel     { box-shadow:0 0 0 2px var(--gold), 0 0 26px #e8b23c55 }
.node.dimmed  { opacity:.2 }
.node.skillnode { width:auto; max-width:190px; padding:4px 9px; border-radius:999px;
                  border:1px dashed #8a6f35; background:#1b1526 }
.node.cmdnode   { width:150px; border-color:var(--cmd); border-style:dashed }
```

## F. Aristas — 4 tipos, animadas, con arco de ida y vuelta

```css
@keyframes flow { to { stroke-dashoffset:-16 } }
.edge        { fill:none; stroke:#584a70; stroke-width:1.8; opacity:.8 }
.edge.rel    { stroke-dasharray:9 7; animation:flow .9s linear infinite }
.edge.cond   { stroke-dasharray:5 7; animation:flow 1.5s linear infinite }
.edge.cmd    { stroke:#7a68a8; stroke-dasharray:3 6; animation:flow 1.8s; opacity:.45 }
.edge.sedge  { stroke:#8a6f35; stroke-width:1.1; stroke-dasharray:2 4; opacity:.5 }
.edge.hot    { stroke:var(--gold); opacity:1; stroke-width:2.6; animation-duration:.45s }
.edge.dimmed { opacity:.08 }
.elabel      { font-size:10.5px; font-weight:700; fill:#8d81a0 }
@media (prefers-reduced-motion: reduce) { .edge { animation:none !important } }
```

**Curvas Bézier con arco recíproco (verbatim del generador):**
```js
let bow = 0;
if (pairSet.has(e.b+">"+e.a) && pairSet.has(e.a+">"+e.b) && !e.cls.includes("sedge"))
  bow = (e.a < e.b ? 1 : -1) * 26;          // <-- ida y vuelta a lados opuestos
if (o === "h") {
  const k = Math.max(40, Math.abs(x2-x1)*0.45), s = x2>x1 ? 1 : -1;
  d = `M ${x1} ${y1} C ${x1+s*k} ${y1+bow}, ${x2-s*k} ${y2+bow}, ${x2} ${y2}`;
} else { /* idem en vertical con k=max(36, …) */ }
```
Etiqueta al medio: `mx=(x1+x2)/2, my=(y1+y2)/2-7+bow*0.6`, con fondo `.ebg`.

## G. Hover / selección (verbatim)

`clearSelection()` = *"estado por defecto: TODO encendido, nada atenuado"*.
Al seleccionar: el nodo toma `.sel`, sus aristas `.hot`, y **todo lo no relacionado
recibe `.dimmed`** (nodos a `opacity:.2`, aristas a `.08`).

## H. Regiones y tipografía

```css
.region     { border:1.5px dashed #3b2f52; border-radius:14px; pointer-events:none }
.region .rl { position:absolute; top:-9px; left:14px; background:var(--ground);
              padding:0 8px; font-size:10px; letter-spacing:.2em;
              text-transform:uppercase; color:var(--faint); font-weight:800 }
```
Fuentes: **Cinzel 900** (títulos), **Alegreya Sans** (cuerpo), **Spline Sans Mono**
(ids y datos). El prototipo las carga de Google Fonts.

## I. Datos ya disponibles en el contrato — NO hace falta backend

`AylluAgent` ya trae `model`, `maxTurns`, `tools`, `disallowed`, `memory`, `desc`,
`phase`, y ahora `region`/`cyclePhase`. `skillLinks` ya trae `{agent, skill, kind}`
con `kind: "preloaded" | "uses"`, y `commands` trae `agents[]`/`skills[]`.
**Todo lo que el nodo rico necesita ya viaja.** Este ciclo es frontend puro.

## J. Fuera de alcance (decisión previa del usuario, sigue vigente)

- **Skills como satélites** del agente dueño: el usuario eligió "paridad completa",
  NO la opción que incluía mover las skills. Se quedan en su región.
- NO `localStorage`, NO `zustand`, NO botón "Reordenar" (Q3 de S9).
- `firePulse` (pulso viajero) y la capa viva = Ola C, otro ciclo.

## K. Estado base

Rama `feat/integration-s1-s9`, commit `f45921e`. **755 tests** (604 backend +
151 frontend), los 6 gates en exit 0. Gates con `--no-cache` (PF-1); no correr
`npm install`; nunca pipear un gate.
