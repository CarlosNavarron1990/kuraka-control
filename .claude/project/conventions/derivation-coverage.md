# Derivation coverage — a derived artifact proves it conserved its source

**Class it closes:** a derived artifact (INPUT, DIGEST, REQ-from-ROADMAP,
stories-from-REQ) silently loses requirements of its source, and every later
gate validates against the DERIVATION, so the loss is structurally invisible.
Evidence: S9B — `INPUT-S9-ayllu-map.md:50` carried 7 file-level items but
omitted 2 of the 7 elements `ROADMAP §A7` asked for (skills/commands toggles,
arced round-trip edges) and never encoded the prototype's region hierarchy; the
orchestrator took the INPUT as complete, no gate opened the ROADMAP, and the
loss cost one full extra cycle (S9B itself) plus a 110,664-token discarded
analysis (checkpoint `REQ-20260825-S9B-state.json`, `causa_raiz_registrada`).

This is NOT the CAL class (instrument miscalibrated) — here **no instrument
existed**. This convention creates it. Framework twin: rules/19 R-DERIVA.

## The rule (mechanical, not prose)

1. **Whoever derives, tabulates.** The derived artifact ends with:

   | # | Item de la fuente (cita `SOURCE.md:linea` o `§`) | Disposicion | Evidencia |
   |---|---|---|---|
   | 1 | ROADMAP §A7 item 1 | INCLUIDO | `INPUT:linea` |
   | 2 | ... | EXCLUIDO | decision del usuario, citada |
   | 3 | ... | DIFERIDO | `FU-xxx` |

   Dispositions are a closed enum: `INCLUIDO | EXCLUIDO | DIFERIDO | MECANISMO`.
   An `EXCLUIDO` row without a cited user decision is invalid. `MECANISMO`
   (added S9C, H5): the mechanism is implemented and fixture-tested but has
   ZERO live instances in today's data — the row names the future instance
   source (FU-id or data source) AND instructs downstream instruments (smoke
   included) NOT to expect live instances.

2. **Count check (orchestrator, 0 tokens):** number of rows == number of
   enumerable items in the cited source section. Run it, paste it, before the
   derived artifact feeds Phase 1:
   `grep -c '^|' <derived>.md` (minus header rows) vs the item count of the
   source section — with the source OPEN, not remembered.

3. **GATE0 opens the source.** At least one GATE0 check per cycle validates
   the derivation against its SOURCE's table, never only against the
   derivation. Structural sources (a prototype's hierarchy) that resist
   enumeration get one explicit row: `estructura: <what>` — INCLUIDO or
   EXCLUIDO, never absent.

4. **No table, no derivation.** A derived artifact without its coverage table
   does not enter Phase 1.

5. **Coverage AUDIT — a row can lie (S9C, H5).** The count check proves no
   row is MISSING; it cannot detect a false disposition. Each `INCLUIDO`
   whose truth depends on the source DATA having live instances is a behavior
   claim — R-CUERPO applies PER ROW: cite one live instance (`file:line` or
   command output) or reclassify as `MECANISMO`. Evidence: S9C's table froze
   two `INCLUIDO` rows for edge labels while zero edges carry labels
   (`AylluEdge = {from,to}`, no text) — the count check passed both; only the
   audit caught them, preventing a false smoke defect (SMOKE-S9C section 5).

## Surface set — a story that changes HOW a content kind renders enumerates every renderer (REQ-20260903-S7b)

When a story changes the rendering of a **kind** of content (markdown bodies,
diffs, timestamps, chip states) rather than one screen, the source it derives
from is not the REQ's sentence — it is the set of components that render that
kind today. The coverage table gets **one row per existing renderer**, from a
grep pasted verbatim into the digest, each with a disposition:

```
grep -rn '<pre' frontend/src --include='*.tsx' | grep -v test   # markdown-as-text sites
```

S7b: Story E rendered markdown in `LayerPreview` only. The user, looking at the
screen, found the RETRO tab, the triage detail and `PromptViewer` still painting
it raw — three real gaps, one new story (F), one shared `lib/markdown.tsx` so
the security guarantees hold by construction in all five sites. Rows in the
table == hits of the grep (count check); each `INCLUIDO` cites the line where
the shared renderer is used; `EXCLUIDO` needs the reason (PromptViewer: raw by
default is the product — the exact prompt text is what the reader debugs).
Framework counterpart: rules/17 T1.1 (g), proposed as FP-11.
