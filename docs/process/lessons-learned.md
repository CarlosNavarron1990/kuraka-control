# Lessons Learned — Kuraka Workflow

Lecciones destiladas de retrospectivas pasadas. Referenciadas por los prompts
de agentes mediante ID corto (`[LL-NNN]`) en lugar de tener el ejemplo completo
inline (ahorra tokens en cada invocación).

> Cómo añadir una lección: cada entrada tiene ID único, REQ de origen, el
> síntoma, la causa raíz y la regla que evita la repetición. Los prompts de
> agentes citan el ID (`see LL-003`) sin duplicar el cuerpo.

---

## LL-001 — Symbol removal must grep the full repo

- **REQ origen**: REQ-2026-04-13 (guai-specialties / retiro de `MASTER_SPECIALTIES`)
- **Síntoma**: El REQ acotó "one file change". En implementación tocó 3 archivos
  (`default_prompts.py`, `analyzer.py`, `generator.py`) + 1 frontend, y requirió
  propagar un nuevo parámetro por 2 funciones de parseo.
- **Causa raíz**: Al eliminar/renombrar un símbolo, el PO no grepea el repo
  completo para enumerar todos los call sites.
- **Regla que aplica**: `po-analyst` ejecuta `grep -rn "SYMBOL" sie_v2/` en la
  fase 1 cuando el REQ contiene "eliminar", "remover", "renombrar" o
  equivalentes en inglés. Lista cada archivo y número de línea en
  "Affected Services & Repositories". El `architect-reviewer` re-verifica la
  lista antes del schema freeze.

## LL-002 — Cache invalidation must cover every subkey in the namespace

- **REQ origen**: No citado por nombre; bug sobre Redis key `CAPABILITIES`.
- **Síntoma**: Código invalidaba `CAPABILITIES` pero dejaba sobrevivir
  `CAPABILITIES:last_sync`. El test usaba
  `cache.invalidate.assert_called_once()` en lugar de verificar todos los
  targets esperados. El bug pasó Phase 4, se detectó en Phase 5 porque el
  reviewer grepeó el nombre de la constante.
- **Causa raíz**: El desarrollador asumió que invalidar la key principal basta;
  el test mock solo verificaba una llamada, no la completitud del set.
- **Regla que aplica**: `code-reviewer` verifica en Phase 5 cuando hay escritura
  a Redis:
  - Si el código invalida `KEY`, grepear `grep -rn "KEY" sie_v2/backend/` y
    exigir que TODAS las subkeys del mismo namespace (`f"{KEY}:last_sync"`,
    `f"{KEY}:meta"`, `f"{KEY}:{id}"`, etc.) se invaliden juntas
  - Preferir `cache.invalidate_pattern(f"{KEY}*")` si hay múltiples subkeys

## LL-003 — Orchestrator must not bypass the Kuraka for "small" changes

- **REQ origen**: REQ-2026-04-17 y REQ-20260420
- **Síntoma**: En ambos REQs el orchestrator editó directamente código fuente
  sin enrutar por `backend-developer` / `frontend-developer`. Produjo type
  errors y telemetría rota.
- **Causa raíz**: El orchestrator racionalizó "el cambio es trivial, hacerlo
  directo ahorra tokens" sin considerar que el bypass rompe AC verification y
  telemetry integrity.
- **Regla que aplica**: `kuraka.md` sección "Orchestrator constraint". El
  orchestrator NUNCA edita código fuente antes de Phase 4. Si aun así lo hace:
  revertir, anunciar la violación, enrutar por el agente correcto, loggear con
  `"agent": "orchestrator-direct"` en telemetry.

## LL-004 — Test plan must respect story's Out of Scope section

- **REQ origen**: REQ-20260420-clean-specialty-names
- **Síntoma**: El `test-engineer` incluyó tests Vitest de componentes
  silenciosamente, pese a que la story marcaba esos tests como out-of-scope.
  La contradicción se detectó en Phase 3 y requirió rework.
