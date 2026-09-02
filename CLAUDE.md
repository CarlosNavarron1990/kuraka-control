# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

**Kuraka Control Plane** — a local, single-user web dashboard to govern the Kuraka
multi-agent framework across consumer projects (hub-and-spoke: *develop in each
project, govern from here*). v1 scope is **observe + act**.

Two things are true and easy to confuse:

1. **This repo is built _by_ Kuraka** (dogfood). The development process is the
   Kuraka orchestrator — see "Development workflow" below.
2. **This repo is a control plane _for_ Kuraka.** The application it will contain
   reads/acts on the Kuraka vault and other registered projects.

## Where the code actually is (read this before assuming the repo is empty)

Branches diverge by cycle and **nothing is merged to `main` yet**:

| Branch | Contains |
|--------|----------|
| `main` | only the `arki` greenfield scaffold (health route + app shell) |
| `feat/s12-design-system` | scaffold + the S12 design system (`theme/tokens.css`, 7 base components, `/showcase`) |
| `origin/feat/s1-registry-projects` (remote-only) | S1–S5c implementation: `domain/{project,drift,projectConfig,triage}`, `repositories/{projectRegistry,projectReader,layerReader,triageReader,writeFirewall}`, `services/{projectList,projectDetail,projectLayer,triageActions,confirmToken}`, `routes/{projects,triage}` + their `*.test.ts` |

So `backend/src/{services,repositories,domain}/` holding only `README.md`
placeholders means *you are on a branch without that work*, not that it was never
built. `git ls-tree -r --name-only origin/feat/s1-registry-projects` is the fastest
way to check whether something already exists before writing it.

The working tree also carries **untracked `docs/process/` artifacts from cycles
S1–S5c** (REQs, stories, frozen schemas, retros, smoke tests) whose code lives on
that remote branch. They are the authoritative record of decisions already made —
read them before re-deriving a contract.

## Commands

Application (npm workspaces, from repo root):

```bash
cp .env.example .env   # set KURAKA_VAULT if the vault is elsewhere
npm install            # one install for all workspaces
make dev               # backend (tsx watch :5174) + frontend (vite :5173) concurrently
make test              # vitest run in backend + frontend
make lint              # eslint src in both workspaces
make typecheck         # tsc --noEmit in both workspaces
make build             # contracts → backend → frontend
make start             # build, then serve from Express (v1 "production" = localhost)
make format            # prettier --write in both workspaces
```

Scope to one workspace or one test with `npm -w`:

```bash
npm -w backend run test -- writeFirewall            # one test file by name filter
npm -w backend run test -- -t "rejects a path escape"   # one test by name
npm -w frontend run test -- LayerTabContent
npm -w backend run typecheck                        # single-workspace gate
```

**Port collision (recurred in 5 consecutive cycles, still unfixed):** `:5174` often
collides with an unrelated project on this machine. Fix with `BACKEND_PORT=5184 make dev`
— Express and the Vite proxy both read that env var, so no source change is needed.

The Kuraka agent-system **structural** harness (no agents/network/LLM):

```bash
python3 -m pytest tests/kuraka/ -v
python3 -m pytest tests/kuraka/test_structure.py::test_should_have_opus_for_judgment_agents -v
```

It guards agent frontmatter + model tier, that `kuraka.md` references every expected
agent, that `output-schemas.md` covers every output-producing phase, and that no
orphan `workflow` references remain. `test_codex_structure.py` does the same for the
Codex export. Add new structural checks here (deterministic, AAA,
`test_should_{check}_{when}` naming, no repo side effects); non-goals are in
`tests/kuraka/README.md`.

## Architecture

Locked by `docs/discovery/brief.md` §Constraints and `docs/discovery/spec-v1.md`;
each decision has an ADR in `docs/arquitectura/`.

**Two pieces, one npm-workspaces monorepo**, with a shared contract package:

- `backend/` — Node + Express 4, TypeScript ESM (`"type": "module"`, so relative
  imports carry the `.js` extension). The **only** piece with filesystem access and
  the ability to shell out to vault scripts. Layers, strictly one-directional:
  `route → service → repository → domain`. `domain/` is pure (no fs, no spawn, no
  env); `repository/` is the fs/subprocess adapter over the vault and project paths
  — there is no ORM because there is no DB.
- `frontend/` — React 18 + Vite + react-router + @tanstack/react-query + Zustand +
  Tailwind v4. Consumes the backend API only. Vite proxies `/api` → Express so the
  browser sees one origin (no CORS).
- `packages/contracts/` — zod schemas, the single source of truth for the HTTP seam:
  the route validates the request with the schema, the frontend `z.infer`s its types.
  Its `exports` map points at `src/index.ts`, so consumers get live TS with no build
  step (the `build` script exists for `make build` only).

**The vault is the source of truth** (`KURAKA_VAULT`, default
`/Users/xmn/Documents/Agentes/AgentesTrabajos/kuraka`). No database — the vault plus
each registered project's live filesystem *is* the store, read fresh per request
(adr-003). State the app itself owns (triage records) lives in `<vault>/retro-triage/`.

### Filesystem & subprocess invariants (BLOCKER-level)

Full text in `.claude/project/conventions/fs-and-vault-safety.md`; these are the ones
that shape every backend design decision:

- **One writer.** Only `WriteFirewall` (`backend/src/repositories/writeFirewall.ts`)
  may call `fs.writeFile` / `mkdir` / `rm`. Any other write is a finding.
- **Write allowlist** (adr-006): `<vault>/retro-triage/*.md`; `<vault>/agents/*.md`
  *only with a human-confirm token*; `<registered-project>/.claude/project/**`.
  Everything else throws — and never a consumer's `backend/` or `frontend/`.
- **One spawner.** Only `ScriptRunner` may `spawn`, always with an **arg array**,
  never a shell string, always surfacing exit code + stdout + stderr.
- **Path containment.** Every path resolves inside {vault root} ∪ {registered project
  roots}; reject `..` and symlink escapes. (A symlink dirent reports neither
  `isFile()` nor `isDirectory()` — this bit the S4 walk.)
- **Never** reference, wrap, or invoke `sync-obsidian.sh` — deprecated (C3). The
  "sync" action is mount-based (vault → project); project → vault backup is out of v1.
- **No silent failure.** Empty is not an error: an empty registry/telemetry/triage
  returns `200` with an empty collection plus `empty: true` so the UI can render a
  first-class empty state. Errors use the uniform envelope
  `{ error: { code, message, detail? } }` (`conventions/api-contract.md`).

### Two-color governance

Gold = **framework** (editable only from this app, writing to the vault's
`agents/*.md`); jade = **project-native** (editable per project). This is a real
authorization rule (adr-007), not decoration: framework applies require the
human-confirm token, and apply is blocked when a sibling triage card targets the same
file. Framework apply and mount-to-all are **never fully automated**.

### Design system (S12)

`frontend/src/theme/tokens.css` defines the Quipu palette (obsidian base, gold `--accent`,
jade, per-agent `--ag-*` dot colors) as `:root` vars, mirrored into a Tailwind v4
`@theme` block so utilities like `bg-surface` / `text-text-2` resolve. **Components
never hard-code a color** — always `var(--…)`. `/showcase` renders every base component
in both governance colors and is the Phase 6.8 visual smoke target.

`PRODUCT.md` sets the product-level UI constraints for new screens: bilingual
(Spanish first), WCAG 2.2 AA, full keyboard nav, visible focus, reduced-motion support;
explain consequences before executing an action on a project or agent.

The RETRO improvement-loop state machine (the heart of "act") is `spec-v1.md` §3 — it
must *close on verification* (`PendienteVerificación` → `Verificado` after K=2 clean
cycles). Data contracts the backend reads are tabulated in `spec-v1.md` §4.

