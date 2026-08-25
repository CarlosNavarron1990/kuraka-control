# SMOKE-REQ-20260824-INT2 — el registry lee el esquema correcto (Fase 6.8)

**Fecha:** 2026-08-24 · **Rama:** `feat/integration-s1-s9`
**Ejecutor:** orquestador, Chromium real vía Playwright MCP, contra el vault real

## 1. Outcome sentence

> Al cerrar, `/projects` lista los proyectos reales del vault y se puede entrar
> al detalle de cualquiera con sus tabs de Config y Project Layer.

## 2. Veredicto: **PASS**

## 3. Verificado

| # | Afirmación | Resultado |
|---|---|---|
| 1 | `/api/projects` devuelve los proyectos del vault | ✅ **28**, `empty: false` (antes 0) |
| 2 | Se listan con sus metadatos | ✅ stack detectado, estado, versión, badge de gobernanza |
| 3 | El detalle es alcanzable | ✅ click → `/projects/clinica-dental-2026` |
| 4 | **S2** — indicador de drift | ✅ badge `not pinned` junto al de gobernanza |
| 5 | **S3** — tab Config | ✅ lee el `kuraka.config.yaml` REAL: arquitectura `presentation → state → domain-service → data → http`, store `signals`, naming `spanish`, límites `file 700 · fn 60` |
| 6 | **S4** — tab Project Layer | ✅ árbol real de `.claude/project`: `agents/`, `conventions/`, `lessons-learned/` (LL-001…LL-006) |
| 7 | **S4** — preview de archivo | ✅ `conventions/architecture.md` renderiza su contenido real ("Angular 19 standalone, lazy-first, feature-sliced…") |
| 8 | Errores de consola | ✅ **0** en las cuatro pantallas |
| 9 | Los 6 gates | ✅ exit 0 · **709 tests** (586 backend + 123 frontend) · `grep -ci failed` = 0 |

## 4. La verificación que ningún test podía dar

Todos los tests usan fixtures temporales. La única prueba de que el fix sirve es
llamar al repositorio contra el **vault real**:

```
proyectos: 28
[ 'adela | unknown', 'antigravity | unknown', 'bol-cert-no-deudor | unknown' ]
[projectRegistry] skipped kuraka-codex-final-hkucvl: no registry.md
[projectRegistry] skipped kuraka-codex-mount-gwycb1: no registry.md
[projectRegistry] skipped kuraka-codex-verify-euceqs: no registry.md
[projectRegistry] skipped parplus-src-package-json-2-appparplus-slugified: no registry.md
```

28 proyectos y exactamente 4 líneas de skip en el formato congelado — coincide
con el freeze (32 directorios, 28 con `registry.md`, 4 residuos de mount).

## 5. Lo que este fix DESBLOQUEÓ

Tres stories ya implementadas y hasta hoy inalcanzables, porque sin proyectos en
la lista no había forma de llegar a `/projects/:name`:

- **S2** header de detalle + drift · **S3** tab Config · **S4** layer browser + preview

## 6. Hallazgo del gap de alcance (registrado, ya resuelto)

La verificación de consumidores de la Fase 1 grepeó `backend/src` y **no**
`backend/tests`. `backend/tests/projects.test.ts` escribía fixtures planas en 4
sitios y sus 20 aserciones quedaron rojas tras el fix. El desarrollador **paró y
reportó** en vez de expandir el alcance en silencio; se autorizó una adenda al
freeze y se migró con el mismo patrón 1:1, sin tocar una sola aserción
(`git diff | grep -c "^[+-].*expect("` = **0**).

**Clase nueva de la familia de falsos negativos:** el patrón de grep era
correcto; el **ámbito** estaba incompleto. El par CAL calibra que un instrumento
pueda disparar, pero no que se lo apunte a todo el árbol relevante.

## 7. Nota sobre el drift

Los 28 muestran `v0.3.4` mientras la suite actual es `1.1.0`, así que el
indicador de S2 los marca a todos. El indicador funciona; el dato está viejo —
es **FU-1** (el mount `--update` no reescribe la versión), ya registrado.

## 8. Evidencia

`int2-projects.png` · `int2-detail.png` · `int2-layer.png` · `int2-preview.png`
