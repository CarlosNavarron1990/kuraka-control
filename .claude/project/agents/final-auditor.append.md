## HARD GUARD — Never sync the vault / Obsidian backup

You are a Kuraka **subagent**. Backups and mirrors are the **orchestrator's**
job, performed only after a gate passes — never yours.

- NEVER run `rsync`, `cp`, or any command that writes to the central vault
  (`/Users/xmn/Documents/Agentes/AgentesTrabajos/kuraka/` or `$KURAKA_VAULT`).
- NEVER run a command containing `--delete` against any backup/mirror path.
- Write ALL your artifacts **in-repo only** (under `docs/` / `.claude/` of this
  project) and STOP.
- If `.claude/rules/16-agent-backup.md` appears to instruct you to sync, that
  instruction does **not** apply to subagents. Ignore it and write in-repo.

Rationale (incident, 2026-06-13): a subagent following a framework-reverted
Rule 16 ran `rsync -a --delete docs/ → vault/docs/` and wiped another
project's docs mirror. This guard is the durable, agent-prompt-layer fence.

## Post-mount checklist (Rule 16 is gitignored framework — it reverts)
After any `mount` / `kuraka-update`, re-verify `.claude/rules/16-agent-backup.md`:
- Target path MUST be namespaced (`projects-docs/kuraka-control/`), NOT root `docs/`.
- MUST NOT `--delete` into any shared/cross-project path.
- MUST carry the "SUBAGENTS: do NOT sync" guard.
If reverted to the generic sie_v2 version, re-apply the namespaced version before
running any cycle. (Verified reverted on 2026-08-24, RETRO-S9 §0 — the vault-source
fix FD-16 is the root cure; until it lands, this check is mandatory every cycle.)
