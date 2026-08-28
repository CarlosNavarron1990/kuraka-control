/**
 * `ayllu-classify` — pure region classifier (SCHEMA-FROZEN-REQ-20260825-S9B
 * §1). Fixtures below are a HAND-WRITTEN excerpt shaped like
 * `skills/kuraka.md`'s real tables (headers, columns, marker forms) —
 * never the real vault content, and never asserting absolute counts
 * against it (restriction: no 23/28/14-style fixed numbers).
 */
import { describe, expect, it } from "vitest";
import { classifyAgents } from "../src/services/ayllu-classify.js";

/**
 * Exercises, in one fixture:
 *  - precedence (`test-engineer` appears in TWO Phase-Map rows — first wins)
 *  - phase-token forms (`1`, `2.5`, `4a`, `4b`, `5`, and the Conditional `5 (sub)` -> `5`)
 *  - a row with no backticked Agent cell (the orchestrator pre-flight row) -> no classification
 *  - CELL-SCOPED extraction: `security-reviewer` appears ONLY in the on-demand
 *    table's third column ("Never as a substitute for") — a row-scoped parser
 *    would misclassify it as on-demand; this fixture proves it does not
 *  - entry paragraph extraction, stopping at the blank line
 */
const FIXTURE_RAW = `
## Phase-Agent-Skill Map

| Phase | Agent | Skill | Gate |
|-------|-------|-------|------|
| 1. PO Analysis | \`po-analyst\` | \`analyze-requirement\` | GATE0 |
| 2.5. Test Planning | \`test-engineer\` (mode: TEST_PLANNING) | \`plan-tests\` | User approves |
| 3.9. Environment pre-flight | orchestrator (deterministic, ~0 tokens) | (see below) | Stack boots |
| 4a. Backend Impl | \`backend-developer\` | \`implement-story\` | Lint+test OK |
| 4b. Frontend Impl | \`frontend-developer\` | \`implement-story\` | Lint+test OK |
| 5. Code Review | \`code-reviewer\` | \`review-implementation\` | No BLOCKER |
| 6. Tests | \`test-engineer\` (mode: TEST_WRITING) | \`generate-unit-tests\` | Tests pass |

### Conditional agents

| Phase | Agent | Condition |
|-------|-------|-----------|
| 5 (sub) | \`migration-reviewer\` | Only if migrations exist |

### On-demand agents (outside the phase map)

These agents are NOT part of any cycle phase.

| Agent | Invoke when | Never as a substitute for |
|-------|-------------|---------------------------|
| \`pentest-auditor\` | The user asks for a whole-app audit | Phase 5.5 (\`security-reviewer\` owns the cycle diff) |
| \`jira-ticket-sync\` | The project tracks work in Jira | Phase 1 (it feeds \`po-analyst\`, doesn't replace it) |

Entry agents (\`inti\` → \`arki\` for greenfield, \`amauta\` for brownfield) run
once per project — see \`kuraka-modes.md\` (Bootstrap / Brownfield).

Some unrelated trailing prose that must never be reached, mentioning
\`unreachable-agent\`.
`;

const UNIVERSE = new Set([
  "po-analyst",
  "test-engineer",
  "backend-developer",
  "frontend-developer",
  "code-reviewer",
  "migration-reviewer",
  "pentest-auditor",
  "jira-ticket-sync",
  "security-reviewer",
  "inti",
  "arki",
  "amauta",
  "unreachable-agent",
]);

