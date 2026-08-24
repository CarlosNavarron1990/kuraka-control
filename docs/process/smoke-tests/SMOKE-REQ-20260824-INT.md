# SMOKE-REQ-20260824-INT — Producto integrado (Fase 6.8)

**Fecha:** 2026-08-24 · **Rama:** `feat/integration-s1-s9` · **Commit:** `6f4ba83` (merge, 2 padres)
**Ejecutor:** orquestador, Chromium real vía Playwright MCP, contra el vault real

---

## 1. Outcome sentence bajo prueba (verbatim del REQ §2)

> **Cuando este ciclo cierre, el usuario abre la app y ve el menú completo
> (Proyectos, RETRO Triage, Agentes), navega a "Agentes" y llega al mapa
> `/ayllu` funcionando con datos vivos del vault — con las suites de ambas
> ramas verdes en la misma rama.**

## 2. Veredicto

**PASS.** La frase se cumple entera. Un hallazgo MEDIO **preexistente** (INT-2)
no la falsifica: no lo introdujo este merge y no toca la navegación.

## 3. Verificado

| # | Afirmación | Resultado |
|---|---|---|
| 1 | Menú completo | ✅ OBSERVAR (Resumen · Proyectos · **Agentes**) · DESARROLLAR · MEJORAR · SISTEMA |
| 2 | Click en "Agentes" → `/ayllu` | ✅ navega, y el ítem queda **activo** con su barra dorada |
| 3 | `/ayllu` **dentro** del shell (INT-1) | ✅ el mapa renderiza con el menú presente — antes se perdía |
| 4 | Datos vivos en el mapa | ✅ nodos del vault real, aristas direccionales |
| 5 | RETRO Triage | ✅ **6 findings** reales, badges de gobernanza (dorado framework / jade project) y severidad |
| 6 | Endpoints de ambas ramas | ✅ `/api/health`, `/api/ayllu/map`, `/api/projects`, `/api/triage` → **200** |
| 7 | Errores de consola | ✅ **0** en las tres pantallas |
| 8 | Suites conviviendo | ✅ **706 tests** (583 backend + 123 frontend) desde un baseline de 53 + 28 |
| 9 | Los 6 gates | ✅ exit 0, y `grep -ci failed` = **0** en ambos logs (T7) |

## 4. Comandos

```
npx tsx backend/src/index.ts                          # :5174, vault real
npx vite --config <scratchpad>/vite.smoke.config.mjs  # :5173 (cacheDir redirigido, PF-1)
```
Navegador: `/projects` → click "Agentes" → `/ayllu` → `/triage`.

## 5. Hallazgos

### INT-2 (MEDIO, PREEXISTENTE — no lo causó este merge)

**La pantalla Proyectos muestra 0 de 32 proyectos.**

El backend loguea `[projectRegistry] skipped INDEX.md / README.md: invalid or
missing required fields`, y la UI dice *"No projects registered in the vault yet"*.

**Causa raíz — drift de esquema, no un bug:**

- `backend/src/repositories/projectRegistry.ts:53` filtra
  `e.isFile() && e.name.endsWith(".md")` — es decir, **archivos sueltos**
  `<vault>/projects/*.md`.
- El vault migró al **esquema unificado de directorios**:
  `projects/<slug>/{layer,state,cycles,overrides}`. Hay **32 directorios** de
  proyecto, cada uno con su **`registry.md` adentro**.
- Los únicos `.md` sueltos que quedan son `INDEX.md` y `README.md`, que
  correctamente se rechazan por no tener frontmatter de proyecto.

**El dato existe; el lector busca un nivel más arriba.**

**Atribución:** preexistente. El lector viene de `be2d476` (commit de S1) y este
merge no lo tocó (`git diff b6047d4..HEAD -- projectRegistry.ts` solo lo suma
como archivo nuevo a esta rama). El vault evolucionó **después** de que S1 se
implementó — de hecho, `kuraka-backup.py` de la Fase 7 de S9 escribió a
`projects/kuraka-control/`, o sea el esquema nuevo.

**Fix propuesto (fuera de este ciclo):** que `projectRegistry` lea
`projects/*/registry.md` además de (o en vez de) `projects/*.md`. Es una story
propia con su REQ: cambia el contrato de lectura del registry, que es la
pantalla principal del producto.

### SMOKE-1 (heredado de S9, sigue abierto)
El encuadre inicial del grafo sigue mostrando pocos nodos; el sidebar reduce
aún más el ancho del lienzo. Sin cambios respecto de S9.

## 6. Componentes ejercitados

Vault real → `projectRegistry` / `triageReader` / `aylluRepository` → services →
`createApp()` con los 3 routers → Express `:5174` → proxy Vite → react-query →
`AppShell` + `ProjectsPage` / `TriagePage` / `Ayllu` → grafo.

**NO ejercitado:** `npm run build` (PF-3, `packages/contracts/dist` es root-owned);
detalle de proyecto y acciones de triage (fuera del alcance de integración).

## 7. Evidencia

- `int-projects.png` — menú completo, Proyectos activo, estado vacío (INT-2)
- `int-agentes-ayllu.png` — **Agentes activo + `/ayllu` dentro del shell** (INT-1 resuelto)
- `int-triage.png` — RETRO Triage con 6 findings y ambos colores de gobernanza
