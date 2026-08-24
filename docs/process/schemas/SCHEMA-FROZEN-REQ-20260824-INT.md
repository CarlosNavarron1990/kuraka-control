# SCHEMA-FROZEN — REQ-20260824-INT (integración S1–S5c + S9)

**FROZEN AT 2026-08-24T00:00:00Z — NO CHANGES DURING IMPLEMENTATION**

Phase 3 architect review + freeze del ciclo de integración. **La Fase 4
implementa desde ESTE documento**; donde difiera del texto del REQ §6.1 o de
las stories, gana este documento — cada divergencia es un ruling registrado
(R1–R10), no un descuido. No hay base de datos (adr-003); la superficie
congelada es la resolución exacta de los 6 conflictos, la reconciliación
documental, el procedimiento de merge y el oráculo de verificación de Fase 5.

Evidencia: digest `DIGEST-INT-s1-s9.md` (citado, no re-derivado) + lecturas
directas de ambos lados hechas en esta fase (2026-08-24), cada una con su
comando. Ancestro común `92317ac`; lado local = `HEAD` de
`feat/integration-s1-s9`; lado remoto = `origin/feat/s1-registry-projects`.

---

## 0. Rulings R1–R10 (vinculantes)

| # | Ruling |
|---|--------|
| **R1** | **K2 NO es "unión de imports + app.use".** El `backend/src/index.ts` remoto fue refactorizado a factory `createApp()` (sin `listen` top-level, entry-guard ESM), y **dos tests remotos lo importan** (`backend/tests/projects.test.ts:22`, `backend/tests/triage.test.ts:22`) contando con que importar `index.js` NO liga un puerto. La forma local (S9, `app.listen` al importar) queda **descartada**; el archivo final es la estructura remota + el mount de ayllu DENTRO de `createApp` (§1-K2, contenido exacto). Una "unión" ingenua que conservara el `listen` top-level rompería esos 2 tests y ligaría puertos en toda la suite. |
| **R2** | **Q2 aprobada ⇒ el mount de ayllu nace ya en forma objeto** `createAylluRouter({ vaultRoot })` dentro de `createApp` — no se escribe la forma posicional y se corrige después. Enmienda A-1 registrada en `SCHEMA-FROZEN-REQ-20260823-S9.md` §10 (cuerpo primero, cabecera al final — R-ESPEJO). Blast radius verificado: 3 archivos (`routes/ayllu.ts:22`, `index.ts`, `tests/ayllu-routes.test.ts:5,58`). |
| **R3** | **K4 es más que el comentario:** el lado remoto aporta `--warning`, `--radius-card` y `--color-warning` (bloque `@theme`), ausentes de la tabla del REQ. La unión los conserva (§1-K4). Verificado por `diff` completo de ambos lados. |
| **R4** | **A7 se resuelve determinísticamente: gana el lado REMOTO.** El `RETRO-REQ-20260625-S5b-2.md` local es **byte-idéntico** a `RETRO-REQ-20260704-gold-content-apply.md` (verificado con `diff -q` → IDENTICAL): es una copia errónea del retro S5c, no una "versión más completa". Tomar la versión remota no pierde nada — el contenido local ya existe bajo su nombre correcto. |
| **R5** | **K6: gana el lado LOCAL (HEAD).** El `RETRO-LATEST.md` local es la copia completa del retro S9 (`RETRO-REQ-20260823-S9.md`), que ES el más nuevo del árbol mergeado (remoto llega solo hasta S5b-2). El remoto es un puntero de una línea (`RETRO-REQ-20260625-S5b-2.md`) — formato divergente, registrado como follow-up de estandarización (FU-8b), no se decide aquí. Fase 4: `git checkout --ours` + verificar byte-igualdad con `RETRO-REQ-20260823-S9.md`. |
| **R6** | **El oráculo de Fase 5 es de DOS lados, no "igualdad con el remoto".** 59 archivos cambiaron solo en local y 125 solo/también en remoto. Regla: cada archivo del merge debe ser igual **al lado que lo cambió**; los 6 en conflicto, iguales a este freeze (§6, comandos exactos). "Igualdad con el remoto" a secas marcaría como anomalía los cambios legítimos locales (p.ej. `AgentCard.tsx` D7, `backend/package.json` +globals) o, peor, invitaría a "corregirlos". |
| **R7** | **El set de doble-cambio real son EXACTAMENTE los 6 conflictos.** `comm -12` de ambos `git diff --name-only 92317ac..<lado>` da 13 archivos: los 6 conflictivos + 7 `SCHEMA-FROZEN-S*.md` verificados **byte-idénticos** entre lados (diff por archivo → 7× IDENTICAL). No existe auto-merge semántico silencioso en archivos de doble cambio. El riesgo residual está en acoplamientos entre archivos de un solo lado (§7). |
| **R8** | **I-7 del freeze S9 se re-pina.** Su grep congelado (`grep -rn "env.vaultRoot" backend/src` → "2 hits max") es FALSO en el árbol unido: el lado remoto usa el patrón `opts.vaultRoot ?? env.vaultRoot` en 5 services + `routes/health.ts` (16 ocurrencias verificadas). Grep re-pinado en §8 — un grep congelado que ya no puede pasar es un gate muerto (regla 10). El invariante S9 sobrevive re-scopeado a los archivos ayllu. |
| **R9** | **B3 es un no-op.** No existe test de nav en el remoto: `git ls-tree -r origin/... | grep -i "appshell\|nav"` → solo `AppShell.tsx` y `NavItem.tsx` (ningún `.test.`); el único match de "Agentes" en tests es el substring "AgentesTrabajos" de una ruta de vault (colisión de word-boundary, no una aserción). Control positivo: el mismo grep sí matchea archivos `.test.` con otro patrón. Story B no toca ningún test. |
| **R10** | **`/ayllu` renderiza SIN AppShell — aceptado este ciclo.** `Ayllu.tsx` no importa `AppShell` (grep, con control positivo sobre sus otros 7 imports); el patrón remoto es shell-por-página (`ProjectsPage`, `TriagePage`, etc. lo envuelven cada una; `Landing` tampoco lo usa). Envolver `Ayllu.tsx` está FUERA del set autorizado (sería edición de feature). El smoke 6.8 debe leer la outcome sentence así: el menú completo se ve en las páginas con shell (`/projects`, `/triage`); desde ahí se navega a "Agentes" y `/ayllu` carga el mapa con datos vivos — **la ausencia de menú dentro de `/ayllu` NO es regresión de este ciclo**. Follow-up FU-8a. |

