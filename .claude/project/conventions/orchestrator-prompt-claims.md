# Orchestrator prompt claims — absolute claims are grepped, not remembered (kuraka-control)

Rule 19 R-CUERPO says "reenvío = afirmación". S7 (REQ-20260901-S7) showed the
orchestrator re-forwarding a claim it had ALREADY been corrected on: the Phase
5.5 prompt said Story C was "the ONLY point that reads outside the vault";
`projectReader.ts:47-49` had done so since S2, the po-analyst reported it in
Phase 1+2 (telemetry `hallazgos_del_agente_que_cambian_diseno` N5) and the
orchestrator itself recorded it — and repeated the absolute anyway. The
security-reviewer had to re-derive it (S-12).

## The rule (mechanical, 0 tokens, before EVERY subagent prompt from Phase 3 on)

1. **Absolute-claim grep on the prompt draft** (save the draft to the
   scratchpad first):
   `grep -nEi 'único|unico|el (solo|unico)|only|nunca|never|no existe|ningún|ningun|todos|all of' <draft>`
   Every hit carries, inline, `[VERIFICADO <cmd>]` or `[SIN VERIFICAR]`. A hit
   without a mark does not ship.
2. **Corrections ledger re-read:** `grep -n 'hallazgo\|correccion\|contradic' docs/process/agent-telemetry/<REQ>-telemetry.json`
   — every recorded finding that contradicts a line of the draft wins over the
   draft. The telemetry IS the ledger of what agents already told you.
3. **Instrument flags are calibrated once at 3.9** (R-CONTROL 4): a flag added
   to a gate command (`--no-cache`, `--runInBand`, `-x`) runs ONCE in the 3.9
   preflight before it is asked of an agent. S7: `--no-cache` on the six gates
   is not a `tsc` flag (TS5023); the fix-run agent diagnosed INSTRUMENT-BROKEN
   correctly, but the calibration belonged to the orchestrator.

Evidence command for this convention: `grep -c 'VERIFICADO' <draft>` ≥ number of
absolute-claim hits.

## Budget sizing (T0 companion — the target is a claim too)

4. **Per-story targets never go below the `kuraka-policies.md` floor** for the
   phase ("4a/4b per story M" = 100–200K). S7 sized stories at 90–140K,
   80–120K, 100–150K and reported "8 of 9 out of band"; against the policy
   band the three backend stories were IN band (0.95x / 1.22x / 0.97x). A story
   flagged "executes against the live vault / calibrates instruments" is sized
   at the band's ceiling. Phase 3 that must EXECUTE the mechanism on live data
   is sized 100–150K (matches `aggregate-telemetry.py` BUDGETS
   architect-reviewer = 100K/180K), and >1.5x of THAT band still writes its
   cause in the checkpoint before the next invocation.

5. **Story size class (S7b data).** Before invoking 4a/4b, classify the story
   from the freeze's authorized set: **L** = ≥4 new files OR ≥30 planned tests
   OR ≥2 new components; **M** otherwise; **S** = tests-only / ≤3 files. Band:
   S = 0,7× · M = 1,0× · L = **1,3×** the `kuraka-policies` per-story band.
   Reviewers (5 / 5.5) over ≥4 stories in one diff: 1,5× their band. Data:
   S7b's four L stories ran 1,13 / 1,16 / 1,27 / 1,27× against M (all < 1,3×);
   the three S/M stories ran 0,76 / 0,90 / 0,92×; code-reviewer 1,51× and
   security-reviewer 1,54× over six stories. The deviations were sizing, not
   discipline (no run showed the T10 high-tokens/low-tool-use signature).
