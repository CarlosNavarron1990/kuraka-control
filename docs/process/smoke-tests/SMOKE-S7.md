# SMOKE-S7 — pestaña Agentes (overrides) + badge de deriva

> Phase 6.8 mandatory runtime smoke. **GREEN.** Ejecutado 2026-09-02 en navegador
> real (Playwright) contra el vault REAL en solo lectura. **0 errores de consola.**

## PF-1 dejo de ser molestia y paso a BLOQUEO

El primer intento dio **pagina en blanco**. Causa reproducida, no supuesta:

```
node_modules            owner=root      (usuario actual: xmn)
touch node_modules/.vite/_probe   ->  NO puede escribir
consola: 504 (Outdated Optimize Dep) @ /node_modules/.vite/deps/zod.js
```

Vite no puede reescribir su cache de dependencias optimizadas, sirve `zod` rancio
con 504 y la app **no monta**. Hasta ahora PF-1 solo obligaba a `--no-cache` en los
gates; ahora **impide renderizar la aplicacion**.

Rodeo aplicado: config temporal DENTRO de `frontend/` (los plugins no resuelven
desde el scratchpad) con `cacheDir` redirigido a un directorio escribible. El
fichero se BORRO al terminar; el proceso vite sigue vivo sin necesitarlo.
**Residuo verificado: ninguno.**

Arreglo real, pendiente del usuario (5o ciclo):
`sudo chown -R xmn:staff node_modules backend/node_modules frontend/node_modules packages/contracts/dist`

## §13 — el store se re-midio ANTES de abrir el navegador

Obligatorio porque el store MUTA durante el ciclo. Medicion del momento del smoke:
9 proyectos con overrides (camisassis 64 · sie-integraciones 12 · sie-v2 10 ·
adela 3 · bol-cert 3 · petsuite 3 · dbcanvas 2 · trackingunidades 1 ·
wacertificadonodeudor 1). **guai-home-marketplace = 0.**

## Verificado en pantalla

**`sie-integraciones` — caso poblado.**
- Nota de cabecera bilingue: "Un override es una copia entera del fichero:
  mientras exista, no recibe mejoras del framework" + linea EN.
- "Plataforma: claude · snapshot 2026-09-01 · capturado hace 1 dia".
- **Agentes (2)**: `jira-ticket-sync` "diverge del baseline actual" **Δ +66 lineas**,
  hash `395011dfac68`; `story-refiner` **Δ −78 lineas**, `352cea645fc9`.
  Ambos deltas COINCIDEN EXACTO con la medicion independiente del orquestador
  al abrir el ciclo (+66 / −78) y el hash con el del MANIFEST.
- **Skills (8)**: todas "sin baseline (custom)" — el caso mayoritario.
- **Comandos (2)**.

**`guai-home-marketplace` — caso vacio (el que vera el usuario).**
- "Este proyecto no tiene overrides" / *"This project has no overrides"* + pista
  "Se capturan al montar (`kuraka-mount.py`) y al cerrar Phase 7".
- NO se pinta como error. Explica por que esta vacio y de donde vendrian.

**Badge de deriva (Story C, cabecera — no dentro del tab).** El fix F1 verificado
en vivo: nombra **las dos ramas**, no la fecha.
- sie-integraciones: "copia en rama `feature/DD-864-baremos-caser` · ultimo
  respaldo desde `feature/DD-1154-GuaiHome-outbound-states`"
- guai-home: "copia en rama `feature/DD-1159-panel-cache-redis` · ultimo respaldo
  desde `feature/DD-1156-paginas-legales`"

**Hallazgo para el usuario:** la deriva del registry NO es un caso aislado.
Confirmados **al menos tres** proyectos derivados: kuraka-control,
guai-home-marketplace y sie-integraciones.

## Gates en el momento del smoke

backend **741/741** · frontend **273/273** · los seis gates en exit 0.

**Veredicto de Fase 6.8: GREEN.**
