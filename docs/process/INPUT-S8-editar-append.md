# INPUT S8 — botón de editar la capa jade

Material pre-flow. Decisión del usuario el 2026-09-03: **editar SOLO la capa jade,
en ciclo propio**. Medido por el orquestador; ninguna cifra estimada.

## Por qué ciclo propio y no un añadido

**S7, S7b y todo lo anterior han sido de SOLO LECTURA**: cero `writeFile`, cero
`spawn`, verificado con gate en cada ciclo. Un botón de editar convierte la app en
algo que **escribe en los proyectos del usuario**. Eso no es una story más:
estrena `WriteFirewall` en este flujo y exige Fase 5.5 seria, no acotada.

## El mapa de gobernanza (adr-006 · lista blanca de escritura)

| Fichero | ¿Escribible? | Alcance S8 |
|---|---|---|
| `<proyecto>/.claude/project/agents/*.append.md` | **SÍ** — en la lista blanca | **DENTRO** |
| `<vault>/retro-triage/*.md` | SÍ — en la lista | fuera (ya tiene su flujo) |
| `<vault>/agents/*.md` (gold) | solo con **token de confirmación humana** | **FUERA** — decisión del usuario |
| `<vault>/projects/*/cycles/*/RETRO-*.md` | **NO** | **FUERA, y no debe serlo** |
| `<vault>/projects/*/overrides/**` | **NO** | **FUERA, y no debe serlo** |

**Por qué los dos últimos no deben ser editables, aunque se puedan ver:**

- Un **RETRO es registro histórico** de lo que ocurrió en un ciclo. Editarlo
  falsifica el historial que alimenta `detect-patterns`, que hoy analiza 15 retros
  y cuyos contadores (FP-2 = 6 ciclos, P10 = 6) dependen de que nadie los retoque.
- El **store de overrides es una instantánea** de lo que el proyecto tiene montado.
  Editar ahí haría que el store mienta sobre el proyecto real — y además el
  siguiente `kuraka-backup.py` lo sobrescribe, así que la edición se perdería
  en silencio.

## Superficie (medida 2026-09-03)

**5 proyectos · 36 ficheros `.append.md`**, solo bajo `agents/`
(`skills/` y `commands/` dan 0):

| Proyecto | ficheros | líneas |
|---|---:|---:|
| guai-home-marketplace | 11 | 1.539 |
| petsuite | 8 | 462 |
| kuraka-control | 6 | 96 |
| clinica-dental-2026 | 6 | 84 |
| sie-integraciones | 5 | 194 |

El mayor son **270 líneas** (`final-auditor.append.md` de guai-home).

## Lo que S7b ya dejó pagado

- `boundedRead.ts` — lectura acotada, error tipado, `stat.isFile()`, **nunca trunca**.
- `readLayerFile` — lectura contenida en 6 pasos, auditada en S4, **ya sirve estos
  cuerpos hoy** (`/layer/file?path=agents/<x>.append.md` → 200).
- `registryPathProbe` — precedente de tocar **fuera del vault** con guard de
  `isAbsolute`, aprobado por Fase 5.5.
- Render markdown con garantías (sin HTML crudo, `img` neutralizado).

## Los problemas duros que S8 tiene que resolver

1. **Escritura atómica.** Un fallo a mitad no puede dejar el `.append.md` truncado:
   es un fragmento de prompt que los agentes cargan en cada ciclo.
2. **El fichero puede haber cambiado en disco** mientras se editaba (un `mount`, o
   el propio usuario). Hace falta detección de conflicto, no un "el último gana".
3. **La ruta del registry puede mentir.** S7 lo hizo visible: `kuraka-control`
   apunta a una copia en rama `test/overrides-drift-badge` con HEAD del
   2026-07-07. **Escribir en la copia equivocada es peor que leerla.** El guard de
   deriva pasa de informativo a **bloqueante**.
4. **Copia de seguridad antes de escribir**, y decidir dónde vive.
5. `WriteFirewall` no tiene hoy `<proyecto>/.claude/project/**` ejercitado en este
   flujo: hay que verificar que la lista blanca se aplica de verdad, con control
   positivo, no asumirlo.

## Línea base al abrir S8

Se fija al abrir el ciclo. Al cerrar S7b: **821 backend / 312+ frontend**, seis
gates en 0, gate de huérfanos vivo, PF-1 resuelto (`--no-cache` innecesario,
`npm install` disponible).
