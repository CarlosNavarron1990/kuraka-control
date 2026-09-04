# Final Audit - REQ-20260903-S7b-capa-jade-append

> Ciclo S7b · rama `feat/integration-s1-s9` · baseline `f4e9b70` · 6 stories
> (B gemelos · C gate · E markdown · A capa jade · D diff · F markdown restantes).
> Cierre: **827 backend / 333 frontend / 29 pytest**, seis gates en 0, smoke GREEN
> con 0 errores de consola (arranque 741 / 273). 14 runs, **2.407.532** tokens
> medidos en 13. Un intento previo de esta Fase 7 cayó por límite de sesión sin
> escribir nada: esta RETRO se escribió entregable-primero.
>
> Toda cifra de este documento fue **reproducida** por el auditor (comando pegado
> o citado) — nada se cita del self-report de un agente sin marcarlo.

## 0) Prior-Retro Application Check (RUN FIRST)

Reconciliado contra el `patch-ledger` de memoria (no re-derivado de la RETRO-S7),
corriendo cada comando de evidencia el 2026-09-04.

| Prior patch (file · change) | Applied? | Evidence (grep / file exists) |
|-----------------------------|:--------:|-------------------------------|
| S7 AP-1 detector `scripts/orphan-negatives.py` | YES | `test -f` → exists; hoy sobre los 9 ficheros `vi.spyOn` → `clean`, exit 0 (S7 daba exit 1 con 2 ORPHAN; **FU-S7-3 cerrado** por Story B) |
| S7 AP-2 EC-T `conventions/test-evidence-chain.md` | YES | `grep -c 'EC-T'` = 1 |
| S7 AP-3 review §13 + §14 | YES | `grep -c '^## 13'` = 1 · `'^## 14'` = 1 |
| S7 AP-4 CAL check 5 + digest live-data | YES | `grep -c 'Token-forbidding grep'` = 1 |
| S7 AP-5 `conventions/orchestrator-prompt-claims.md` | YES | `grep -c 'Absolute-claim grep'` = 1 · `'Budget sizing'` = 1 |
| S7 AP-6 LL-018/019/020 + LL-006 layer + INDEX | YES | `grep -c '^## LL-018\|^## LL-019\|^## LL-020'` = 3 · INDEX `LL-006` = 1 |
| S7 AP-7 freeze ENMIENDA F7 + telemetría | YES | verificado S7 (2026-09-02), sin cambio |
| S7 AP-8 RETRO-LATEST → S7 | YES | `readlink` = RETRO-REQ-20260901-S7.md (se re-apunta al final de esta Fase 7) |
| S7 §7 **chown (6 ciclos)** | **YES — RESUELTO** | `stat -f %Su` sobre los 4 dirs → **4 × `xmn`**. PF-1 cerrado por acción del usuario; primera línea base del proyecto medida SIN `--no-cache` (checkpoint 3.9) |
| S7 §7 detect-patterns (15 = múltiplo de 5) | YES | `RECURRING-ISSUES.md` cabecera "Pass 3", **15 RETROs** (S12 → S7), mtime 2026-09-03 07:49 > las 5 retros más recientes |
| S7 §5.7 campo `aplazamientos_condicionados` en checkpoint | **NO** | `grep -c aplazamientos_condicionados checkpoints/REQ-20260903-S7b-state.json` = **0**. Un retro sin aplicar → esta Fase 7 lo sustituye por mecanismo (AP-7, §6): un ledger de follow-ups con comando de caducidad por fila, que no depende de que el orquestador recuerde un campo |
| S7 §7 gate LOC `max-lines-per-function` | NO (3ª anotación) | `grep -c` en `frontend/eslint.config.js` = 0; `ConfirmApplyModal.tsx` = 267 LOC. Pasa al ledger FOLLOW-UPS con comando |
| S7 §7 `stash@{0}` | NO (4ª anotación) | `git stash list` → `int-merge-typescript-md-wip` sigue. Ledger FOLLOW-UPS |
| S7 §7 `projects/` del vault gitignored | **CERRADO por decisión del usuario** | Decisión explícita con el dato delante (3.392 ficheros, 47 MB). No se reabre |
| S7 §7 5.5 obligatoria para S7b | YES | `pipeline_aprobado[5]` = "5.5"; corrió y halló el MEDIUM (§2) |
| S7 §7 digest con cifras `[MEDIDO]` re-medidas al abrir | YES | telemetría 1+2 `verificacion_orquestador` (b): INPUT decía 4/31, re-medido **5/36** — la regla "digest figures are live-data" **funcionó**: la deriva se detectó al abrir, no en pantalla |

**Tier framework — `OPEN FRAMEWORK DEBT`** (no se aplican desde un consumidor; contador = retros que lo proponen; aterrizan por `/kuraka-harvest`). Evidencia re-corrida hoy contra el vault:

