# Conditional deferrals expire on their own — the ledger runs the condition (REQ-20260903-S7b)

A deferral justified by a blocker ("jade half after SEC-3", "diff after PF-1")
is a claim with an expiry: the moment the blocker closes, the justification is
gone and the scope is due for re-evaluation. In S7b **both** deferrals had
expired before the cycle opened (SEC-3 closed in S7; PF-1 closed by the user's
chown) and neither was unblocked by decision — the user found them looking at
the screen and added Stories D and E at the 1+2 gate. RETRO-S7 §5.7 proposed a
checkpoint field (`aplazamientos_condicionados`); S7b's checkpoint carries it
0 times. A field the orchestrator must remember to write is prose.

## The rule (mechanical)

1. **Every follow-up / deferral gets a row in `docs/process/FOLLOW-UPS.md`:**
   `id · item · unblock condition · expiry COMMAND · value today · status`.
   The command is what flips when the condition changes (a `grep -c`, a
   `test -f`, a `stat`, a `wc -l`), pasted with today's value.
2. **The orchestrator runs every row's command at 3.9 preflight and at the
   close of each story** (0 tokens). A row whose value flipped is re-evaluated
   for scope **in the running cycle**, never parked for Phase 7; the decision
   (`INCLUIDO` as story / `DIFERIDO` with the new condition / `CERRADO`) is
   written in the row.
3. **`po-analyst` opens the cycle by reading the ledger:** every row whose
   condition already flipped enters the REQ as a candidate with an explicit
   disposition. A REQ that omits a flipped row is incomplete (R-DERIVA on the
   ledger as source).
4. **Phase 7 reconciles the ledger** like the patch ledger: each row's command
   re-run, value updated, count of cycles carried incremented. ≥3 cycles
   carried without decision = the row is escalated to a user question in the
   RETRO's closing message, not silently re-carried.

## El comando de caducidad mide, no decide

Una fila puede llevar 4 ciclos con la accion equivocada escrita. `STASH` decia
"accion de usuario: dropear" desde S9C; al ABRIR el objetivo en S7b+1 resulto que
su contenido ya estaba en `HEAD` — era redundante, no pendiente.

**Regla:** antes de arrastrar una fila un ciclo mas, correr su comando Y ABRIR el
objetivo. Un `git stash show -p` cuesta 0 tokens; cuatro ciclos de arrastre no.
Lo mismo aplico a `FU-S7b-1`, cuya "discrepancia" (2 vs 4) resulto ser dos
comandos midiendo cosas distintas: el store solo guarda lo divergente, el
proyecto tiene 4 agentes propios. **Ninguno de los dos numeros estaba mal.**