describe("classifyAgents — happy path (SCHEMA-FROZEN-REQ-20260825-S9B §1.3-1.4)", () => {
  const result = classifyAgents(FIXTURE_RAW, UNIVERSE);

  it("Phase-Map rows classify cycle with the right phase token, including sub-phase suffixes", () => {
    expect(result.get("po-analyst")).toEqual({ region: "cycle", cyclePhase: "1" });
    expect(result.get("backend-developer")).toEqual({ region: "cycle", cyclePhase: "4a" });
    expect(result.get("frontend-developer")).toEqual({ region: "cycle", cyclePhase: "4b" });
    expect(result.get("code-reviewer")).toEqual({ region: "cycle", cyclePhase: "5" });
  });

  it("first-wins precedence: test-engineer keeps its FIRST phase (2.5), the later '6. Tests' row is ignored", () => {
    expect(result.get("test-engineer")).toEqual({ region: "cycle", cyclePhase: "2.5" });
  });

  it("Conditional agents table classifies cycle too; '5 (sub)' reduces to token '5'", () => {
    expect(result.get("migration-reviewer")).toEqual({ region: "cycle", cyclePhase: "5" });
  });

  it("a Phase-Map row with no backticked Agent id (the orchestrator pre-flight row) produces no classification", () => {
    expect(result.has("orchestrator")).toBe(false);
  });

  it("on-demand table classifies from the Agent column only, no cyclePhase", () => {
    expect(result.get("pentest-auditor")).toEqual({ region: "on-demand" });
    expect(result.get("jira-ticket-sync")).toEqual({ region: "on-demand" });
  });

  it("CELL-SCOPED (V6): an id appearing only in the on-demand table's 3rd column is NOT classified on-demand", () => {
    expect(result.has("security-reviewer")).toBe(false);
  });

  it("entry paragraph classifies inti/arki/amauta as entry, with no cyclePhase", () => {
    expect(result.get("inti")).toEqual({ region: "entry" });
    expect(result.get("arki")).toEqual({ region: "entry" });
    expect(result.get("amauta")).toEqual({ region: "entry" });
  });

  it("an id never mentioned in any table is absent from the map (caller applies the unclassified fallback)", () => {
    expect(result.has("unreachable-agent")).toBe(false);
  });
});

describe("classifyAgents — total-function fallback surface", () => {
  it("kurakaRaw undefined (unreadable source) returns an empty map — every id falls back to unclassified", () => {
    const result = classifyAgents(undefined, new Set(["po-analyst"]));
    expect(result.size).toBe(0);
  });

  it("kurakaRaw with none of the expected headers returns an empty map, never throws", () => {
    const result = classifyAgents("# Some unrelated document\n\nJust prose.\n", new Set(["po-analyst"]));
    expect(result.size).toBe(0);
  });
});

describe("classifyAgents — locator/header drift is silent per-source, not fatal (V4/freeze §2.1-2.2)", () => {
  it("a renamed Phase-Map header contributes zero classifications; the other sources still parse", () => {
    const raw = FIXTURE_RAW.replace("## Phase-Agent-Skill Map", "## Renamed Table");
    const result = classifyAgents(raw, UNIVERSE);

    expect(result.has("po-analyst")).toBe(false);
    expect(result.has("backend-developer")).toBe(false);
    // Unaffected sources keep working.
    expect(result.get("migration-reviewer")).toEqual({ region: "cycle", cyclePhase: "5" });
    expect(result.get("pentest-auditor")).toEqual({ region: "on-demand" });
    expect(result.get("inti")).toEqual({ region: "entry" });
  });

  it("a table matching its locator but missing the 'Agent' header column contributes zero classifications", () => {
    const raw = FIXTURE_RAW.replace(
      "| Phase | Agent | Skill | Gate |",
      "| Phase | Owner | Skill | Gate |",
    );
    const result = classifyAgents(raw, UNIVERSE);

    expect(result.has("po-analyst")).toBe(false);
    expect(result.has("backend-developer")).toBe(false);
  });
});

describe("classifyAgents — phase token extraction (§1.3 step 4)", () => {
  it("a Phase cell with no leading digit yields region cycle with no cyclePhase", () => {
    const raw = `
## Phase-Agent-Skill Map

| Phase | Agent | Skill | Gate |
|-------|-------|-------|------|
| n/a | \`po-analyst\` | \`analyze-requirement\` | GATE0 |
`;
    const result = classifyAgents(raw, new Set(["po-analyst"]));
    expect(result.get("po-analyst")).toEqual({ region: "cycle" });
  });
});
