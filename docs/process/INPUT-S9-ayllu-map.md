# Entrada pre-flow — S9: El mapa del ayllu

> **Qué es este documento.** El material que el orquestador `/kuraka` necesita
> ANTES de la Fase 1: el requerimiento y el *solution outline* validable, con
> rutas reales verificadas en el código (no adivinadas), según
> `skills/kuraka.md` §"Solution outline". No es el REQ — ese lo produce
> `po-analyst` en la Fase 1.
>
> **Origen:** `<vault>/ROADMAP-AYLLU-MAP.md` (análisis de encaje) + prototipo
> navegable publicado 2026-08-22. **Preparado:** 2026-08-23.

---

## 1. Requerimiento

Construir la vista **`/ayllu`**: un grafo interactivo que muestre el sistema
Kuraka montado en este proyecto —agentes, sus relaciones de relevo, sus skills
y los comandos— leído **en vivo del filesystem del vault**, donde cada nodo
abre el **prompt `.md` completo** del agente/skill/comando que representa.

Esto materializa la story **S9 ("Agentes catalog + agent detail (governance)")**
del build order de `docs/discovery/spec-v1.md` §6, reencuadrada: el catálogo
plano se convierte en grafo navegable y el detalle gana el visor de prompt.

**Alcance de este ciclo: solo la Ola A (mapa estático).** La gobernanza por
proyecto (Ola B) y la capa viva (Ola C / S8) son ciclos posteriores.

---

## 2. Outcome sentence (se verifica igual en la Fase 6.8)

> **Cuando este ciclo cierre, el usuario puede abrir `/ayllu` y ver los 23
> agentes montados con sus relevos y skills leídos del vault real, y abrir el
> prompt completo de cualquiera de ellos — sin que ningún dato esté hardcodeado
> en el frontend.**

---

## 3. Implementation steps (superficies reales, en orden de ejecución)

Rutas verificadas en el repo el 2026-08-23.

| # | Superficie | Acción | Nota |
|---|---|---|---|
| 1 | `packages/contracts/src/index.ts` | MODIFY | Añadir esquemas zod `AylluMap`, `AylluAgent`, `AylluEdge`, `AylluSkill`, `AylluCommand`, `AylluDoc`. **Y arreglar `AgentKey`**: hoy enumera 16 agentes y el vault monta 23 — la validación rechazaría los 7 on-demand. Evaluar dejar de ser enum cerrado (un agente nuevo en el vault no debe romper el backend) |
| 2 | `frontend/src/theme/tokens.css` | MODIFY | Hoy define 16 tokens `--ag-*`; faltan los 7 restantes + un `--ag-default` de respaldo (`AgentCard` resuelve `var(--ag-${key})` dinámicamente) |
| 3 | `backend/src/services/ayllu-map.ts` | CREATE | Parseo en vivo con `gray-matter` (ya en dependencias) del frontmatter de `<vault>/agents/*.md` + los marcadores del cuerpo (`**Phase:**`, `**Receives from:**`, `**Delivers to:**`, `**Trigger:**`; referencias con backticks = aristas), `<vault>/skills/*.md`, `<vault>/commands/*.md`. El vault ya está resuelto en `backend/src/config/env.ts` (`env.vaultRoot`) |
| 4 | `backend/src/routes/ayllu.ts` | CREATE | `GET /api/ayllu/map` (grafo, **sin** prompts) · `GET /api/ayllu/doc/:kind/:id` (el `.md` crudo bajo demanda; `kind ∈ agent\|skill\|command`). Espejar el patrón de `backend/src/routes/health.ts` |
| 5 | `backend/src/index.ts` | MODIFY | Montar el router: `app.use("/api", aylluRouter)` junto a `healthRouter` |
| 6 | `frontend/src/routes/Ayllu.tsx` | CREATE | La vista: canvas pan/zoom, nodos arrastrables, aristas con flujo direccional, ficha lateral, visor de prompt |
| 7 | `frontend/src/components/graph/*` | CREATE | Componentes del grafo. **Reutilizar el design system de S12** (`AgentCard`, `GovernanceBadge`, tokens) en lugar de estilos nuevos |
| 8 | `frontend/src/App.tsx` | MODIFY | Añadir `<Route path="/ayllu" element={<Ayllu />} />` y enlace desde Landing (junto al de `/showcase`) |
| 9 | tests | CREATE | Backend: parseo (agente con/sin marcadores, agente nuevo no rompe). Frontend: render del grafo con un `AylluMap` fixture. **Test de contrato**: la salida de `python3 <vault>/kuraka-map.py --out` debe coincidir con la del endpoint para el mismo vault |