- **Causa raíz**: El agente no leyó la sección "Out of Scope" antes de generar
  test cases.
- **Regla que aplica**: `test-engineer` en modo TEST_PLANNING lee primero la
  sección "Out of Scope" de cada story, lista exclusiones como "Excluded
  Categories" en el test plan, y NO incluye test cases para lo excluido. Si el
  agente cree que una exclusión es incorrecta, crea un finding "Test Plan vs
  Story Scope Conflict" y espera resolución antes de incluir.

## LL-005 — Import path hints in stories must be verified against an existing test

- **REQ origen**: (implícito en story-refiner.md)
- **Síntoma**: Stories con import paths aproximados obligan al developer a
  inventar el path correcto y luego fallan los tests.
- **Regla que aplica**: `story-refiner` al escribir "Notes for Implementer"
  con rutas de import ejecuta:
  `grep -r "^from api\." sie_v2/backend/tests/unit/ | head -3`
  y usa el patrón confirmado. No documenta ambigüedad; resuelve en tiempo de
  escritura.

## LL-006 — TypeScript interface changes must specify exact syntax

- **REQ origen**: (genérico — varias stories de frontend)
- **Síntoma**: AC diciendo "add optional string field `nombre`" → ambiguo entre
  `nombre?: string` (propiedad opcional) y `nombre: string | null` (union).
  Semántica distinta, runtime distinto.
- **Regla que aplica**: `architect-reviewer` flaggea como MINOR cualquier AC
  que describa tipos TypeScript con lenguaje informal. La AC debe especificar
  el operador exacto (`?` vs `: T | null`).

## LL-007 — Validate seeded/inherited contracts against live data before freezing

- **REQ origen**: REQ-20260620-S1-registry-reader-projects
- **Síntoma**: El contrato sembrado por arki tipaba `ProjectSummary.status` como
  `z.enum([active,paused,onboarding,archived])`, pero el registro vivo contenía
  `status: mapped`. Un parse estricto habría lanzado en día uno y el contrato lo
  heredan S2–S4.
- **Causa raíz**: arki adivinó el vocabulario de un campo cuyos valores los
  posee una fuente externa (el vault), sin validar contra los datos reales.
- **Regla que aplica**: `po-analyst` en GATE0 valida cualquier campo de contrato
  que proyecte una fuente externa contra los datos vivos (lee N archivos reales,
  cuenta la distribución de valores) ANTES de escribir el REQ. Si el contrato
  sembrado contradice los datos vivos → BLOCKER, no se escribe el REQ hasta
  resolver. El `architect-reviewer` re-verifica en el freeze.

## LL-008 — Enum only fields the app owns; mirrored external fields use z.string()

- **REQ origen**: REQ-20260620-S1-registry-reader-projects
- **Síntoma**: `enums_for_states: true` empujó a sembrar un enum para un campo
  (`status`) cuyo vocabulario es del vault, no de kuraka-control.
- **Causa raíz**: Confusión entre estados que la app posee (la máquina de estados
  del triage — SÍ enum) y un campo espejo de una fuente externa (NO enum).
- **Regla que aplica**: arki y `story-refiner` aplican `enums_for_states` SOLO a
  campos cuyos valores controla la app. Para campos espejo de una fuente externa
  (frontmatter del vault, salida de scripts), usar `z.string()` (o una unión
  abierta documentada) + mapeo de display conocido en la UI con fallback neutro.

## LL-009 — Shared display-mapping constants are exported from their owner, never copied

- **REQ origen**: REQ-20260620-S1-registry-reader-projects
- **Síntoma**: `KNOWN_STATUS_VARIANT` (mapa status→variante de badge) quedó
  duplicado entre componentes (IMPORTANT en Phase 5).
- **Causa raíz**: El mapa se declaró más de una vez en vez de exportarse desde el
  componente que lo posee.
