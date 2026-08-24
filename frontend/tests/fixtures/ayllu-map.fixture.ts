/**
 * Small, hand-written `AylluMap` fixture for S9-3 component/composition
 * tests (AC 17). N is deliberately small and explicit (5 agents) — NEVER
 * the real vault's live counts (23 agents / 28 skills / 14 commands).
 *
 * Deliberately NOT pre-sorted alphabetically (drives S3.4 — catches an
 * insertion-order bug in `computeLayout`'s within-lane ordering) and
 * includes both phased and unphased agents (drives S3.2/S3.3/S3.7/S3.8).
 *
 * `fixture-only-agent` is an intentionally fictitious id with NO
 * corresponding `--ag-*` token in tokens.css — every real vault agent gets
 * one after this story's token additions, so a real id could not drive the
 * `--ag-default` fallback assertion (AC 4–5).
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
    },
    {
      id: "fixture-only-agent",
      model: "sonnet",
      skills: [],
      desc: "Fixture-only id, no --ag-* token — drives the --ag-default fallback.",
      // no `phase` — unphased, listed BEFORE "amauta" (alphabetically after)
      // so insertion order and alphabetical order disagree (S3.4).
    },
    {
      id: "backend-developer",
      model: "sonnet",
      skills: ["implement-story"],
      desc: "Implements approved backend stories.",
      phase: "4a",
    },
    {
      id: "amauta",
      model: "opus",
      skills: [],
      desc: "Maps an existing project's conventions.",
      // no `phase` — second unphased agent.
    },
    {
      id: "po-analyst",
      model: "fable",
      skills: ["analyze-requirement"],
      desc: "Analyzes raw requirements into structured REQs.",
      phase: "1",
    },
  ],
  edges: [
    { from: "po-analyst", to: "story-refiner" },
    { from: "story-refiner", to: "backend-developer" },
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