---

## 4. Decisión de arquitectura a resolver en Fase 3

**¿El backend parsea los `.md` en TypeScript, o invoca `kuraka-map.py` como
subproceso?** Los ADR vigentes empujan distinto:

- **ADR-003 (live-fs-read)** — las lecturas las hace el backend en vivo por request.
- **ADR-005 (script-subprocess-boundary)** — el backend no reimplementa lógica
  de scripts del vault… pero su alcance declarado son las **acciones de
  gobernanza**, no las lecturas.

**Propuesta a validar por `architect-reviewer`:** parseo directo en TS
(es lectura, no acción; no depende de que el vault montado traiga
`kuraka-map.py`; evita un subproceso por request en la vista más navegada),
**con test de contrato** contra `kuraka-map.py` como mitigación de divergencia.
`kuraka-map.py` (vault) queda como implementación de referencia y CLI offline.

---

## 5. Explícitamente FUERA de este ciclo

- **Gobernanza por proyecto** (tinte framework vs override, diff del override,
  selector de proyecto) — Ola B, ciclo posterior; necesita S1/S2.
- **Capa viva** (nodos que se encienden, SSE, watcher de `HOOK-LOG.jsonl`) —
  Ola C / story S8; requiere revisar antes `adr-004-live-state-watcher`.
- **Edición de prompts desde la UI** — toca el write-firewall (ADR-006); no se
  abre aquí.
- **Barras de presupuesto / telemetría por nodo** — depende de S6.
- Cualquier cambio en el vault (`kuraka-map.py`, hooks) — este ciclo es
  solo-lectura sobre el vault.

---

## 6. Preguntas abiertas (entran a GATE0 de la Fase 1)

1. **`AgentKey`**: ¿se regenera como enum de 23, o se abre a `z.string()`
   validado contra el mapa? (afecta a `AgentCard`, que hoy tipa `agentKey`).
2. **Colores de los 7 agentes nuevos**: ¿los define el diseño (paleta S12) o se
   derivan del tier de modelo (fable/opus/sonnet/haiku)?
3. **Layout del grafo**: ¿posiciones calculadas por el front, o persistidas por
   usuario en `localStorage` (zustand) con botón "Reordenar"?
4. **`kuraka.lock` desincronizado**: dice `kuraka_version: 0.3.4` / `mounted_at:
   2026-06-07`, pero `.claude/.kuraka-mount-manifest.json` ya trae
   `suite_version: 1.1.0` (mount del 2026-08-23). El lock no lo actualiza el
   modo `--update`. ¿Se corrige en este ciclo (es el dato que S2 usará para el
   indicador de drift) o se abre como follow-up al vault?

---

## 7. Estado verificado del entorno (pre-flight adelantado)

Comprobado el 2026-08-23 antes de abrir el ciclo:

- **Framework montado al día**: 23 agentes, 28 skills (formato `SKILL.md`),
  4 hooks + 2 scripts cableados en `.claude/settings.json`, manifest
  `suite_version: 1.1.0` con 85 baselines.
- **`validate-kuraka.sh`**: 0 errores, 0 warnings.
- **Arnés estructural** (`python3 -m pytest tests/kuraka/`): 26 pasan, 0 fallan.
- **Hooks probados contra este proyecto**: `gate_integrity` bloquea
  `npm -w backend run test | tail` (exit 2) y deja pasar el comando sin pipe;
  `orchestrator_guard` bloquea escrituras del orquestador en `backend/` (exit 2),
  deja pasar las de subagentes y las de `docs/`.
- **Referencia visual**: prototipo navegable del grafo (artifact `bd634131`).

**Pendiente del pre-flight formal (Fase 3.9)**: correr y registrar el
`baseline_red` de los 6 comandos gate reales (backend y frontend × lint,
typecheck, test) — este proyecto tiene dos workspaces, así que son 6 líneas
base, no una.