## The `.claude/` layer is gitignored framework, not repo source

`.gitignore` excludes `.claude/agents/`, `.claude/skills/`, `.claude/commands/`,
`.claude/hooks/`, and rules 16–19. These are the **Kuraka framework**, versioned
externally in the vault — *not* source code of this repo:

- The **single source of truth** is the vault at
  `/Users/xmn/Documents/Agentes/AgentesTrabajos/kuraka/`. Never edit backup files
  there directly; change the project source and sync.
- Any change to an agent / skill / command, or to anything under `docs/`, **must be
  mirrored to the vault in the same session** — see `.claude/rules/16-agent-backup.md`.
- If these files are missing after a branch switch, restore them with the
  `sync-from-vault` skill.
- `.claude/settings.json` wires four deterministic enforcement hooks (gate integrity
  on Bash, orchestrator write guard on Write/Edit, telemetry append on Task,
  output validation on SubagentStop). A hook rejection is real feedback — fix the
  cause, don't route around it.
- `.claude/project/` (jade, project-native) is *this repo's* layer: conventions,
  `review-checks/code-reviewer.md`, `glossary.md`, and `agents/*.append.md` prompt
  extensions the framework agents load.

> `.claude/commands/lint.md` and `run-tests.md` and the `python-fastapi` / `vue-pinia`
> stack profiles are inherited defaults from another project (`sie_v2`) and do **not**
> match this stack. The real commands come from `kuraka.config.yaml` (`stack.*`) and
> the `express` / `react` profiles.

## Development workflow — orchestrate via Kuraka, don't code directly

Real features are implemented by the **Kuraka orchestrator**
(`.claude/skills/kuraka.md`, companions `kuraka-modes.md`, `kuraka-policies.md`),
invoked with `/kuraka <feature>`. It drives specialist subagents through a phased
pipeline (PO analysis → story refinement → test planning → architect review + schema
freeze → implementation → code/security review → tests → e2e → deployment → final
audit). Build order for the MVP: **S12 → S1 → S2 → S3 → S4 → S5 → S7** (`spec-v1.md` §6).

Hard rules when acting as the orchestrator (these override the instinct to "just make
the small edit"):

- **Scale the pipeline to risk first** (`rules/17` Rule 0). Announce the chosen phases
  and get user approval *before* invoking any subagent. Default mode is Normal (8
  phases); UI-only / type-only / mechanical changes use reduced pipelines.
- **The orchestrator never writes source files before Phase 4.** All implementation
  goes through `backend-developer` / `frontend-developer`. Editing `docs/` and
  `.claude/` system files is the only exception. On violation: revert, announce,
  re-route, and log `"agent": "orchestrator-direct"` in telemetry (`LL-003`).
- **Per-agent telemetry JSON is mandatory** after *every* subagent invocation (GATE1),
  with `budget_ok` actually computed against the phase threshold. Per-cycle `*.json`
  files are gitignored; the consolidated `docs/process/agent-telemetry/DASHBOARD.md`
  is tracked.
- **Green tests ≠ working feature.** Every cycle runs the Phase 6.8 runtime smoke test
  (or records an explicitly approved skip in the RETRO). Never pipe a gate command —
  the shell reports the pipe's exit code, so a failing suite can read as green (T7).
- **User approval between phases** — never auto-advance.

Token-optimization rules T0–T10 are in `rules/17-kuraka-token-optimizations.md`.
Distilled lessons live in `docs/process/lessons-learned.md`, cited as `[LL-00X]`;
cross-cycle patterns (and the standing open follow-ups) in
`docs/process/RECURRING-ISSUES.md`.

@.claude/rules/19-evidence.md

<!-- kuraka:managed:begin -->
<!-- Managed by kuraka-mount — do not edit inside the markers. -->
@.claude/rules/19-evidence.md
<!-- kuraka:managed:end -->