- **Regla que aplica**: `frontend-developer` declara cada mapa de variante/label
  compartido UNA vez, exportado desde su componente dueño; los consumidores lo
  importan. `code-reviewer` grepea el nombre de la constante para detectar copias.

## LL-010 — Run the GATE0 live-data validation proactively, before writing the REQ

- **REQ origen**: REQ-20260622-S2-project-detail-drift
- **Síntoma (positivo)**: LL-007 evitó un crash en S1 pero *de forma reactiva*:
  GATE0 encontró la contradicción y BLOQUEÓ, forzando un re-pase de po-analyst
  (~40K tokens desperdiciados). En S2, la misma validación corrida *antes* de
  redactar el REQ (verificar los 8 locks en disco, el registro y el
  DEFAULT_VERSION del vault) produjo GATE0 PASS en un solo pase, sin doble-pase.
- **Causa raíz**: LL-007 estaba redactada como "valida y BLOQUEA si hay
  contradicción" — un disparador reactivo. El mayor valor es correr la validación
  proactivamente como pre-vuelo, convirtiendo un posible BLOCKED en un PASS limpio.
- **Regla que aplica**: `po-analyst` corre la validación contra datos vivos de
  CUALQUIER campo de contrato que proyecte una fuente externa (vault, locks,
  salida de scripts) como PRIMER paso de la Fase 1, ANTES de redactar el REQ —
  no como reacción a una sospecha. Documenta la distribución observada y resuelve
  ambigüedades con decisiones recomendadas en el REQ. Esto convierte el chequeo
  de LL-007 de "red de seguridad" en "pre-vuelo", ahorrando el doble-pase.

## LL-011 — Stories must state the exact *mechanism* of a parse/compare/curate step, not hedge it

- **REQ origen**: REQ-20260622-S2-project-detail-drift (lock-parse / version-compare)
  y REQ-20260622-S3-project-config-tab (type-strict reject-vs-coerce de la curación)
- **Síntoma**: La story dejó la *mecánica* de un paso (cómo parsear el lock —
  yaml vs JSON; cómo comparar versiones — segmento-a-segmento vs string; cómo
  curar un slot type-strict — rechazar a `null` vs `String(value)`/coerción)
  como una "Technical Note" en prosa, no como una decisión resuelta. Cada caso
  salió como un MINOR del `architect-reviewer` (S2: 2 MINORs; S3: 1 MINOR),
  resuelto dentro del freeze sin retrabajo, pero repetido en 2 ciclos.
- **Causa raíz**: LL-006 obliga a especificar la *sintaxis* exacta de un tipo
  TypeScript (`?` vs `: T | null`), pero no cubría la *mecánica de un algoritmo*
  (parse/compare/curación). El refinador dejó la elección implícita asumiendo que
  el implementador "haría lo razonable".
- **Regla que aplica**: `story-refiner` —y `po-analyst` en modo combinado T3—
  cuando una AC nombra un paso de parse/compare/curación con más de una
  implementación razonable (yaml vs JSON; comparación numérica vs string;
  rechazo type-strict vs coerción; orden de igualdad/empate), declara la
  decisión resuelta en la AC (una línea), no una nota hedge. El
  `architect-reviewer` deja de gastar un MINOR en re-resolverla; el freeze solo
  la confirma.

## LL-012 — Un walk del filesystem que clasifica entradas DEBE especificar el manejo de symlinks: los bits de tipo del dirent son insuficientes

- **REQ origen**: REQ-20260624-S4-project-layer-browser (walkLayerTree)
- **Síntoma**: En Node 22 un dirent de symlink reporta `isFile() === false &&
  isDirectory() === false`. El tree-walk clasificaba por los bits de tipo del
  dirent con dos predicados (uno para archivos, uno para dirs); un symlink no fue
  reclamado como entrada normal por ninguno y terminó **emitido dos veces**
  (BLOCKER de Phase 5, primer BLOCKER desde S1). No es un bug de seguridad
  (la contención del resolver estaba intacta) — es un bug de *correctitud* en el
  camino de *display*.
