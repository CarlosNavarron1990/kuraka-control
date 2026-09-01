# SMOKE-S5c — gold content apply (runtime)

> Phase 6.8 mandatory runtime smoke. **GREEN.** Executed 2026-07-07 against a
> DISPOSABLE TEMP vault (`mktemp -d`) — the real vault was NEVER written
> (md5 of all real `agents/*.md` identical before/after: `24814779…0807`).
>
> **GUARDRAIL (AC8): never point `KURAKA_VAULT` at the real vault when running
> this smoke.** The backend is booted with `KURAKA_VAULT=<temp>` explicitly; if
> the env var is unset the app default could resolve to the real vault — always
> pass the temp path and verify it in the `/api/health` response (`vaultRoot`)
> BEFORE posting any apply.

## End-to-end flow (one sentence)
The system can now **physically apply a framework-routed finding's patch onto the
vault's gold `agents/<name>.md` file** (byte-preserving), only after the RL-4
confirm-token round-trip, with the firewall independently refusing any write that
lacks the verified-token capability.

## Route provenance (pinned from the REQ)
`POST /api/triage/:id/apply` — the REQ's named production route. The health probe
confirmed the server under test (`vaultRoot` = the temp vault) before any action.

## Environment (write-safe)
- Throwaway backend `:5191` (`KURAKA_VAULT=$TMPVAULT BACKEND_PORT=5191 npx tsx src/index.ts`).
- Temp vault seeded with: triage card `2026-07-07-smoke-s5c.md` (P2 framework-routed,
  target `agents/smoke-agent.md`), original `agents/smoke-agent.md` (fenced content),
  sidecar `retro-triage/patches/2026-07-07-smoke-s5c.P2.md` — **84 bytes including a
  ``` fence, invalid-UTF-8 bytes (0x80 0xFF) and NO trailing newline** (LL-013 stressors).
- Torn down + temp deleted after. Script: session scratchpad `smoke-s5c.sh`.

## Scenario — confirm round-trip + gold write (the golden path)

| Step | Action | Verified output |
|---|---|---|
| 1 | POST apply `{finding_id:"P2"}` (no token) | **403 `CONFIRM_REQUIRED`**, detail carries `confirm_token` + `target_file: agents/smoke-agent.md` (scope pinned) |
| 2 | re-POST `{finding_id, confirm_token}` | **200**, disk-truth doc shows P2 `status: applied` |
| 3 | Byte check (LL-013) | `agents/smoke-agent.md` on temp vault **Buffer-equal to the sidecar's 84 bytes** (invalid UTF-8 + fences + no trailing newline preserved) |
| 4 | Card cell | `\| P2 \| … \| applied \|` present in the card on disk |
| 5 | Real vault | md5 of all real `agents/*.md` **identical before/after** |
| 6 | Replay same token | **403** — token consumed on first use, no double write |

## Components exercised (closed list)
`routes/triage.ts` apply route → `triageActions.applyTriage` framework branch →
`validateGoldTarget` → `readPatchSidecar` (raw Buffer) → `ConfirmTokenVerified.attest`
→ `writeFrameworkPatch` (STEP-0 refusal path + 6-step containment + atomic write) →
card `setFindingCell` + `writeTriageRecord` → `markTokenUsed`.

## Components NOT exercised (justified)
- **Frontend modal**: copy-only change this cycle (S5c-3), structurally identical to the
  S5b-2 modal already smoke-tested via browser in SMOKE-S5b-2; the token round-trip it
  drives is exactly steps 1–2 above. Accepted by scope.
- **`rules/` targets**: excluded this cut by design (strict `agents/<name>.md`
  validation, REQ OBS-1); recorded follow-up.
- **Propagation to consumer projects (mount)**: RL-3/S7 scope — apply never mounts (RL-6
  verified by grep and by the suite).