| Debt | Cambio | Propuesto en N retros | Estado hoy |
|------|--------|:---:|--------|
| FD-16 | `rules/16` reescritura namespaced/no destructiva | **8** (S12, S9, INT, S9B, S9C, S6, S7, S7b) | OPEN — `grep -c 'rsync -a --delete' rules/16` = 2 |
| FD-ARKI | arki siembra ESLint v9 flat config | **6** | OPEN — `grep -ci eslint.config agents/arki.md` = 0 |
| FP-1 | `gate_integrity.py` pipe scan por statement | **5** | OPEN — `grep -c statement hooks/gate_integrity.py` = 0 |
| FP-2 | split 3.9-early/3.9-delta (gate de entorno) | **7** — NUEVA clase: colisión `EEXIST` en `~/.npm/_cacache`, 3 rondas extra en Fase 3 y reaparición en Story E. PF-1 (chown) cerró; la familia "entorno que cuesta rondas de agente" no | OPEN |
| FP-3 | hook PostToolUse de bytes de control | **5** — 0 NUL en los 14 ficheros escritos en esta Fase 7 (control = 1), ver §6 | OPEN — no hay hook en `hooks/` |
| FP-4 | modo "freeze-content" en kuraka-policies | 4 | OPEN — `grep -c freeze-content` = 0 |
| FP-5 | bandas duales (declarada / empírica) | **5** — DATO NUEVO: Fase 3 **1,50x aun contra la banda empírica** 120–190K; reviewers 1,51x / 1,54x sobre 6 stories (la banda de 5/5.5 no tiene término de superficie); las 4 stories L corrieron 1,13–1,27x contra banda M → todas entran a 1,3×M. Texto exacto en §6 | OPEN — `grep -ci 'empirical band' kuraka-policies.md` = 0 |
| FP-6 | protocolo de pérdida de agente en kuraka-policies | **2** — dos finales anormales (429) en S7b; el protocolo del project layer funcionó (árbol verificado, cero duplicación); el vault sigue sin él | OPEN — `grep -ci 'agent-loss\|interrupted run' kuraka-policies.md` = 0 |
| FP-7 | GATE1 como hook | **LANDED** — `hooks/telemetry_append.py` existe en el vault, está montado (`grep -c telemetry_append .claude/settings.json` = 1) y `HOOK-LOG.jsonl` tiene 75 entradas. S7b: 13/14 con tokens; el 1 sin tokens es el 429 (el harness no los reporta al fallar). Se cierra: hard-stop innecesario | CLOSED |
| FP-8 | rules/17 T9 paso de árbol limpio | 1 (sin evidencia nueva: `porcelain` = 69 son ficheros del ciclo sin commit, no residuos) | OPEN, contador sin cambio |
| FP-9 | rules/19 R-CONTROL: gemelo positivo **+ censo de formas** | **2** — S7b F#1 demostró que enumerar formas una a una no basta: el instrumento debe **fallar cerrado** ante una forma desconocida (§3 code-reviewer) | OPEN — `grep -ci twin rules/19` = 0 |
| FP-10 | kuraka.md Fase 0: 5.5 no omitible si el diff añade throw/parser | **2** — S7b: 5.5 obligatoria encontró el único MEDIUM del ciclo (parser superlineal). El criterio se amplía: "o añade un parser sobre contenido de terceros" | OPEN — `grep -c 'LL-019\|throw' skills/kuraka.md` = 0 |
| FU-S9B-1 | `pattern-detector` → tabla on-demand de kuraka.md | 3 | OPEN — única mención `kuraka.md:446` |
| **FP-11** (nuevo) | rules/17 T1.1 punto (g): **surface set** — cuando una story cambia cómo se renderiza un TIPO de contenido, el digest lleva el grep verbatim de TODOS los sitios que lo renderizan | 1 (S7b) | NEW — el usuario halló 3 sitios que la Story E no cubrió (§2) |

## 1) Summary