- **Causa raíz**: LL-011 obliga a declarar el *mecanismo* cuando un paso tiene
  >1 implementación razonable, pero el fork aquí era **no obvio**: requería saber
  un hecho de plataforma (la semántica del dirent de symlink en Node moderno) para
  siquiera ver la bifurcación. El freeze pinneó el mecanismo de *contención*
  (resolver, Steps 3–4 realpath) al byte, pero dejó la *clasificación del walk*
  sin mecanismo explícito.
- **Regla que aplica**: cuando una story/freeze describe un **walk del filesystem
  que clasifica entradas** (archivo vs dir vs symlink), `story-refiner` /
  `architect-reviewer` declaran que la clasificación se hace por **`stat`/`lstat`
  explícito, NUNCA por los bits de tipo del dirent** para symlinks, y fijan la
  política de symlink-dir (seguir / no seguir) y de symlink-file en el freeze.
  El `code-reviewer` verifica que ningún dirent de symlink caiga entre dos
  predicados de filtro (doble-emisión / omisión).

## LL-013 — La reescritura de un documento estructurado DEBE preservar bytes: nunca round-trip por un serializador que re-emite el documento completo

- **REQ origen**: REQ-20260625-S5b-1 (triage write actions / setFindingCell + setFrontmatterDecision)
- **Síntoma**: La story prescribió re-ensamblar la card mutada con
  `matter.stringify(parsedBody, data)`. Verificado empíricamente que
  `matter.stringify(content, data) !== raw`: coacciona `date: 2026-06-06` → un
  timestamp ISO (`Date`), re-quotea `source` y reflowea `tags: [retro-triage]` a
  estilo bloque. CADA acción de escritura habría corrompido silenciosamente el
  `date` (y el frontmatter) de la card en disco — la peor clase de bug en la
  PRIMERA superficie de escritura al vault (silencioso, persistente, sobre la
  fuente de verdad). Capturado PRE-CÓDIGO por el architect en el freeze.
- **Causa raíz**: "round-trip el doc parseado para preservarlo" se LEE como obvio
  pero es lo contrario de preservar bytes: el serializador re-emite el documento
  ENTERO, coaccionando/reflowando campos no tocados. Fork gated por un hecho de
  librería (semántica de `matter.stringify`/`JSON.stringify`/`yaml.stringify`), de
  la familia de LL-011 (fork obvio) y LL-012 (gated por plataforma) — aquí por librería.
- **Regla que aplica**: cuando una story/freeze describe la **reescritura de un
  documento estructurado** (frontmatter, tabla markdown, JSON, YAML), `story-refiner`
  / `architect-reviewer` declaran que la mutación se hace por **edición quirúrgica
  de línea/región sobre el texto crudo, preservando los demás bytes verbatim —
  NUNCA round-trip por `matter.stringify`/`JSON.stringify`/`yaml.stringify`**. El
  `architect-reviewer` verifica EMPÍRICAMENTE `serialize(parse(raw)) === raw`
  contra un archivo real antes de congelar. El `code-reviewer` confirma que ningún
  path de escritura llama a un serializador full-doc.

## LL-014 — El gate de "verde" de la Fase 4 DEBE incluir typecheck, no solo `make test`

- **REQ origen**: REQ-20260625-S5b-2 (descubierto en code review)
- **Síntoma**: Un `as string` inválido en `projectLayer.test.ts` (introducido en S4)
  sobrevivió ~3 ciclos con `make test` en verde — vitest transpila por archivo y NO
  type-chequea el grafo, así que el error solo lo cazaba `tsc --noEmit` (que no estaba
  en el gate). Lo descubrió el code review de S5b-2.
- **Causa raíz**: el orquestador usaba `make test` como definición de "verde" de la
  Fase 4, pero `make test` (vitest) ≠ typecheck. El build se rompía sin que ningún
  gate lo marcara.