---

## 1. F1 — Resolución congelada de los 6 conflictos

### K1 — `packages/contracts/src/index.ts` (UNIÓN estructurada)

Base = **archivo remoto completo** (255 líneas) con dos operaciones:

1. **Reemplazar** el bloque `AgentKey` remoto (comentario línea 12 + `z.enum([...16])`
   líneas 13–31) por el bloque S9 **verbatim** (local líneas 12–23):
   doc-comment adr-003 Amendment + `AGENT_KEY_PATTERN` + `AgentKey` open string
   + `export type AgentKey`.
2. **Anexar al final** el bloque Ayllu local **verbatim** (local líneas 71–162):
   `AylluDocKind`, `AylluAgent`, `AylluEdge`, `AylluSkillLink`, `AylluSkill`,
   `AylluCommand`, `AylluMap`, `AylluDoc`, `ERROR_CODE`/`ErrorCode` — con sus
   doc-comments (D3, "raw ABSENT", ERROR_CODE genérico).

Nada se elimina ni se renombra en el lado projects/triage. **Prueba de
no-colisión de símbolos** (verificada por listado de exports de ambos lados):
los sets son disjuntos; `TRIAGE_ERROR_NOT_FOUND`/`_BAD_REQUEST` (consts
remotas) y `ERROR_CODE.NOT_FOUND`/`BAD_REQUEST` (objeto S9) comparten valores
string pero son símbolos distintos — no hay redeclaración. Archivo final
estimado ≈ 345 líneas ≤ cap 400 (E6). `AgentKey` abierto: riesgo BAJO
`[VERIFICADO digest §D — único consumidor AgentCard.tsx:1,6]`, no re-verificar.

