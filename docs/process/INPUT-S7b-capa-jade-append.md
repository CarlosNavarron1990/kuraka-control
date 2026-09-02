# INPUT S7b — la mitad JADE de la pestaña Agentes

Material pre-flow medido por el orquestador el 2026-09-02, al cerrar S7.
**Todo con comando; ninguna cifra es estimada.**

## Por qué existe este ciclo

El usuario pidió ver "las modificaciones que se han hecho sobre los agentes para
ajustar el agente al proyecto específico". S7 entregó la mitad **gold**
(overrides del store del vault) y aplazó la **jade** (`.append.md` del propio
proyecto). Para `guai-home-marketplace` —su proyecto de referencia— la mitad
entregada está VACÍA y la aplazada tiene 11 ficheros. **El usuario lo detectó
mirando la pantalla.** S7b entrega lo que faltaba.

## El bloqueo que justificaba el aplazamiento YA NO EXISTE

Aplacé la mitad jade porque leer ficheros de proyecto disparaba **SEC-3**.
**S7 cerró SEC-3** (Story B). Disponible y probado en producción:

- `backend/src/repositories/boundedRead.ts` — `readTextBounded` / `readBufferBounded`
  con cota de 1 MiB, `stat.isFile()` contra FIFO, error tipado, **nunca truncado**
  (el `throw` precede al `readFile`: es estructural, no una regla).
- `backend/src/repositories/registryPathProbe.ts` — **ya lee fuera del vault**
  (`.git/HEAD`) con esa primitiva, pasó Fase 5.5 y quedó APROBADA.
- Guard de `isAbsolute` sobre la ruta del registry (fix F5 de S7).

O sea: el trabajo de seguridad ya está pagado. S7b es reuso.

## Superficie medida (2026-09-02)

| Proyecto | ficheros | líneas | citan un ciclo |
|---|---:|---:|---:|
| guai-home-marketplace | **11** | **1.539** | **11 de 11** |
| petsuite | 8 | 462 | 7 |
| kuraka-control | 6 | 96 | 0 |
| clinica-dental-2026 | 6 | 84 | 1 |
| **total** | **31** | — | — |

**Solo existe `.append.md` bajo `agents/`**: `skills/` y `commands/` dan 0 ficheros
en los 4 proyectos. El alcance es agentes, no las tres categorías.

## Lo que hace valiosa esta capa: la PROCEDENCIA

Los `.append.md` citan el ciclo que los originó. Instancias reales:

```
final-auditor.append.md:52   "Audita también al ORQUESTADOR (Q-J, RETRO-REQ-20260812 — 2.º ciclo)"
code-reviewer.append.md:46   "Rationale: REQ-20260721 (Cycle 2 RBAC) — durante la ventana de
                              revisión un subagente disparó un git merge no intencionado"
```

La pregunta que la vista debe contestar no es solo *"¿qué se le añadió a este
agente?"* sino **"¿qué ciclo lo provocó?"**. Ahí está el valor: conecta el ajuste
con el fallo que lo motivó.

## Diferencia semántica con la mitad gold (no la borres en la UI)

| | gold — override | jade — `.append.md` |
|---|---|---|
| Qué es | copia ENTERA del fichero | fragmento ADITIVO al prompt |
| Efecto | **congela** el agente: deja de recibir mejoras | sigue recibiendo mejoras |
| Dónde | `<vault>/projects/<slug>/overrides/` | `<proyecto>/.claude/project/agents/` |

Un override es una **deuda**; un `.append.md` es una **mejora acumulada**. La UI no
debe presentarlos como lo mismo.

## Trampas medidas

1. **La ruta del registry puede mentir.** `kuraka-control` da 6 ficheros porque su
   `path:` apunta a una copia en rama `test/overrides-drift-badge` con HEAD del
   2026-07-07; la copia real tiene 7. **Los conteos jade heredan la deriva que
   S7 acaba de hacer visible** — la vista debe reconciliarlas o decir cuál lee.
2. **9 de 26 rutas registradas no existen** en disco. Ruta muerta es estado normal.
3. Los ficheros son grandes para ser fragmentos de prompt (270 líneas el mayor):
   decidir si se renderiza el cuerpo completo, un resumen o una divulgación.

## Línea base al abrir S7b

**741 tests backend · 273 frontend**, seis gates en 0.
`--no-cache` obligatorio, y **PF-1 ya impide renderizar la app** (Vite no puede
reescribir su caché de deps): sin el `chown`, el smoke necesita el rodeo de
`cacheDir` documentado en `SMOKE-S7.md`.