- **Regla que aplica**: la definición de "verde" de cada story (Fase 4 y los fixes de
  Fase 5/6) es **`make check`** (= `lint` + `typecheck` + `test`), NO solo `make test`.
  El orquestador corre `make check` antes de commitear/declarar una story hecha; los
  developers corren typecheck además de test. (Añadido el target `check` al Makefile.)

---

## LL-015 — Un literal de datos vivos NO entra a un AC congelado sin reproducción del congelador

- **REQ origen**: REQ-20260831-S6-ciclos-telemetria
- **Síntoma**: el self-report de Fase 4a ("50 telemetrías / 689 runs"; real 51/700)
  viajó sin verificar por digest → REQ → freeze, donde `689` se congeló como literal
  del instrumento I-11. Resultado: el instrumento APROBABA la única violación que
  existía para detectar (A/B demostrado: el patrón viejo da exit 1 sobre un
  `toBe(700)` plantado — falso negativo, no teoría).
- **Causa raíz**: cada salto se sintió como "reenviar", no como "afirmar" — pero
  rules/19 dice reenvío = afirmación, y aplica a números igual que a conducta.
- **Regla que aplica**: todo literal de datos vivos en un AC lleva pegado el comando
  que el CONGELADOR corrió (no el artefacto del que se copió); la CAL planta la
  verdad ACTUAL y un A/B con el literal rancio debe FALLAR en dispararse. Mejor aún:
  instrumento que computa el valor esperado en ejecución (pipeline de dos etapas,
  forma de ENMIENDA-4). Ver `conventions/instrument-calibration.md` §Live-data literals.

## LL-016 — El alcance del gate define qué puede fallar: árbol limpio se verifica por LISTADO, no por gates

- **REQ origen**: REQ-20260831-S6-ciclos-telemetria
- **Síntoma**: un fix-run dejó `frontend/src_RetroTabContent_backup.tsx` (duplicado
  byte-idéntico) y los tres gates dieron 0: `eslint src` no sale de `src/` y el
  tsconfig incluye solo `["src","tests"]`. Lo detectó el orquestador listando
  ficheros cambiados, a 0 tokens.
- **Causa raíz**: "verde" se leía como "árbol sano", pero un gate solo puede fallar
  sobre lo que su configuración alcanza; lo de afuera es invisible por construcción.
- **Regla que aplica**: antes de declarar verde una fase 4/5/6, el orquestador corre
  `git status --porcelain` (modificados + untracked) y compara el listado COMPLETO
  contra el set autorizado por la story; fichero extra = BLOCKER. Los fix-runs
  reportan su propio `git status --porcelain` verbatim.
  Ver `conventions/green-gate-reach.md`.

## LL-017 — Las fixtures de una función de orden/clasificación deben mezclar TODAS las clases de valor reales

- **REQ origen**: REQ-20260831-S6-ciclos-telemetria
- **Síntoma**: `phaseSortKey` mandaba toda etiqueta no numérica a `Infinity`, así
  que `4a`/`4b`/`5-fix` se dibujaban detrás de `6.8`. 233 tests verdes: ninguna
  fixture mezclaba fases numéricas con sufijadas. Lo encontró el smoke de Fase 6.8
  en navegador (jsdom tampoco lo habría visto en layout, pero este defecto era de
  LÓGICA y una fixture mixta lo atrapaba en unit test).
- **Causa raíz**: fixtures muestreadas de una sola clase de etiqueta (la dominante);
  la función solo se ejercitó en el camino donde era correcta.
- **Regla que aplica**: toda función que ordena/agrupa/clasifica etiquetas libres
  exige al menos una fixture con TODAS las clases observadas en los datos reales,
  mezcladas en un mismo input (numéricas + sufijadas + híbridas). Fixture monoclase
  = finding de review. Ver `review-checks/code-reviewer.md` §12.

## LL-018 — Una aserción negativa sobre un espía exige un gemelo positivo sobre el MISMO objetivo