### K2 — `backend/src/index.ts` (estructura remota + mount ayllu; R1 + R2)

**Contenido final EXACTO** (la Fase 4 no improvisa):

```ts
/**
 * kuraka-control backend — Express entrypoint.
 *
 * Minimal runnable skeleton seeded by arki. Real routes (registry, project
 * detail, triage, governance runner, live SSE) arrive via /kuraka cycles per
 * the build order S12 → S1 → S2 → S3 → S4 → S5 → S7.
 *
 * Layers: route → service → repository → domain (docs/arquitectura/layers.md).
 *
 * `createApp` is a pure factory — it builds the Express app and mounts all
 * routers but does NOT call `.listen()`. This makes the app testable: tests
 * import createApp, pass a temp vaultRoot, and spin up their own http.Server.
 */
import express from "express";
import { env } from "./config/env.js";
import { healthRouter } from "./routes/health.js";
import { createAylluRouter } from "./routes/ayllu.js";
import { createProjectsRouter } from "./routes/projects.js";
import { createTriageRouter } from "./routes/triage.js";

export interface AppOptions {
  /** Override the vault root (defaults to env.vaultRoot). Useful for tests. */
  vaultRoot?: string;
}

/**
 * Pure factory — builds and returns a configured Express application.
 * Does not call `.listen()`.
 */
export function createApp(options: AppOptions = {}): express.Express {
  const vaultRoot = options.vaultRoot ?? env.vaultRoot;

  const app = express();
  app.use(express.json());

  app.use("/api", healthRouter);
  app.use("/api", createAylluRouter({ vaultRoot }));
  app.use("/api", createProjectsRouter({ vaultRoot }));
  app.use("/api", createTriageRouter({ vaultRoot }));

  return app;
}

/** Start the server when this file is the process entry point. */
function main(): void {
  const app = createApp();
  app.listen(env.backendPort, () => {
    // eslint-disable-next-line no-console
    console.log(
      `[kuraka-control] backend on :${env.backendPort} · vault=${env.vaultRoot}`,
    );
  });
}

// Only start the server when this module is run directly (not imported by tests).
// ESM equivalent of `if (require.main === module)`.
if (process.argv[1] != null && import.meta.url === `file://${process.argv[1]}`) {
  main();
}
```

Orden de mounts: health → ayllu → projects → triage (prefijos sin
solapamiento; orden no significativo, se congela por determinismo). Nota: el
mount de ayllu dentro de `createApp` hace que los tests remotos vía `createApp`
también monten `/api/ayllu/*` — comportamiento correcto (mismo composition
root). La premisa de D6(a) del freeze S9 ("no hay `createApp()`") queda
superada por el árbol unido; su aceptación no se reabre — la cobertura del
mount-line ahora la dan además `projects.test.ts`/`triage.test.ts` indirectamente.

### K3 — `frontend/src/App.tsx` (UNIÓN de 7 rutas)

Base = archivo remoto, con estas adiciones del lado S9:

1. Import: `import { Ayllu } from "./routes/Ayllu.js";` (junto a los otros imports de rutas).
2. Header doc-comment: añadir la línea `*   /ayllu             — Ayllu (S9 agent map)` a la lista de rutas.
3. En `Landing`, conservar AMBOS bloques de links: el párrafo remoto de
   `/projects` **y** el link local a `/ayllu` (`— mapa de agentes (S9)`);
   forma libre mientras ambos `<Link>` existan.
4. En `<Routes>`: las **7 rutas** — `/`, `/showcase`, `/ayllu`, `/projects`,
   `/projects/:name`, `/triage`, `/triage/:id`. Ninguna se pierde.

AC de verificación: `grep -c "<Route " frontend/src/App.tsx` → **7**.
Archivo final ≈ 95 líneas ≤ cap 300.

### K4 — `frontend/src/theme/tokens.css` (UNIÓN de tokens; R3)

El archivo final contiene, además de la base común S12:

| Origen | Debe sobrevivir |
|---|---|
| Remoto (S1–S5c) | `--warning: #e8902a;` (bloque "state colors") · `--radius-card: 10px;` (bloque "radius") · `--color-warning: var(--warning);` en `@theme` (bloque "state") |
| Local (S9) | los 7 tokens `--ag-*` adicionales (checkmarx-remediation, deploy-diagnostician, jira-ticket-sync, migration-deployability, pentest-auditor, provider-contract-validator, sentry-resolver) · `--ag-default: var(--text-3);` · **la redacción S9 del comentario** ("one per vault agent — … the count is live per adr-003 Amendment, do not restate it as a fixed number") |

El comentario remoto "16 agents, real frontmatter colors" queda **eliminado**
(fija el número — prohibido por adr-003 Amendment / I-5 del freeze S9).
ACs de verificación: `grep -c -- "--ag-" frontend/src/theme/tokens.css` → **24**
(23 agentes + default; coincide con el freeze S9 §6) · `grep -c -- "--warning"
→ ≥1` · `grep -c -- "--radius-card" → 1`.

### K5 — `backend/eslint.config.js` (fusión; Q1 confirmada, fundamento §10.1)

**Contenido final EXACTO** = archivo local (S9) con la línea 1 del remoto (el
único aporte exclusivo del lado S1–S5c es el comentario de scope más preciso):

```js
// ESLint v9 flat config — TypeScript + Node (ESM backend, no React).
// Uses typescript-eslint for .ts parsing (strict mode handled by tsc).
import tseslint from "typescript-eslint";
import globals from "globals";

/** @type {import("eslint").Linter.Config[]} */
export default tseslint.config(
  {
    ignores: ["dist/**", "node_modules/**"],
  },
  ...tseslint.configs.recommended,
  {
    files: ["**/*.ts"],
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      // TypeScript strict handles unused vars; the TS eslint rule can produce
      // false positives on type-only imports — disable the base JS rule.
      "no-unused-vars": "off",
      // Allow console for dev tooling in this early-stage project.
      "no-console": "warn",
    },
  },
);
```

Ambas configs están **probadas vivas** (REQ §10.1 — medición del orquestador,
no asunción). AC de liveness post-fusión (A3): un error real de lint hace
fallar `npm -w backend run lint` (exit 1); en verde, exit 0.

### K6 — `docs/process/agent-retrospectives/RETRO-LATEST.md` (R5)

Resolución: **lado local** (copia completa del retro S9 — el más nuevo del
árbol unido). Fase 4: `git checkout --ours` sobre el archivo y verificar
`diff -q RETRO-LATEST.md RETRO-REQ-20260823-S9.md` → IDENTICAL (si difiere,
copiar ese archivo encima). El formato puntero-de-una-línea del remoto queda
como follow-up FU-8b, no se adopta a mitad de merge.

---

## 2. F2 — Enmienda del freeze D5 de S9: **HECHA (A-1)**

Aplicada en esta fase sobre `docs/process/schemas/SCHEMA-FROZEN-REQ-20260823-S9.md`,
en orden R-ESPEJO (cuerpo primero — fila D5, firma en §4, mount line en §4,
AC 23 —, sección §10 Amendment A-1 después, aviso de cabecera al final).
Firma vigente: `createAylluRouter({ vaultRoot }: { vaultRoot: string }): Router`.
Las 2 ocurrencias restantes de la forma posicional en ese documento son
registro histórico (la fila D5 original con su marcador adyacente, y el
"What changes" de §10) — ninguna es guía vigente.

## 3. F3 — Contrato unido de `packages/contracts/src/index.ts`

Congelado en §1-K1. Además: `AGENT_KEY_PATTERN` sigue siendo **la** constante
que ruta+repositorio ayllu reutilizan (nunca regex re-declarada — freeze S9 §1);
el lado projects/triage no la consume. `AgentKey` abierto no rompe consumidores:
único consumidor `AgentCard.tsx:1,6`, misma forma en ambas ramas, typecheck
verde en S9-1 `[VERIFICADO digest §D — no re-derivado]`.

## 4. F4 — `.claude/project/conventions/typescript.md` reconciliado (verbatim)

**Contenido final EXACTO** (remoto = base + 2 reglas S5a como bullets; local
aporta la sección de control bytes; orden: bullets primero, sección `##` al final):

