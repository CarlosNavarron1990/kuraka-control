# Context digest — Ciclo de integración S1–S5c + S9

> Pre-extraído por el ORQUESTADOR el 2026-08-24 (rules/17 T1, regla 19).
> Todo lo de abajo fue **reproducido por el comando indicado**. No re-derives
> nada marcado `[VERIFICADO]`: citalo y seguí.

## A. La situación `[VERIFICADO]`

Dos ramas **hermanas**, ambas nacidas del cierre de S12:

| Rama | Commits desde el ancestro | Contiene |
|---|---:|---|
| `origin/feat/s1-registry-projects` | 39 | AppShell (menú), Projects, ProjectDetail, Triage, writeFirewall |
| `feat/s12-design-system` (base de S9) | 7 | design system S12 + `/ayllu` |

- Ancestro común: `git merge-base` → **`92317ac`** (cierre de S12).
- Nada mergeado a `main`.
- Rama de integración ya creada: **`feat/integration-s1-s9`** desde `b6047d4`.

## B. CORRECCIÓN DE UNA VERIFICACIÓN DEFECTUOSA DEL ORQUESTADOR

El outline presentado al usuario afirmó **"0 conflictos reales"**. **Era falso.**

- Causa: se simuló con `git merge-tree` y se buscaron marcadores con
  `grep "^<<<<<<<"`. El formato *legacy* de `merge-tree` los emite con prefijo
  de diff (`+<<<<<<<`), así que ese patrón **no podía coincidir nunca**.
- El grep correcto sobre el MISMO archivo devuelve **9 marcadores**.
- Es un `0 matches` sin control positivo — precisamente lo que R-CONTROL
  prohíbe, y el séptimo caso de esta familia en el proyecto.

**El dato real (merge ejecutado y luego abortado): 8 hunks en 5 archivos de código.**

## C. Los conflictos REALES, con su contenido `[VERIFICADO]`

Todos son **de agregación**: cada rama añadió su bloque en el mismo punto.
**Resolución esperada = UNIÓN de ambos lados**, salvo donde se indique.

| Archivo | Hunks | Qué choca | Resolución |
|---|:--:|---|---|
| `packages/contracts/src/index.ts` | 1 | bloque de schemas Ayllu (S9, +104/−19) vs schemas de projects/triage (S1–S5c, +180/−2) | UNIÓN |
| `backend/src/index.ts` | 2 | `import createAylluRouter` vs `createProjectsRouter`/`createTriageRouter`; y sus `app.use` | UNIÓN de los 3 routers |
| `frontend/src/App.tsx` | 2 | `import Ayllu` vs `ProjectsPage`/etc.; y `<Route path="/ayllu">` vs las 6 rutas | UNIÓN de las 7 rutas |
| `frontend/src/theme/tokens.css` | 1 | el comentario que S9 reescribió vs el de S1–S5c | UNIÓN de tokens; **conservar la redacción de S9** (prohíbe fijar el número) |
| `backend/eslint.config.js` | 2 | **ambas ramas crearon el archivo entero** | **ELECCIÓN/FUSIÓN**, no unión ciega |
| `docs/process/agent-retrospectives/RETRO-LATEST.md` | 0 | puntero simbólico | apuntar al RETRO más nuevo |

Detalle textual capturado en el scratchpad (`conflicts.txt`).

## D. Riesgos verificados como BAJOS (no re-verificar)

- **`AgentKey`** — S9 lo abrió de enum(16) a `z.string().regex(...)`. En S1–S5c
  se consume en **un solo archivo**: `AgentCard.tsx:1,6` (mismo archivo, misma
  forma que en esta rama). El typecheck con string abierto ya pasó en S9-1.
  Comando: `git grep -n "AgentKey" origin/feat/s1-registry-projects -- "*.ts" "*.tsx"`.
- **Dependencias** — **cero** deps nuevas en S1–S5c. La única diferencia es
  `globals@^14.0.0`, añadida por S9-0 y ya *hoisted* en el árbol.
  **El merge NO necesita `npm install`** (importante: PF-1 sigue abierto).
- **Patrón de inyección** — **convergencia independiente**: S1–S5c ya usa
  `createProjectsRouter({ vaultRoot })` / `createTriageRouter({ vaultRoot })`,
  la misma decisión que el freeze D5 de S9 (`createAylluRouter(vaultRoot)`).
  Única diferencia: **objeto vs posicional**. Unificar es cosmético.

## E. El slot del menú ya existe `[VERIFICADO]`

`AppShell.tsx` (rama S1–S5c) declara el grupo OBSERVAR así:

```js
{ label: "Resumen" },
{ label: "Proyectos", href: "/projects" },   // S1, implementado
{ label: "Agentes" },                         // <-- SIN href: placeholder inerte
```

`/ayllu` **no reemplaza nada**: llena el ítem `Agentes`, que hoy es texto muerto.
El spec define S9 como *"Agentes catalog + agent detail (governance)"*.

## F. Divergencia semántica que el auto-merge resolvería MAL

`.claude/project/conventions/typescript.md` evolucionó en ambas ramas:

- **S1–S5c** tiene: *rendering de fechas externas* `[S5a]` y *React type imports*.
- **Esta rama** tiene: la sección **Control bytes in text artifacts** `[RETRO-S9]`.

Un merge que se quede con un lado **pierde el otro**. Debe **unir las tres reglas**.
Respaldo de la versión local en el scratchpad (`premerge-backup/`).

## G. Archivos untracked que bloquean el merge `[VERIFICADO]`

42 archivos (docs de S1–S5c presentes localmente sin commitear) impiden arrancar
el merge. **40 son byte-idénticos** al contenido remoto (borrarlos no pierde nada);
**2 difieren**: `typescript.md` (ver §F) y `RETRO-REQ-20260625-S5b-2.md`.
Los 42 están respaldados en `premerge-backup/` y **restaurados** en el árbol.

Procedimiento para Fase 4: respaldar → remover los untracked bloqueantes →
`git merge --no-commit --no-ff origin/feat/s1-registry-projects` → resolver los 6 →
reconciliar §F → gates.

## H. Volumen del merge `[VERIFICADO]`

`64 files changed, 17730 insertions(+), 23 deletions(-)` en la superficie de código.

## I. Suites que deben convivir

- S1–S5c: **26** archivos `*.test.*`
- S9 (esta rama): **81** tests (53 backend + 28 frontend)
- Post-merge deben pasar **ambas**, sin que ninguna rama pierda cobertura.

## J. Gates (6, nunca pipeados; el hook `gate_integrity` bloquea el pipe)

```
npm -w backend  run lint
npm -w backend  run typecheck
npm -w backend  run test -- --no-cache
npm -w frontend run lint
npm -w frontend run typecheck
npm -w frontend run test -- --no-cache
```

**`--no-cache` es obligatorio**: `node_modules` es root (PF-1), y sin ese flag
vitest sale 1 aunque todo pase. **No correr `npm install`** — fallaría.
`npm run build` sigue bloqueado (PF-3): no es gate de este ciclo.