- **REQ origen**: REQ-20260901-S7-agentes-overrides
- **Síntoma**: `boundedRead.ts` importaba `* as fsp` (namespace) y su test
  espiaba sobre el default import: objetos distintos, el espía jamás vio las
  llamadas y `expect(spy).not.toHaveBeenCalled()` —el invariante central de
  SEC-3— pasaba con CUALQUIER implementación. Lo encontró el `code-reviewer`
  construyendo un control positivo bajo vitest ("expected 1 call, got 0").
- **Causa raíz**: la aserción negativa no puede distinguir "no se llamó" de "el
  espía no ve las llamadas". Solo el gemelo positivo (`toHaveBeenCalledTimes(1)`
  sobre un camino que DEBE llamar) falla cuando el binding es otro. Calibración
  reproducida: binding roto → exactamente 1 test rojo, el gemelo; el negativo
  siguió verde.
- **Regla que aplica**: todo `vi.spyOn(obj, "m")` asertado con `not.toHaveBeenCalled*`
  lleva en el mismo fichero un `toHaveBeenCalled*` sobre el mismo `obj.m`.
  Instrumento: `.claude/project/scripts/orphan-negatives.py` (exit 1 por huérfano;
  hoy 2 huérfanos reales abiertos → FU-S7-3). Ver `test-evidence-chain.md` EC-T,
  `review-checks/code-reviewer.md` §13.

---

## LL-019 — Una mitigación crea un camino de error, y ese camino es superficie nueva

- **REQ origen**: REQ-20260901-S7-agentes-overrides
- **Síntoma**: la story de SEGURIDAD (SEC-3, cota de lectura) metió `absPath`
  en el `message` de `FileTooLargeError`; `/ayllu/map` echoa `err.message` en el
  500 → la ruta absoluta del vault viajó al cliente. Antes de la story, un
  fichero sobredimensionado simplemente se leía. Lo cazó Fase 5.5 — la fase que
  el orquestador había omitido con la premisa "SEC-3 REDUCE la superficie".
- **Causa raíz**: la mitigación se revisó por lo que impide (leer de más), no por
  lo que añade (un error con contenido nuevo que atraviesa catch-alls existentes).
- **Regla que aplica**: (1) 5.5 no se omite en un ciclo que añade o cambia un
  `throw`/`Error` — el criterio de omisión es "¿añade un camino de error?", no
  "¿reduce la superficie?"; (2) el review greppea plantillas de mensaje por
  variables de ruta y rutas que echoan `err.message` (`review-checks` §14);
  (3) el arreglo es estructural: el mensaje nunca lleva la ruta (stderr sí).

---

## LL-020 — Un claim absoluto del orquestador se greppea contra la telemetría, no se recuerda

- **REQ origen**: REQ-20260901-S7-agentes-overrides
- **Síntoma**: el prompt de 5.5 afirmó que Story C era "el ÚNICO punto que lee
  fuera del vault". Falso (`projectReader.ts:47-49`, desde S2). El po-analyst lo
  había dicho en Fase 1+2 (N5) y el orquestador lo había registrado en
  telemetría — y repitió el absoluto igual. Reenvío = afirmación, cometido
  sobre algo ya corregido.
- **Causa raíz**: la corrección vivía en un JSON que nadie relee al redactar el
  prompt siguiente; la memoria de trabajo del orquestador no es un ledger.
- **Regla que aplica**: antes de cada prompt desde Fase 3, grep de palabras
  absolutas sobre el borrador (cada hit lleva `[VERIFICADO cmd]` o
  `[SIN VERIFICAR]`) y relectura de `hallazgo|correccion` en la telemetría del
  ciclo. Ver `conventions/orchestrator-prompt-claims.md`.

---

## LL-021 — Un instrumento que enumera formas calla ante las que no enumera: falla cerrado