```markdown
# Convention — TypeScript

- `strict: true` everywhere. No `any` without a `// reason:` comment.
- **Nullability:** the config's canonical `"T | None"` means **`T | null`** in
  this codebase (prefer `null` over `undefined` for "absent"; reserve `undefined`
  for "not provided"). Parsers normalize missing frontmatter fields to `null`.
- **States are typed unions**, never magic strings (`enums_for_states: true`).
  The RETRO state machine is a discriminated union in `domain/`.
- Domain layer is **pure**: no `fs`, no `child_process`, no `process.env`.
  Unit-testable without mocks.
- Shared API shapes live in `packages/contracts` as **zod** schemas; derive TS
  types with `z.infer`. Never hand-redeclare a contract type.
- File size ≤ 400 LOC (backend) / 300 LOC (frontend); function ≤ 50 LOC.
- **Rendering external date fields:** a field whose contract type is `z.string()` and
  whose value is an external `YYYY-MM-DD` (e.g. vault frontmatter `date`) is rendered
  VERBATIM as a string. Do NOT wrap it in `new Date(...)` for display — that yields a
  verbose `toString()` and a timezone off-by-one (`2026-06-06` → "Jun 05"). [S5a]
- **React type imports** are named type-only — `import type { KeyboardEvent } from "react"` —
  never the `React.X` namespace. See review-checks/code-reviewer §8.

