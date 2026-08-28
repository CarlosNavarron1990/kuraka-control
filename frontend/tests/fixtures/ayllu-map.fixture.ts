/**
 * Small, hand-written `AylluMap` fixture for S9-3/S9B component/composition
 * tests (AC 17). N is deliberately small and explicit (7 agents) — NEVER
 * the real vault's live counts (23 agents / 28 skills / 14 commands).
 *
 * Deliberately NOT pre-sorted alphabetically (drives S3.4/B2 — catches an
 * insertion-order bug in `computeLayout`'s within-lane ordering) and covers
 * every `region` (SCHEMA-FROZEN-REQ-20260825-S9B §1.5's canonical forms):
 * `cycle` (4 agents, incl. the 4a/4b same-numeric-phase stack), `entry`,
 * `on-demand`, and `unclassified`.
 *
 * `fixture-only-agent` is an intentionally fictitious id with NO
 * corresponding `--ag-*` token in tokens.css — every real vault agent gets
 * one after S9's token additions, so a real id could not drive the
 * `--ag-default` fallback assertion (AC 4–5). It doubles as the
 * `unclassified` case here (an id absent from every `kuraka.md` table).
 */
import type { AylluMap } from "@kuraka-control/contracts";

export const AYLLU_MAP_FIXTURE: AylluMap = {
  generated: "2026-08-23",
  suite: "test-fixture",
  agents: [
    {
      id: "story-refiner",
      model: "sonnet",
      skills: ["implement-story"],
      desc: "Refines approved REQs into implementable stories.",
      phase: "2",
      region: "cycle",
      cyclePhase: "2",
    },
    {
      id: "fixture-only-agent",
      model: "sonnet",
      skills: [],
      desc: "Fixture-only id, no --ag-* token — drives the --ag-default fallback.",
      // Absent from every kuraka.md table (D2) — unclassified, not "on
      // purpose hidden": the region that only renders if non-empty (B1).
      region: "unclassified",
    },
    {
      id: "frontend-developer",
      model: "sonnet",
      skills: ["implement-story"],
      desc: "Implements approved frontend stories.",
      phase: "4b",
      region: "cycle",
      cyclePhase: "4b",
    },
    {
      id: "backend-developer",
      model: "sonnet",
      skills: ["implement-story"],
      desc: "Implements approved backend stories.",
      phase: "4a",
      region: "cycle",
      cyclePhase: "4a",
    },
    {
      id: "amauta",
      model: "opus",
      skills: [],
      desc: "Maps an existing project's conventions.",
      // no `phase` — entry agents don't carry a cycle phase.
      region: "entry",
    },
    {
      id: "po-analyst",
      model: "fable",
      skills: ["analyze-requirement"],
      desc: "Analyzes raw requirements into structured REQs.",
      phase: "1",
      region: "cycle",
      cyclePhase: "1",
    },
    {
      id: "jira-ticket-sync",
      model: "sonnet",
      skills: [],
      // Canonical D2 case (freeze §1.5): the body-marker `**Phase:** 0`
      // "lies" for display, but the ON-DEMAND table wins the region.
      desc: "Syncs pending Jira tickets into local docs.",
      phase: "0 (pre-flow, conditional)",
      region: "on-demand",
    },
  ],
  edges: [
    { from: "po-analyst", to: "story-refiner" },
    { from: "story-refiner", to: "backend-developer" },
    { from: "backend-developer", to: "frontend-developer" },
  ],
  skills: [
    { id: "implement-story", desc: "Implements an approved story.", invocable: false, fork: false },
  ],
  skillLinks: [{ agent: "backend-developer", skill: "implement-story", kind: "preloaded" }],
  commands: [
    {
      id: "kuraka",
      desc: "Main orchestrator entry point.",
      agents: ["po-analyst", "story-refiner"],
      skills: ["implement-story"],
    },
  ],
};

export const AYLLU_MAP_EMPTY_FIXTURE: AylluMap = {
  generated: "2026-08-23",
  suite: "test-fixture",
  agents: [],
  edges: [],
  skills: [],
  skillLinks: [],
  commands: [],
  empty: true,
};