- **REQ origen**: REQ-20260903-S7b-capa-jade-append
- **Síntoma**: el detector de negativos huérfanos (nacido en Story C) reconocía
  `not.toHaveBeenCalled`; un negativo escrito como
  `expect(spy.mock.calls.filter(...)).toHaveLength(0)` le pasó por delante —
  **exit 0 sobre un fichero con huérfano**, reproducido en Fase 5 (F#1). Su
  comentario "control positivo: ver test X" era falso: X no tiene espía. El
  censo posterior halló una tercera forma viva (`mock.calls.some(...)).toBe(false)`)
  y 26/35 ficheros con mocks fuera del alcance (`vi.fn`).
- **Causa raíz**: el instrumento clasificaba por formas enumeradas y trataba
  "no reconocido" como "limpio". Silencio = falso verde estructural. Añadir
  formas una a una es whack-a-mole.
- **Regla que aplica**: forma no reconocida sobre un objetivo rastreado ⇒
  `UNCLASSIFIED`, exit ≠ 0; alcance declarado con cifra; calibración pegada,
  no apuntada. Ver `conventions/instrument-calibration.md` check 6.

---

## LL-022 — "Seguro por construcción" es una claim por clase de amenaza: XSS, red y coste son tres mediciones

- **REQ origen**: REQ-20260903-S7b-capa-jade-append
- **Síntoma**: el orquestador afirmó al usuario que react-markdown era "seguro
  por construcción". Lo era contra XSS (31 payloads) y contra red
  (`components.img` → `<span>`); el parser GFM resultó **superlineal**
  (16/32/64/128 KiB → 75/203/796/2.549 ms; texto plano 6/6/14/33 ms) con
  `MAX_READ_BYTES` = 1 MiB, 8x el peor caso medido. Solo 5.5 lo midió.
- **Causa raíz**: una palabra ("seguro") cubriendo tres clases, de las que se
  habían medido dos. Extrapolación, no reproducción (T9.1).
- **Regla que aplica**: toda dependencia que parsea contenido de terceros
  lleva en el freeze una tabla de escalado (4 duplicaciones hasta la cota de
  lectura, forma adversa vs plana); la cota de render es un early return antes
  del parser y ≤ el mayor tamaño bajo umbral; la claim se escribe por clase
  con su marca. Ver `instrument-calibration.md` check 7; 5.5 no omitible.

---

## LL-023 — Un aplazamiento condicionado caduca solo; la condición se ejecuta, no se recuerda

- **REQ origen**: REQ-20260903-S7b-capa-jade-append
- **Síntoma**: la capa jade se aplazó por SEC-3 (cerrado en S7) y el diff por
  PF-1 (cerrado por el chown del usuario). Ninguno se desbloqueó por decisión:
  el usuario los encontró mirando la pantalla y añadió dos stories en el gate
  1+2. El campo de checkpoint que S7 propuso para esto no se escribió (grep = 0).
- **Causa raíz**: la condición vivía en prosa de una RETRO; nadie la relee
  cuando cambia el hecho que la sostiene.
- **Regla que aplica**: cada aplazamiento es una fila de
  `docs/process/FOLLOW-UPS.md` con un COMANDO de caducidad y su valor de hoy;
  el orquestador corre todos en 3.9 y al cerrar cada story; una fila que flipa
  se re-evalúa en el ciclo. Ver `conventions/conditional-deferrals.md`.

---

## Formato para nuevas lecciones

Cuando el `final-auditor` produce un retro con una lección nueva, añade una
sección a este archivo con este formato:

```markdown
## LL-00X — Título corto (imperativo o descriptivo)

- **REQ origen**: REQ-YYYY-MM-DD-slug
- **Síntoma**: Qué pasó en producción o en review
- **Causa raíz**: Por qué pasó (proceso, no personas)
- **Regla que aplica**: Qué agente + qué checklist cambia para prevenirlo
```

Los prompts de agentes citan `[LL-00X]` en vez de copiar el cuerpo. Esto
mantiene los prompts delgados y permite actualizar las lecciones en un solo
sitio.