## Control bytes in text artifacts (RETRO-S9 D-1/D-2 — occurred twice in one cycle)
Never write RAW control bytes (esp. 0x00) into source, tests, stories, or docs.
When a cannot-occur-in-data delimiter is needed, write the ESCAPE SEQUENCE as
text ("\x00" in TS, "\u0000" in JSON) — never the byte itself. A raw NUL makes
`file` classify the artifact as binary and `grep` SILENTLY return zero matches:
a rule-19 R-CONTROL false negative aimed at every future reviewer of that file.
```

AC (A5): grep de las tres marcas — `Rendering external date fields`,
`React type imports`, `Control bytes in text artifacts` — las 3 presentes.
Tras editar: **espejo al vault en la misma sesión** (rule 16).

## 5. F5 — Procedimiento de merge (Fase 4, al pie)

1. **Respaldo**: confirmar que `premerge-backup/` (scratchpad del orquestador,
   sesión `6eb70f1d-…`) contiene los 42 untracked; si la sesión rotó, re-crear
   el respaldo con `cp -R` de los untracked ANTES de tocar nada.
2. **Remover los 42 untracked bloqueantes** del árbol (solo los que el merge
   reporta como bloqueantes; están listados en el abort previo).
3. `git merge --no-commit --no-ff origin/feat/s1-registry-projects`
   — deben aparecer EXACTAMENTE los conflictos del digest §C; un conflicto
   nuevo o faltante ⇒ STOP y reportar al orquestador.
4. Resolver K1–K5 según §1 (contenido exacto donde se da; K2 y K5 se pegan
   verbatim). K6 según §1-K6.
5. **Reconciliación documental** (antes del commit):
   a. `typescript.md` ← contenido de §4 (verbatim) + espejo al vault (rule 16).
   b. `RETRO-REQ-20260625-S5b-2.md` ← versión REMOTA (R4); mensaje de commit
      documenta: "la copia local era byte-idéntica al retro S5c
      (RETRO-REQ-20260704-gold-content-apply.md); no se pierde contenido".
   c. Restaurar del respaldo los untracked que el merge no trajo (p.ej.
      `RETRO-REQ-20260704-gold-content-apply.md` y demás docs solo-locales).
   d. `diff -r` contra `premerge-backup/` limitado a los 2 divergentes: la
      única diferencia esperada es la reconciliación decidida (A6).
6. **Verificación T9 del orquestador** (§6) antes de dar por resuelta la Story A.
7. Gates (§8) — corridos por el orquestador, nunca pipeados, `--no-cache`,
   sin `npm install`, sin `npm run build` (digest §J es ley).
8. Story B: `frontend/src/components/AppShell.tsx` (ruta **confirmada** en la
   rama remota — `git ls-tree`, control positivo 42 archivos bajo
   `frontend/src`): el ítem `{ label: "Agentes" }` (línea 17 del archivo
   remoto, grupo OBSERVAR) pasa a `{ label: "Agentes", href: "/ayllu" }`.
   Ningún otro ítem cambia. B3 es no-op (R9): no existe test de nav.
   B4 ya quedó absorbida por K2/A-1 (la firma objeto nace en el merge); el
   único edit B4 restante es `routes/ayllu.ts:22` (firma) +
   `tests/ayllu-routes.test.ts:5,58` — si la Fase 4 los resuelve en Story A
   junto con K2, Story B queda solo con el `href` (registrarlo en telemetría,
   no es desviación de scope: mismos archivos autorizados).

## 6. Oráculo de verificación de Fase 5 (R6 — corrige el R4 del REQ §9)

A costo 0 del orquestador (T9):

```bash
BASE=92317ac; REMOTE=origin/feat/s1-registry-projects
git diff --name-only $BASE..$REMOTE | sort > /tmp/rm.txt
git diff --name-only $BASE..HEAD@{antes-del-merge} | sort > /tmp/lo.txt   # o el sha pre-merge b6047d4
comm -12 /tmp/lo.txt /tmp/rm.txt   # doble-cambio: deben ser los 6 + 7 schemas idénticos (R7)
# Para cada archivo SOLO-remoto:  git diff $REMOTE -- <file>   → vacío
# Para cada archivo SOLO-local:   git diff <sha-pre-merge> -- <file> → vacío
# Los 6 conflictivos: igualdad con §1 de este freeze (los verbatim, por diff;
# los estructurales, por sus ACs de grep: 7 rutas, 24 --ag-, 3 marcas, etc.)
```

Cualquier archivo cuyo contenido final no sea igual al lado que lo cambió, y
no sea uno de los 6, es **BLOCKER de scope** (edición manual no autorizada).

## 7. Auto-mergeados marcados para inspección explícita (más allá de los 6)

| Archivo | Por qué se inspecciona | Cómo |
|---|---|---|
| `backend/tests/projects.test.ts` · `backend/tests/triage.test.ts` | Importan `createApp` de `../src/index.js` — son la prueba viva de que K2 quedó bien (y de que importar index no liga puerto) | Corren en el gate backend; si fallan, el defecto está en K2 |
| `backend/tests/health.test.ts` | Existe en ambos lados | Verificado byte-idéntico en los 3 puntos (base/local/remoto) — sin riesgo |
| `backend/package.json` | Difiere entre lados pese a "cero deps" | Verificado: remoto == base; local = base + `globals@^14.0.0`. El merge conserva local. Consistente con digest §D |
| `frontend/src/components/AgentCard.tsx` | Cambio SOLO-local (D7 fallback) del que depende el consumo remoto de `AgentKey` | Igualdad con el lado LOCAL (R6) — el merge no debe revertirlo |
| `frontend/src/components/AppShell.tsx` | Llega solo del remoto y luego recibe el único edit manual de Story B | Diff post-Story-B = exactamente la línea del `href` |
| `backend/src/routes/health.ts` | Superficie compartida `/api/health` que Landing consume; remoto la tocó | Igualdad con el lado remoto |
| 7× `docs/process/schemas/SCHEMA-FROZEN-S*.md` | Doble cambio sin conflicto | Verificados byte-idénticos entre lados (R7) — cerrado |

## 8. Invariantes del árbol unido + gates

| # | Invariante | Dónde se verifica |
|---|---|---|
| U-1 | Un solo writer: `fs.write*`/`mkdir`/`rm` de producción solo en `writeFirewall.ts`; el camino ayllu es solo-lectura (I-6 de S9 sigue) | Phase 5 grep: `grep -rn "writeFile\|mkdir\|\brm\b" backend/src --include="*.ts"` acotado a producción |
| U-2 | **I-7 re-pinado (R8):** el camino ayllu no lee env — `grep -n "env\." backend/src/routes/ayllu.ts backend/src/services/ayllu-map.ts backend/src/repositories/aylluRepository.ts` → **0 hits** (control positivo: el mismo patrón da hits en `backend/src/index.ts`). El grep original del freeze S9 ("2 hits max en backend/src") queda SIN EFECTO en el árbol unido — 16 ocurrencias legítimas del patrón remoto `?? env.vaultRoot` | Phase 5 |
| U-3 | Disciplina de capas: la unión no crea ningún import nuevo entre módulos de las dos familias — el ÚNICO punto de contacto es `index.ts` (composition root) y `packages/contracts` | Phase 5: revisar imports de los 6 resueltos; el resto llega intacto de ramas ya auditadas |
| U-4 | Convivencia de suites: 0 colisiones de path (único compartido `health.test.ts`, idéntico); sin `vitest.config` en ningún workspace; sin setup files; tests remotos usan `listen(0)` (puerto efímero); tests S9 no bootean la app | Constatado en esta fase; el gate lo confirma en ejecución |
| U-5 | LOC caps: contracts ≈345/400 · index.ts ≈60/400 · App.tsx ≈95/300 · tokens.css ≈85 · eslint 25 — todos bajo cap (E6) | Phase 5 mide |

**Gates (digest §J, ley):** los 6 comandos, uno por uno, sin pipe
(`gate_integrity` bloquea el pipe), `--no-cache` en ambos vitest, **sin**
`npm install`, **sin** `npm run build`. Corridos por el orquestador (T5).

## 9. Coexistencia de los dos caminos de contención (pregunta 2 — dictamen)

**Segura tal cual.** `writeFirewall.ts` (escritura, allowlist adr-006) y
`aylluRepository.ts` (lectura, contención 7 pasos) implementan el mismo
invariante (`fs-and-vault-safety.md` §Path containment) sobre espacios
disjuntos (escrituras a `retro-triage/`/layer vs lecturas de
`agents|skills|commands/`); ninguna suposición se contradice: ambos
`realpath`-ean y rechazan escapes, ninguno depende del otro, y ninguno cambia
en este merge. Divergencias de estilo que NO son riesgo pero sí deuda:
(a) dos convenciones de inyección de `vaultRoot` (factory-object vs
`opts.vaultRoot ?? env.vaultRoot` en services remotos) — la unificación
NO va en este ciclo; (b) constantes de error duplicadas por valor
(`TRIAGE_ERROR_*` vs `ERROR_CODE.*`). La extracción del helper compartido es
**FU-7** (rules/18 — propuesta registrada en el REQ §8, no se ejecuta).

## 10. Follow-ups nuevos que registra esta fase

| ID | Qué | Origen |
|---|---|---|
| FU-8a | Decidir el shell de `/ayllu` (y de `/`): envolver en `AppShell` o patrón de layout-route compartido | R10 |
| FU-8b | Estandarizar el formato de `RETRO-LATEST.md` (puntero de 1 línea vs copia completa) en el próximo Phase 7 | R5 |
| FU-9 | Unificar la convención de inyección de `vaultRoot` en services (objeto-factory end-to-end) y consolidar constantes de error — junto o después de FU-7 | §9 |

---

**FROZEN AT 2026-08-24 — NO CHANGES DURING IMPLEMENTATION.**
Cualquier desviación de Fase 4 respecto de este documento se reporta al
orquestador, nunca se absorbe en silencio.
