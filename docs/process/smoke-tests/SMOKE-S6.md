# SMOKE-S6 — tabs RETRO + Telemetria (runtime)

> Phase 6.8 mandatory runtime smoke. **GREEN con 2 defectos encontrados y ruteados
> a fix-run.** Ejecutado 2026-08-31 en navegador real (Playwright) contra el vault
> REAL en modo **solo lectura** — el ciclo entero no escribe: I-4 verificado en
> Fase 5 (`grep writeFile|mkdir|rm|spawn|exec` sobre los 3 modulos = 0 matches,
> control positivo: 2 hits en `writeFirewall.ts`).

## Provenance de la ruta (T9 — reproducida, no citada)

Ruta de produccion que nombra el REQ: `GET /api/projects/:name/cycles`.
Declarada en el cuerpo en `backend/src/routes/projects.ts:242`, montada bajo
`/api` en `backend/src/index.ts:38`. La ruta golpeada por el navegador coincide:

```
68. [GET] http://localhost:5173/api/projects/guai-home-marketplace/cycles => [200] OK
```

## Trampa encontrada ANTES del smoke: servidor rancio

El backend que estaba corriendo (pid 33000) devolvia `HTTP 404` con el HTML por
defecto de Express para una ruta que SI existia en el codigo.

**Correccion (S7):** en su momento atribui la causa a "no estaba en modo watch".
Esa causa NO estaba verificada y probablemente es falsa: `backend/package.json:8`
declara `"dev": "tsx watch src/index.ts"`. El `ps` en que me base solo mostraba el
proceso HIJO (el que ejecuta `index.ts`), no el padre vigilante — lo mas plausible
es que el watcher padre hubiera muerto dejando al hijo huerfano. El HECHO observable
(404 en ruta existente) se mantiene; la causa queda como no determinada. De haber ido directo al navegador, los tabs habrian salido vacios y el
defecto perseguido habria sido inexistente.

**Leccion:** antes de un smoke, verificar que el proceso vivo sirve el codigo
actual — no que exista un proceso escuchando en el puerto.

## Datos servidos (coinciden con la medicion independiente del vault)

| Metrica | Endpoint en vivo | Medicion independiente |
|---|---:|---:|
| ciclos | 62 | 62 |
| con telemetria | 51 | 51 |
| runs | 700 | 700 |
| runs con `budget_ok` | 693 | 693 |
| `phase` no-string tras curacion | 0 | (7 en crudo) |

Payload 1.915.793 bytes en **51 ms**. Tres fuentes coincidentes: conteo Python
sobre el vault, ejecucion del servicio real via tsx, y el endpoint HTTP.

## Verificado en pantalla

- **RETRO**: 62 filas, orden descendente (2026-08-28 primero), req monoespaciado,
  badge "Sin veredicto" en los 36 ciclos sin veredicto (**el caso mayoritario**,
  no un borde), un `HIGH` real, punto de telemetria jade/gris, branch, disclosure.
- **Telemetria**: `51 / 62` · `700 runs` · `102.174.799 tokens` · **`84%` con
  denominador visible `582 de 693 runs`** (F5 del freeze: nunca un % pelado).
  Barras por fase con color solo por token; `Fase 3.9` y `6.8` con 0 tok en
  neutro.
- **Una sola peticion** tras cambiar RETRO -> Telemetria (F1 del code review
  verificado en navegador real, no solo en jsdom).
- Tab **Agentes** sigue inerte (render sin rol de boton).
- Consola: **0 errores**.

## Defectos encontrados por el smoke (invisibles para los 233 tests)

**S6-SMOKE-1 — orden de fases incorrecto.** `telemetryStats.ts:92-95` asigna
`POSITIVE_INFINITY` a toda etiqueta no numerica, asi que `4a`/`4b`/`5-fix` caen
detras de TODAS las numericas. Observado: `… 6.7 · 6.8 · 4a · 4b · 5-fix`.
`4a` debe ir entre `3.9` y `5`.

**S6-SMOKE-2 — las filas de RETRO no forman columnas.** `RetroTabContent.tsx:88`
usa `minWidth: 220px` + `flexShrink: 0`, de modo que el `<code>` crece con el
contenido; con REQs de largo dispar cada fila arranca la fecha en otra x y el
badge flota (medido a x≈683/759/781/817).

**Por que ningun test los atrapo:** jsdom no tiene motor de layout (S6-SMOKE-2) y
ninguna fixture mezclaba etiquetas numericas con sufijadas (S6-SMOKE-1). Esta es
la razon de existir de la Fase 6.8.

## Re-verificacion tras el fix-run (navegador, 2026-08-31)

Ambos defectos re-comprobados EN PANTALLA por el orquestador, no por informe:

- **S6-SMOKE-1 resuelto.** Orden observado:
  `1 · 2 · 2.5 · 3 · 3.9 · 4a · 4b · 5 · 5-fix · 5-migration · 5.5 · 6 · 6.5 …`
  = el orden real del pipeline. Aparecio ademas `5-migration`, una etiqueta que
  el primer pase no mostraba, colocada correctamente entre `5-fix` y `5.5`.
- **S6-SMOKE-2 resuelto.** Fecha, badge, punto y branch caen en la misma x en
  todas las filas; el req trunca con elipsis y conserva `title`.

Gates re-corridos por el orquestador tras el fix: lint 0 · typecheck 0 ·
test 0 · **234/234** · sin apariciones de `failed`. AC-T4 [ENMIENDA-4] sobre el
arbol final: **0 lineas de asercion** con cifra del vault.

**Veredicto de Fase 6.8: GREEN.**