- **Total iterations: medium.** 3 loops de alcance (todos añadidos por el usuario y todos reales: Story D en el gate 1+2, Story E en el gate 1+2, Story F tras ver E en pantalla) + 3 loops de fix (F#1 detector ciego, F#2 title/aria-label + 2 tooltips, MEDIUM coste de parseo) + 1 re-run por 429 + 3 rondas de entorno (`~/.npm/_cacache`) en Fase 3.
- **Main causes:** (1) instrumento que enumera lo que reconoce y **calla** ante lo que no (detector ciego a `mock.calls...toHaveLength(0)`, exit 0 sobre un huérfano — y su comentario de "control positivo" era falso); (2) test escrito desde la implementación, no desde el freeze (fijó el `title` en inglés que el freeze §6:501 congeló en español); (3) claim "seguro por construcción" formulado por clase de amenaza equivocada (XSS sí, coste de parseo no medido); (4) derivación que cubrió **1 de 4** renderizadores de markdown; (5) entorno (`EEXIST` en la cache de npm) sin gate previo.
- **Estimated preventable iterations: 4** (F#1 con censo de formas al autor del instrumento; F#2 con literal-desde-freeze; Story F con surface set en el digest; MEDIUM con medición de escalado al congelar la dependencia). No prevenibles: el 429 y las stories D/E (alcance nuevo del usuario).
- **Lo que fue bien y hay que conservar:** el mecanismo se amortizó en el ciclo que lo creó (§2 fila 1); presupuesto contra `kuraka-policies` 1/10 → **6/13** en banda (§8); tres autocorrecciones de agentes ANTES de los gates; R-ESPEJO con 20 ediciones de cuerpo antes de cabecera; la regla "digest = live-data" atrapó la deriva 4/31 → 5/36 al abrir.

## 2) Timeline of Rework

| Phase | Issue | Root Cause | Preventable? | Fix |
|-------|-------|-----------|--------------|-----|
| 1+2 gate | Usuario añade Story D (diff) y Story E (markdown) — el REQ traía 3 stories | Ambas eran aplazamientos cuya condición **ya había caducado** (D por PF-1 — cerrado por el chown del usuario; la capa jade por SEC-3 — cerrado en S7) y nadie los re-evaluó al caducar; se desbloquearon porque el usuario miró la pantalla | Partial | AP-7 ledger `FOLLOW-UPS.md` con **comando de caducidad por fila**, corrido en 3.9 y al cerrar cada story (mecanismo; el campo de checkpoint propuesto en S7 no se aplicó: `grep` = 0) |
| 3 | 1,50x (284K, 19,6 min); 3 rondas perdidas por `EEXIST` en `~/.npm/_cacache` | Entorno sin gate previo (familia FP-2, causa nueva: cache global de npm, no propiedad de `node_modules`) | Partial | FP-2 (7ª) + fila en FOLLOW-UPS con comando de detección (`ls ~/.npm/_cacache/tmp` / `npm cache verify`) antes de invocar Fase 3 |
| 3 | Dos BLOCKER que eran **instrumentos muertos**: gate con `xargs` (stdin vacío → exit 0, y colapsaba el exit 2) y grep BRE/ERE mixto (ugrep exit 2) | Instrumentos congelados sin CAL en la forma "sin objetivo" | Yes | Corregidos en el freeze; CAL check 4 (`instrument-calibration.md`) ya lo exige — se cumplió en 3, no antes |
| 4 Story E | Import default de `react-markdown` (el freeze documentó `renderToStaticMarkup`); comentario con el token `urlTransform` que habría hecho fallar el grep congelado (**5ª aparición** de la familia comentario-dentro-del-instrumento) | Freeze verificó semántica, no la forma de import; CAL a tres direcciones existe desde S7 | Yes (autocorregido antes de gates, 0 loops) | Ninguno nuevo — el agente aplicó CAL check 5 por su cuenta |
| 4 Story A | Agente introduce `expect(spy).not.toHaveBeenCalled` sobre `fs.stat` **sin gemelo** | La clase LL-006/LL-018 — pero **el gate de Story C lo atrapó**: `ORPHAN target=fs.stat neg=1 pos=0` | — (atrapado por mecanismo, 0 loops) | **Primer caso del proyecto** de un mecanismo amortizado dentro del ciclo que lo construyó. En S7 la misma clase costó un ciclo entero descubrirla a mano |
| 4 Story D | Run muere por 429 con el backend completo, sin tests ni UI; último mensaje: "ahora añado la ruta" — la ruta **ya estaba** (`projectAgents.ts:47`, servicio en `:67`; verificado en vivo 200 / 25.177 B) | Límite de sesión, no defecto. Riesgo real: fiarse del último mensaje habría **duplicado** la ruta | No (el 429) / Yes (la duplicación) | `agent-loss-protocol.md` aplicado: árbol desde cero (gates 0, 784/291), re-run delta con solo lo pendiente. AP-6 añade la dirección "el último mensaje también SUBESTIMA" |
| 5 F#1 | `orphan-negatives.py` **ciego** a `expect(xCalls).toHaveLength(0)` con `xCalls = spy.mock.calls.filter(...)`; exit 0 sobre fichero con huérfano (reproducido); el comentario "control positivo: ver test X" era falso (X no tiene espía) | El instrumento enumeraba formas reconocidas y **callaba** ante el resto = falso verde estructural. La regla que el ciclo impone a todos (R-CONTROL) incumplida en el instrumento que la impone | Yes | Fix-run extendió el regex (calibrado por el orquestador en las dos formas). **AP-1**: el detector ahora **falla cerrado** — cualquier `expect(` sobre un espía conocido que no case con una forma reconocida es `UNCLASSIFIED`, exit 3. Mi censo ad-hoc dijo 0 no clasificadas; el **primer** paso del modo fail-closed por el árbol halló **1** (`projectRegistry.test.ts:504`, alias de `.mock.calls.some` → `toBe(true)`): una **cuarta** forma viva que el censo no vio — la tesis de LL-021 demostrada contra mi propio instrumento. Clasificada (alias → `toBe(true|false)` = pos/neg), árbol `clean`, pytest verde; tercera forma `mock.calls.some(...)).toBe(false)` (`GraphCanvas.test.tsx:344`) también reconocida; **26/35** ficheros con mocks usan solo `vi.fn` → fuera del alcance del instrumento, declarado como FU-S7b-2 |
| 5 F#2 | Freeze §6:501 congela `title` = "cita el ciclo <cycle> (archivado)"; la implementación puso inglés en `title` y español en `aria-label` sobre un `<span>` sin rol (invisible para AT). **El test fijaba la desviación.** Al arreglar aparecieron **2 tooltips más** solo en inglés | Test escrito desde la implementación, no desde el freeze; la decisión de producto más cuidada del ciclo ("cita", nunca "causado por", 7/27 refs ambiguas) no tenía instrumento | Yes | Fix-run bilingüe. **AP-3** EC-L: un literal visible en un test se copia del freeze citando línea; **AP-4** review §15: tabla `literal · línea del freeze · elemento · rol` + grep `aria-label` sobre elementos sin rol |
| 5.5 MEDIUM | Parser GFM **superlineal**: 16/32/64/128 KiB → 75/203/796/**2.549 ms** (texto plano 6/6/14/33 ms); `MAX_READ_BYTES` = 1 MiB = 8x el peor caso medido | El orquestador afirmó "seguro por construcción" **sin medir el coste de parseo**: lo era contra XSS (31 payloads), no contra el tiempo. La claim era por clase de amenaza equivocada | Yes | Fix: early return `MD_RENDER_MAX_BYTES` = 64 KiB en `markdown.tsx:66` ANTES del `<Markdown>` (parser inalcanzable; 1.075 ms → 0,001 ms). **AP-2** CAL check 7: todo parser nuevo sobre contenido de terceros mide 4 duplicaciones hasta la cota de lectura, forma adversa vs plana; la cota de render ≤ el mayor tamaño medido bajo umbral |
| 6.8 → F | Usuario ve E en pantalla: RETRO, triage y PromptViewer siguen pintando markdown en crudo (3 sitios) | Story E derivó "render markdown" a **1 renderizador de 4**; el digest no llevó el consumer set del TIPO de contenido | Yes | Story F: `lib/markdown.tsx` único (MD_COMPONENTS una vez → seguridad por construcción en 5 sitios). **AP-5** surface set en `derivation-coverage.md`; FP-11 para T1.1 |

## 3) Agent Findings

### backend-developer (Stories B, C, A-backend, D)
- **What went right:** B investigó una discrepancia (freeze predecía 2 rojos, salieron 3) y halló un control positivo preexistente en una tercera ruta (`aylluRepository.test.ts::S2.36`) en vez de suavizarla. D dio gemelo positivo a **cada** negativo sin pedirlo (espió `structuredPatch` para probar que la cota de entrada nunca lo llama) y re-ejecutó los guards en aislamiento — LL-018 interiorizada. A: el huérfano que introdujo fue atrapado por el gate, no por un reviewer.
- **What failed:** Story C entregó el detector con un comentario "control positivo: ver test X" **falso** — el instrumento que impone R-CONTROL incumplió R-CONTROL en su docstring. Y enumeró formas en lugar de fallar cerrado.
- **Instruction update — project layer:** AP-1 (fail-closed + censo) y `instrument-calibration.md` check 6: "un instrumento que reconoce formas enumera lo que NO reconoce". Framework: FP-9 texto ampliado.

### frontend-developer (Stories E, A-frontend, F, dos fix-runs)
- **What went right:** E reescribió su comentario ANTES de correr el grep congelado (CAL check 5 aplicado sin instrucción); marcó deuda preexistente en `Showcase.tsx` en vez de arreglarla en silencio. F eligió toggle "Crudo" por defecto en PromptViewer con la razón correcta (texto exacto del prompt; test byte-a-byte S3.18 intacto, diff vacío). Fix-runs 0,91x / 0,86x.
- **What failed:** A-frontend fijó en test el `title` en inglés contra el freeze §6:501 en español, y puso `aria-label` sobre `<span>` sin rol. Dos tooltips más en inglés en el mismo fichero: el desvío no era un despiste puntual, era la ausencia de instrumento.
- **Instruction update — project layer:** AP-3 EC-L + AP-4 §15.

### architect-reviewer (Fase 3)
- **What went right:** ambos BLOCKER eran instrumentos muertos (xargs con stdin vacío; BRE/ERE mixto) — clase correcta de hallazgo. Midió el diff (12.000×12.000 = 11,4 s → cotas `MAX_DIFF_INPUT/OUTPUT_LINES`) y detectó `<img src=http://>` como único nodo con red desde disco de terceros. 20 ediciones de cuerpo antes de cabecera (R-ESPEJO).
- **What failed:** midió el coste del **diff** y no el del **parser** que la misma freeze introducía — la asimetría que 5.5 pagó después. 1,50x (justo en el umbral T0), 7.111 tok/tool-use: ejecución pesada (8 rondas de deps + 3 de cache), no contexto re-pegado.
- **Instruction update:** AP-2 check 7 aplica al freeze: "toda dependencia nueva que parsea contenido de terceros lleva su tabla de escalado en §Instrumentos". Framework: FP-2 (entorno), FP-5 (banda de Fase 3).

### code-reviewer (Fase 5)
- **What went right:** construyó un control positivo bajo vitest para F#1 y probó el marcador de jsdiff antes de F#3; distinguió deuda de defecto en 4 preguntas de juicio. Ambos IMPORTANT reproducidos por el orquestador: verdaderos.
- **What failed:** 1,51x sobre 6 stories — la banda de 5 no escala con la superficie (FP-5 evidencia). Nada de rework atribuible.

### security-reviewer (Fase 5.5)
- **What went right:** el único hallazgo que **solo aparece midiendo**: 31 cargas hostiles + tabla de escalado del parser. Marcó los CVE `[SIN VERIFICAR]` (npm audit sin red) en vez de afirmar ausencia. Corrigió al orquestador.
- **Flag:** 1,54x con **18 tool uses = 8.532 tok/tool-use**, 17,3 min. Ratio alto — pero aquí el coste es la medición (payloads + timings en digest), no contexto re-pegado. La banda 60–100K no contempla trabajo de medición; FP-5.

### po-analyst (1+2 combinadas)
- **What went right:** 0,99x sobre la banda sumada de policies (P1+P2) — la corrección de S7 funcionó a la primera. N2 evitó construir un segundo lector (el cuerpo ya se sirve por `/layer/file` con contención auditada en S4). Procedencia honesta: "cita", nunca "causado por".
- **What failed:** el REQ salió con 3 stories y el usuario añadió 2 en el gate — ambas eran aplazamientos caducados que el análisis no re-evaluó. Instrucción: al abrir, correr el ledger FOLLOW-UPS (AP-7); toda fila cuya condición cambió entra al REQ como candidata, con disposición explícita.

### Orquestador (auditado igual)
- **Falló:** (1) "seguro por construcción" afirmado al usuario sin medir rendimiento — claim por clase de amenaza equivocada; T9.1 exige reproducir antes de afirmar, y aquí se reprodujo XSS y se extrapoló a coste. (2) INPUT rancio en un día (4/31 → 5/36) — **la regla del digest lo atrapó**, así que es un acierto del mecanismo, no un fallo nuevo. (3) Ejecutó el detector **sin argumentos** y leyó "limpio": el mismo falso verde contra el que el detector existe. Lo detectó y parcheó a exit 2 (hoy: `INSTRUMENT-NO-TARGET`, exit 2, reproducido). (4) Story F implementada sin documentarse hasta Fase 7 (corregido con R-ESPEJO antes de esta auditoría: 6 stories en disco, 6 en el REQ).
- **Acertó:** verificó el árbol tras el 429 en vez de leer el último mensaje; calibró el gate en las dos direcciones (plantado → exit 1; retirado → exit 0) y el fix de F#1 en las dos formas; corrió la suite dos veces cuando A reportó intermitencia (no se reprodujo: los "failed" eran stderr de tests de ENMIENDA-A3); reprodujo el MEDIUM con el micromark del repo.

## 4) Systemic Issues

1. **Un instrumento que enumera es un instrumento que calla.** Cuatro formas vivas en el árbol (`not.toHaveBeenCalled` ×27, `mock.calls.filter→toHaveLength(0)`, `mock.calls.some(...)).toBe(false)` ×1, alias de `.some` → `toBe(true)` ×1) y el detector nació viendo una; mi censo de auditoría vio tres; el modo fail-closed encontró la cuarta en su primer paso. Añadir formas es whack-a-mole; lo sistémico es **fallar cerrado** ante lo no reconocido (AP-1) y **declarar el alcance** (26/35 ficheros `vi.fn` fuera). Aplica a todo grep congelado del proyecto.
2. **"Seguro por construcción" es una claim por clase de amenaza.** XSS, red y coste son tres mediciones distintas; el ciclo hizo dos (31 payloads; `components.img` → `<span>`) y extrapoló la tercera. Mecanismo: tabla de escalado obligatoria al introducir un parser (AP-2 check 7).
3. **Los aplazamientos condicionados caducan solos** y nadie los relee: SEC-3 (cerrado en S7), PF-1 (cerrado por chown) — ambos se desbloquearon porque el usuario miró la pantalla, no por decisión. S7 propuso un campo de checkpoint; no se aplicó (grep = 0). Mecanismo que no depende de memoria: ledger con comando por fila (AP-7).
4. **El test que se escribe desde la implementación fija la desviación.** F#2 es la tercera instancia de la familia "el test confirma lo que hay, no lo que se congeló" (S9 trap 4 oráculo no independiente, LL-005 fila nominal, ahora literal en inglés). EC-L cierra la variante de literales visibles.
5. **Entorno sin gate previo sigue costando rondas de agente** (FP-2, 7ª): PF-1 murió y `~/.npm/_cacache` nació. La clase es "el agente descubre el entorno roto a mitad de run"; la solución es un 3.9-early que lo mida a 0 tokens — framework, 7 retros.
6. **Telemetría:** `telemetry complete` con una deuda justificada — `4-story-D-interrumpida` sin tokens porque el harness no los reporta en 429 (entrada presente con `budget_note`). 3.9 y 6.8 no tienen entrada porque las ejecuta el orquestador sin invocar agente (0 tokens de subagente; el trabajo de medición del orquestador — micromark, calibraciones — no se metra: la cifra total del ciclo es un **suelo**). FP-7 aterrizó (hook montado, 75 entradas).

## 5) Workflow Improvements (Concrete)

1. **Detector fail-closed** (AP-1): forma desconocida sobre espía conocido → `UNCLASSIFIED`, exit 3. Calibrado: plantado → HIT; árbol → 0; pytest gate verde.
2. **Tabla de escalado para parsers** (AP-2 check 7): 4 duplicaciones hasta la cota de lectura, adversa vs plana, cota de render ≤ mayor tamaño bajo umbral; en el freeze §Instrumentos.
3. **EC-L** (AP-3): literal visible en test = literal del freeze, con línea.
4. **Review §15** (AP-4): literales y atributos a11y del diff en tabla; `aria-label` exige rol o semántica nativa; español primero (PRODUCT.md).
5. **Surface set** (AP-5): story que cambia el render de un TIPO de contenido → una fila por renderizador existente (grep pegado) con disposición.
6. **Pérdida de agente, dos direcciones** (AP-6): el último mensaje puede sobreestimar o **subestimar**; el árbol manda.
7. **Ledger FOLLOW-UPS** (AP-7): fila = `id · ítem · condición · comando de caducidad · estado`; el orquestador corre los comandos en 3.9 y al cerrar cada story; fila que flipa → re-evaluación de alcance en el ciclo.
8. **Dimensionado por tamaño de story** (§8): ≥4 ficheros nuevos o ≥30 tests planificados = L → 1,3× la banda M de policies. Dato: 4/4 stories L en 1,13–1,27x. Va a `orchestrator-prompt-claims.md` §Budget sizing como punto 5 (AP-8).

## 6) Patches Proposed

**Aplicados durante esta Fase 7** (project-layer; cada fichero verificado a 0 bytes NUL con control positivo; `.claude/project/` es tracked en este repo — quedan en tu git al commitear, además del backup):

```
- Type: project-layer
- Target: .claude/project/scripts/orphan-negatives.py  (EXTENDIDO)
- Change: (1) fail-closed: toda linea `expect(` que nombre un espia conocido y no
  case con NEG/POS/COUNT/SOME se imprime como UNCLASSIFIED y sale con exit 3;
  (2) forma `expect(<spy>.mock.calls.some(...)).toBe(false|true)` reconocida
  (neg/pos); (3) docstring declara el alcance: solo vi.spyOn (vi.fn/stubGlobal
  fuera, FU-S7b-2) y el comentario falso de "control positivo" sustituido por
  la calibracion real pegada.
- Evidencia: grep -c UNCLASSIFIED orphan-negatives.py >= 2; CAL en §6-tail.
```

```
- Type: project-layer
- Target: .claude/project/conventions/instrument-calibration.md  (EXTENDIDO)
- Change: check 6 "Shape census" (un instrumento que reconoce formas falla
  cerrado ante lo no reconocido y declara su alcance) + check 7 "Input-size
  scaling" (parser nuevo sobre contenido de terceros: 4 duplicaciones hasta la
  cota de lectura, adversa vs plana; cota de render <= mayor tamano bajo umbral;
  'seguro por construccion' se afirma POR CLASE de amenaza).
- Evidencia: grep -c 'Shape census' = 1; grep -c 'Input-size scaling' = 1
```

```
- Type: project-layer
- Target: .claude/project/conventions/test-evidence-chain.md  (EXTENDIDO, EC-L)
- Change: fila EC-L (Literal): un test que asegura un string visible copia el
  literal del freeze citando su linea; literal tomado de la implementacion no
  es evidencia (S7b F#2).
- Evidencia: grep -c 'EC-L' = 1
```

```
- Type: project-layer
- Target: .claude/project/review-checks/code-reviewer.md  (EXTENDIDO, §15)
- Change: §15 literales visibles + atributos a11y del diff: tabla
  literal · linea del freeze · elemento · rol; `aria-label` solo sobre elemento
  con rol/semantica nativa; espanol primero; el test asegura el literal del
  freeze, no el de la implementacion.
- Evidencia: grep -c '^## 15' = 1
```

```
- Type: project-layer
- Target: .claude/project/conventions/derivation-coverage.md  (EXTENDIDO)
- Change: seccion "Surface set": story que cambia como se renderiza un TIPO de
  contenido -> una fila por renderizador existente (grep verbatim pegado, p.ej.
  grep -rn '<pre' frontend/src --include='*.tsx') con disposicion.
- Evidencia: grep -c 'Surface set' = 1
```

```
- Type: project-layer
- Target: .claude/project/conventions/agent-loss-protocol.md  (EXTENDIDO)
- Change: punto 1: el ultimo mensaje puede SUBESTIMAR lo hecho (S7b Story D:
  "ahora anado la ruta" con la ruta ya en projectAgents.ts:47); fiarse
  duplica codigo. Arbol manda en las dos direcciones.
- Evidencia: grep -c 'SUBESTIMAR\|understate' = 1
```

```
- Type: project-layer
- Target: .claude/project/conventions/conditional-deferrals.md (NUEVO) +
          docs/process/FOLLOW-UPS.md (NUEVO, ledger sembrado con 11 filas)
- Change: todo aplazamiento con condicion lleva fila con COMANDO de caducidad;
  el orquestador corre todos los comandos en 3.9 y al cerrar cada story; una
  fila que flipa entra al REQ siguiente como candidata con disposicion.
  Sustituye al campo de checkpoint propuesto en S7 (no aplicado).
- Evidencia: test -f ambos; grep -c '^| FU-' docs/process/FOLLOW-UPS.md >= 10
```

```
- Type: project-layer
- Target: .claude/project/conventions/orchestrator-prompt-claims.md  (EXTENDIDO)
- Change: Budget sizing punto 5: clasificacion S/M/L por tamano de story
  (>=4 ficheros nuevos o >=30 tests planificados = L -> 1,3x banda M); reviewers
  sobre >=4 stories = 1,5x banda. Dato S7b pegado.
- Evidencia: grep -c 'Story size class' = 1
```

```
- Type: project-layer
- Target: docs/process/lessons-learned.md (LL-021, LL-022, LL-023) +
          .claude/project/lessons-learned/LL-007-fail-closed-instrument.md +
          LL-008-safety-claim-per-threat-class.md + filas INDEX.md
- Change: LL-021 instrumento que enumera calla; LL-022 seguridad por clase de
  amenaza (coste de parseo); LL-023 aplazamiento condicionado caduca solo.
- Evidencia: grep -c '^## LL-021\|^## LL-022\|^## LL-023' = 3;
  grep -c 'LL-007\|LL-008' INDEX.md = 2
```

**Solo propuestos — tier framework** (para `/kuraka-harvest`; contadores en §0):

```
- Type: framework
- Target: rules/19-evidence.md · R-CONTROL  (FP-9, 2ª vez — texto ampliado)
- Change: punto 5: "Una asercion negativa sobre un espia (not.toHaveBeenCalled*,
  mock.calls...toHaveLength(0), .some(...).toBe(false)) no es evidencia sin un
  gemelo positivo sobre el MISMO objetivo en el mismo fichero." Punto 6: "Un
  instrumento que reconoce formas FALLA CERRADO ante una forma no reconocida
  sobre su objetivo y declara su alcance (que NO mira). Silencio no es limpio."
```

```
- Type: framework
- Target: skills/kuraka-policies.md · tabla Token Budget  (FP-5, 5ª vez)
- Change: fila "3 Architect Review | 50-80K | 150K" -> "50-80K (especifica) ·
  120-190K (ejecuta mecanismo sobre datos vivos / instala deps / calibra) | 200K";
  nota al pie: "4a/4b son POR STORY M; story L (>=4 ficheros nuevos o >=30
  tests) = 1,3x; 5/5.5 sobre >=4 stories = 1,5x". Dato S7b: 4/4 L en 1,13-1,27x;
  reviewers 1,51/1,54x sobre 6 stories.
```

```
- Type: framework
- Target: skills/kuraka.md · Fase 0  (FP-10, 2ª vez — texto ampliado)
- Change: 5.5 NO omitible si el diff anade/cambia un throw/Error/message
  (LL-019) O introduce un parser/renderer sobre contenido de terceros (S7b:
  unico MEDIUM del ciclo, superlineal, solo aparece midiendo).
```

```
- Type: framework
- Target: rules/17-kuraka-token-optimizations.md · T1.1  (FP-11, nuevo)
- Change: punto (g): "para toda story que cambie COMO se renderiza un tipo de
  contenido, el grep verbatim de TODOS los sitios que hoy lo renderizan, cada
  uno con disposicion" (kuraka-control S7b: Story E cubrio 1 de 4; el usuario
  hallo los otros 3).
```

```
- Type: framework
- Target: skills/kuraka-policies.md  (FP-6, 2ª vez)
- Change: seccion "Agent loss / interrupted run (429, timeout)": el arbol es
  UNTRUSTED; verificar desde cero (porcelain + diff vs set autorizado + gates
  sin pipe); el ultimo mensaje puede sobre- o SUBestimar; re-run delta T10 con
  SOLO lo pendiente; entrada de telemetria con tokens null + causa.
```

FD-16 (8) · FD-ARKI (6) · FP-1 (5) · FP-2 (7) · FP-3 (5) · FP-4 (4) · FP-8 (1) · FU-S9B-1 (3): sin cambio de texto, contador actualizado en §0. **FP-7 CERRADO** (hook aterrizado).

## 7) Next-Requirement Guardrails

- **Pre-implementación obligatoria:** `python3 .claude/project/scripts/orphan-negatives.py <tests del diff>` → exit 0 y `clean`; exit 2 = sin objetivo (NO es limpio); **exit 3 = forma no clasificada → clasificarla antes de seguir**. Y `python3 -m pytest tests/kuraka/test_orphan_negatives.py -q` verde en 3.9.
- **Ledger FOLLOW-UPS:** correr los comandos de `docs/process/FOLLOW-UPS.md` en 3.9 y al cerrar cada story; toda fila que flipa se re-evalúa en el ciclo (no en Fase 7). Hoy flipadas ya: ninguna nueva tras sembrar.
- **Parser/renderer nuevo sobre contenido de terceros** → tabla de escalado en el freeze §Instrumentos (4 tamaños, adversa vs plana) y 5.5 obligatoria.
- **Literales visibles:** test asegura el literal del freeze (EC-L); `aria-label` solo con rol; español primero.
- **Naming/schema checks:** sin cambios de schema en S7b (contratos zod nuevos `appends.ts`, `overrideDiff.ts` congelados y verificados por freeze §6). Para S8 (editar append — `INPUT-S8-editar-append.md` ya existe): escritura en `.claude/project/**` de un proyecto registrado pasa por `WriteFirewall` (adr-006) — 5.5 obligatoria, y la allowlist es un **surface set** (grep de todos los writers antes del REQ).
- **Entorno (FP-2):** antes de invocar Fase 3, `npm cache verify` a 0 tokens; si `EEXIST`, `--cache` aislado en el prompt desde el inicio, no a la 3ª ronda.
- **FU-S7b-2** (nuevo): 26/35 ficheros con mocks usan `vi.fn`/`vi.stubGlobal` fuera del detector — story de extensión o disposición explícita en el ledger.
- **detect-patterns:** con esta RETRO hay **16** retros; Pass 3 (2026-09-03) cubre 15 → **no dispara** (16 no es múltiplo de 5 y RECURRING es más reciente que las 5 últimas). Próximo trigger: 20 retros, o antes si RECURRING queda por detrás de 5 retros.
- **Sin cambio de decisión:** `projects/` gitignored es decisión cerrada del usuario.

## 8) Token & Latency Telemetry

**Completeness:** `telemetry complete` con **1 deuda justificada** — `4-story-D-interrumpida` (backend-developer) con `total_tokens: null`: el run murió por 429 y el harness no reporta tokens al fallar; la entrada existe con `budget_note` y `outcome`, y HOOK-LOG.jsonl (75 entradas, hook FP-7 montado) registra la invocación. Fases 3.9 y 6.8 sin entrada: las ejecutó el orquestador sin invocar subagente (0 tokens de agente por construcción; su trabajo de medición no se metra — el total es un suelo).

Ranked by `total_tokens` desc (banda = la del checkpoint, tomada de `kuraka-policies` / empírica para Fase 3):

| Phase | Agent | Tokens | Tool uses | Duration | Produced | Notes |
|-------|-------|-------:|----------:|---------:|----------|-------|
| 3 | architect-reviewer | 284.453 | 40 | 19,6 min | freeze 758 líneas, stories D+E, 13 deltas | **1,50x** (120–190K). 7.111 tok/tool: ejecución (8 rondas deps + 3 cache), no re-pegado. FP-2 + FP-5 |
| 5 | code-reviewer | 227.264 | 43 | 10,1 min | CHANGES_REQUIRED, 2 IMPORTANT + 7 MINOR | **1,51x** (100–150K) sobre 6 stories; ambos IMPORTANT verdaderos. Banda sin término de superficie |
| 1+2 | po-analyst | 217.813 | 45 | 12,2 min | REQ 251 + 3 stories | **0,99x** (140–220K = P1+P2 de policies). EN BANDA |
| 4 A-fe | frontend-developer | 216.740 | 50 | 8,9 min | AppendsSection + OverridesSection, 15 tests | 1,27x (120–170K). Story L |
| 4 D | backend-developer | 216.242 | 63 | 11,7 min | diff backend+UI, 58 tests | 1,27x (120–170K). Story L, re-run tras 429 |
| 4 A-be | backend-developer | 215.456 | 67 | 9,1 min | 6 ficheros, 42 tests | 1,13x (130–190K). Story L. **Huérfano atrapado por el gate** |
| 4 F | frontend-developer | 185.792 | 75 | 9,6 min | lib/markdown.tsx, 5 consumidores, 16 tests | 1,16x (110–160K). Story L (5 ficheros) |
| 5 fix | frontend-developer | 163.609 | 53 | 6,9 min | 9 findings, detector extendido | **0,91x** (130–180K). EN BANDA — T8 dimensionado como story pequeña (9 findings) |
| 4 E | frontend-developer | 157.240 | 64 | 7,7 min | react-markdown + remark-gfm, 3 tests | **0,92x** (120–170K). EN BANDA |
| 5.5 | security-reviewer | 153.585 | **18** | **17,3 min** | APPROVED, 1 MEDIUM (medido) | **1,54x** (60–100K). **8.532 tok/tool-use** — flag: ratio de contexto pesado; aquí es medición (31 payloads + timings). La banda no contempla medir |
| 4 C | backend-developer | 134.316 | 38 | 4,3 min | pytest gate + docs, 3 ficheros | **0,90x** (100–150K). EN BANDA |
| 5.5 fix | frontend-developer | 120.972 | 37 | 4,2 min | cota 64 KiB, tooltips, cotas de longitud | **0,86x** (100–140K). EN BANDA |
| 4 B | backend-developer | 114.050 | 41 | 4,4 min | 2 gemelos, 0 código de producción | **0,76x** (100–150K). EN BANDA |
| 4 D (int.) | backend-developer | — | — | — | backend completo sin tests | 429; deuda justificada |

**Totals:** `2.407.532` tokens across `13` runs medidos (`14` invocaciones). S7: 1.866.506 en 10 runs — S7b hizo 6 stories frente a 4 con +29% de tokens.

**Observations:**
- **Hecho 7 confirmado con matiz:** S7 tuvo **1/10** en banda según su JSON (`5-fix-run`, `budget_ok: true`; el brief decía "ninguno" — la RETRO-S7 reportó "8 de 9"), S7b **6/13** (46%). Ratio medio de los medidos: S7 ≈ 1,47x → S7b ≈ **1,13x**. Implementación: S7 1,33–1,62x (0/4) → S7b 0,76–1,27x (3/7 en banda). Dimensionar contra policies en vez de contra criterio propio **funcionó**; lo que queda fuera tiene forma: las 4 stories L (1,13–1,27x, todas < 1,3x) y los 3 runs de superficie (Fase 3 y reviewers, 1,50–1,54x).
- **Las 7 desviaciones son de dimensionado, no de disciplina:** ningún run muestra el patrón T10 (tokens altos + tool-use bajo). El peor ratio tok/tool (5.5, 8.532) es medición, y su producto fue el único MEDIUM.
- **Latencia:** Fase 3 19,6 min y 5.5 17,3 min son los dos runs > 15 min; code-reviewer 10,1 min sobre 6 stories — P1 (latencia del reviewer) NO reapareció (S7: 8 min sobre 4 stories).
- **GATE1:** 13/14 con tokens; el hook FP-7 está montado y registrando (75 entradas). El único hueco es estructural del harness (429).

**Optimization backlog** (carry into next cycle):
- [ ] Banda por tamaño de story (AP-8 aplicado; FP-5 framework 5ª) — medir en S8 si las L quedan en banda a 1,3×.
- [ ] Reviewer sobre ≥4 stories: dimensionar 1,5× o partir la revisión por story (probar en S8 cuál es más barato).
- [ ] `npm cache verify` en 3.9-early (FP-2) — evita las 3 rondas de Fase 3.
- [ ] 5.5 con trabajo de medición: pedir la tabla de escalado al freeze (AP-2 check 7) para que 5.5 la **verifique** y no la **produzca**.

---

**Calibración de los instrumentos escritos en esta Fase 7** (R-CONTROL punto 4):

- Detector fail-closed, 7 fixtures sintéticos en scratchpad + árbol: gemelo presente → exit 0 · `expect(spy.mock.calls[0][0]).toBe("x")` → `UNCLASSIFIED` exit 3 (HIT) · `.some(...).toBe(false)` sin gemelo → `ORPHAN` exit 1 (HIT) · con gemelo `.toBe(true)` → exit 0 · `not.toHaveBeenCalled` sin gemelo → exit 1 · alias `.some`→`toBe(false)` sin gemelo → exit 1 · con gemelo → exit 0. **Primer paso por el árbol: exit 3, 1 UNCLASSIFIED real** (`projectRegistry.test.ts:504`) → clasificada → árbol `clean` exit 0 → `pytest tests/kuraka/test_orphan_negatives.py` 3 passed. El gate no nació rojo: se clasificó antes de cerrar.
- NUL: `python3` byte-count = 0 en cada fichero escrito, control positivo = 1 sobre un fichero de scratchpad con `\x00`.

## Confidence: HIGH
