# Context digest — S6: tabs RETRO + Telemetría del detalle de proyecto

> Pre-extraído por el ORQUESTADOR el 2026-08-31. Todo reproducido por comando.

## A. El síntoma reportado y su causa `[VERIFICADO]`

El usuario entra al detalle de `guai-home-marketplace` y "no ve el avance, retros
ni nada". Son **tres causas distintas**, no una:

| Tab | Estado | Causa |
|---|---|---|
| Config | vacío | **La app funciona**: ese proyecto NO tiene `kuraka.config.yaml`. `projectReader.ts:82` lee `path.join(projectPath, "kuraka.config.yaml")`; el archivo no existe en `/Users/xmn/Desarrollos/GuaiHome/Guai_Home_Marketplace`. |
| Project Layer | con datos | Funciona. Es lo único que se ve, y muestra `.claude/project/agents/` — de ahí "solo están los agentes". |
| **RETRO** | gris | **NUNCA IMPLEMENTADO** |
| **Telemetría** | gris | **NUNCA IMPLEMENTADO** (story S6 del build order) |
| **Agentes** | gris | NUNCA IMPLEMENTADO (fuera de este ciclo) |

`ProjectDetailShell.tsx:14` → `type ActiveTab = "config" | "layer"` (solo 2).
`:21` → `const INERT_TAB_LABELS = ["RETRO", "Telemetría", "Agentes"]`, renderizados
con `aria-disabled="true"` y `opacity: 0.6`.

## B. Cobertura del dato en los 26 proyectos registrados `[VERIFICADO]`

```
directorio existe        17 / 26     (9 apuntan a /private/tmp o discos desmontados)
con kuraka.config.yaml   10 / 26     <- por eso Config queda vacío en 16
con .claude/             16 / 26
con .claude/project/     10 / 26     <- por eso Layer queda vacío en 16
```
`guai-home-marketplace` tiene layer pero NO config: explica exactamente lo que se ve.

## C. LO QUE SÍ EXISTE Y NO SE MUESTRA — el objetivo del ciclo

El avance de un proyecto **no vive en su config: vive en sus ciclos**.

`<vault>/projects/<slug>/cycles/<REQ>/` contiene, por ciclo:
- `meta.yaml` — claves presentes en los **187** ciclos del vault:
  `project, req, archived_at, source_retro, has_telemetry, verdict` (187/187);
  `branch` (158/187), `suite_version` (102/187) → **los dos últimos son opcionales**
- `RETRO-<REQ>.md` — presente en **187/187**
- `<REQ>-telemetry.json` — **ausente en 97 de 187** (`has_telemetry` lo declara)

Forma de `telemetry.json`: `{req_name, mode, runs[]}`. Claves de `run` medidas
sobre 992 runs reales: `phase` (992), `agent` (992), `total_tokens` (990),
`tool_uses` (989), `duration_ms` (977), `budget_ok` (936), `produced` (905),
`mode` (878), `status` (626). **Todo salvo phase/agent es opcional en la práctica.**

Volumen de `guai-home-marketplace` (el mayor): **62 ciclos**, 50 telemetrías,
**689 runs**.

## D. Peso y tiempo — MEDIDOS, no estimados `[VERIFICADO]`

Leer los 174 archivos del proyecto mayor y serializar todo a JSON:

```
leer del disco : 48.2 ms
serializar     :  6.1 ms
TOTAL          : 54.3 ms      payload 2.19 MB
```

**Decisión del usuario: se carga TODO en una lectura**, incluidos los cuerpos de
los RETRO. Fundamento: es localhost (sin red real) y `adr-003` ya decidió que el
vault ES el store, leído fresco por request — optimizar contra esa decisión sería
contradecir la arquitectura con la evidencia en contra.

Palanca futura, explícitamente NO construida (adr-003 la deja anotada): si el
volumen creciera un orden de magnitud, un índice invalidado por el watcher.

## E. Lo que ya existe y hay que reutilizar

Endpoints actuales: `/ayllu/map`, `/ayllu/doc/:kind/:id`, `/projects`,
`/projects/:name`, `/projects/:name/layer`, `/projects/:name/layer/file`, `/triage`.
**Ninguno sirve `cycles/`.** Falta backend, no solo UI.

Patrones a reutilizar (probados en S9):
- **Contención de paths** (`aylluRepository.ts`): regex de basename antes de
  construir el path, realpath en ambos lados, `lstat` para symlinks. `:name` es
  input de usuario que llega al filesystem.
- **Router factory** `createXRouter({ vaultRoot })` — `env.vaultRoot` está
  congelado al importar, así que inyectar es obligatorio para poder testear.
- `import fs from "node:fs"` **namespace**, o `vi.spyOn` no intercepta.

## F. Restricciones vigentes

- `PRODUCT.md`: bilingüe español-primero, WCAG 2.2 AA, teclado, foco visible,
  `prefers-reduced-motion`.
- Nunca codificar un color: siempre `var(--…)`.
- Ningún test fija conteos del vault real (62/187/689): relativos a la fixture.
- Caps: `max_file_loc: 400` (backend), `max_frontend_file_loc: 300`, `max_function_loc: 50`.
- **Fuera de alcance**: el tab Agentes, limpiar el registro (9 entradas muertas),
  y mejorar los estados vacíos de Config/Layer.

## G. Estado base

Rama `feat/integration-s1-s9`, commit `b4bbbec`. **804 tests** (604 backend +
200 frontend), 4 gates en exit 0.
Gates con `--no-cache` (PF-1 sigue abierto, 4º ciclo); no correr `npm install`;
nunca pipear un gate.

---

## §D — Correccion de cifras (orquestador, T9 / R-CUERPO)

El informe de Fase 4a declaro `50 con telemetria / 689 runs`. **Es falso.**
Reproducido dos veces de forma independiente (conteo Python sobre el vault, y
ejecucion del servicio real `getProjectCycles` via tsx), `guai-home-marketplace`:

| Metrica | Valor verificado |
|---|---|
| ciclos | 62 (`empty: false`) |
| con telemetria | **51** (no 50) |
| runs totales | **700** (no 689) |
| runs con `total_tokens` | 696 -> **4 sin tokens** (rotulo F5) |
| runs con `budget_ok` | 693 -> **84% de 693** (denominador visible F5) |
| tipos de `phase` en crudo | 693 str · 5 int · 2 float = **7 no-string** |

Los 51 ficheros cumplen el patron del propio backend (`*-telemetry.json`), estan
en dirs de ciclo distintos, y los 51 parsean a objeto con `runs` lista: no hay
fichero descartado. **El backend es correcto; la cifra del informe no lo era.**

Consecuencia: el smoke 6.8 asevera 51/700/84%-de-693, NUNCA 50/689. Un smoke
construido sobre la cifra citada habria fallado contra codigo correcto.
Los 7 `phase` no-string corroboran el hallazgo del architect (9 globales, 7 aqui).
