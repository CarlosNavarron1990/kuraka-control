# ADR-003 — Live filesystem read strategy

**Status:** accepted · **Date:** 2026-06-07 · **Amended:** 2026-08-23 (catalog count is a rule, not the number 16 — see Amendment)

## Context
The backend must read, **live on every request**, three filesystems (C2/C4):
1. The **vault** at `KURAKA_VAULT` — registry (`projects/*.md`), agents
   (`agents/*.md`), triage (`retro-triage/*.md`), budgets (in
   `aggregate-telemetry.py`).
2. Each **registered project** by walking its `path` from the registry —
   `kuraka.config.yaml`, `.claude/project/**`, `docs/process/RECURRING-ISSUES.md`,
   `docs/process/agent-telemetry/*-telemetry.json`.
3. **Drift** = mounted `kuraka_version` (read from project fs) vs vault current.

"Live" means: no caching layer that can go stale silently; the operator edits a
file in Obsidian/an IDE and the UI reflects it on next fetch (NFR: no silent
failure; FR-2.3 "read live").

## Decision
- A **`repository` layer** of read adapters, each pure I/O + parse:
  - `VaultRepository` — reads vault paths, parses frontmatter via **gray-matter**.
  - `ProjectRepository` — given a registry entry, walks the project path,
    parses `kuraka.config.yaml` via **yaml**, reads the project layer tree.
  - `TelemetryRepository` — globs `*-telemetry.json`, `JSON.parse`.
  - `BudgetRepository` — extracts the `BUDGETS` dict from
    `aggregate-telemetry.py` (regex/AST-lite parse; 13 budgeted agents).
- **Read on request, no persistent cache.** Optional short-lived per-request
  memoization only. A directory that is missing/unreadable returns a typed
  empty/error result the API surfaces explicitly (never a swallowed exception).
- All reads go through a **path resolver** that refuses to escape the allowed
  roots (vault root + each registered project root). See adr-006.

## Rationale
- The fleet is ~3 projects of small markdown/JSON files → full reads per request
  are cheap; correctness (always-fresh) beats a cache that can lie.
- gray-matter + yaml are pure-JS, no native build; align with C5's "no external
  native deps" spirit on our side too.

## Consequences
- Cross-project aggregation (telemetry, dedup) is O(files) per request. Fine for
  v1; if the registry grows, add an in-memory index invalidated by the watcher
  (adr-004) — not before. Recorded as a future lever, not built now.
- The 16-vs-13 agent question (open #2) is answered here **by rule, not by
  number**: the **agent catalog is whatever `<vault>/agents/*.md` contains at
  read time** (16 files when this ADR was drafted; 23 as of 2026-08-23);
  **budgeted = the agents present in the `BUDGETS` dict**. The UI count source
  is unambiguous: catalog count from `agents/*.md`, budget bars only for agents
  present in `BUDGETS`. **No contract, schema, enum, or test may bake the
  catalog count or the member list** — `AgentKey` in `packages/contracts` is an
  open `z.string().regex(/^[a-z0-9_-]+$/)` (external, live-read vault
  vocabulary), never a closed literal enum. See domain-model.md.

## Amendment — 2026-08-23 (REQ-20260823-S9, user decision Q1)

The original Consequences bullet recorded "**agent catalog = 16**" as if the
number were part of the decision. It was a snapshot, and it went stale (the
vault holds 23 agents today). The *rule* of this ADR — catalog count comes
from `agents/*.md`, read live — survives unchanged; the baked number is
removed above. Concretely:

- `packages/contracts` `AgentKey` is widened from the closed 16-literal
  `z.enum` to `z.string().regex(AGENT_KEY_PATTERN)` with
  `AGENT_KEY_PATTERN = /^[a-z0-9_-]+$/` (basename-safe by construction).
- App-owned route vocabulary (e.g. `AylluDocKind = "agent"|"skill"|"command"`)
  stays a closed `z.enum` — the open-string rule applies only to vocabulary
  the vault owns (LL-008 precedent, REQ-20260704 §10.8).
- Any future test or schema that hardcodes today's counts (23/28/14) repeats
  the same defect and is a review BLOCKER.

Amended by the Phase 3 architect review of REQ-20260823-S9
(`docs/process/schemas/SCHEMA-FROZEN-REQ-20260823-S9.md`).
