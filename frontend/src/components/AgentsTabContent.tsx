import { AppendsSection } from "./AppendsSection.js";
import { OverridesSection, COMPARISON_DISPLAY_MAP } from "./OverridesSection.js";

// ── AgentsTabContent ──────────────────────────────────────────────────────────
//
// Agentes tab body — container for the two governance halves (Story A /
// REQ-20260903-S7b, SCHEMA-FROZEN-REQ-20260903-S7b.md §5 ENMIENDA-F1):
//
//   jade  AppendsSection   — additive `.append.md` fragments; the agent
//                            keeps receiving framework updates.
//   gold  OverridesSection — whole-file overrides; the agent stops
//                            receiving framework updates while it exists.
//
// Order is frozen: jade first, gold after (§1 D1). Each section owns its
// own lazy `useQuery` (["project-appends", name] / ["project-overrides",
// name], both `staleTime: Infinity`) and its own `GovernanceBadge` — this
// container mounts neither query itself.

/** Re-exported so existing consumers of the gold comparison display-map
 *  (LL-009) keep importing it from this module's public surface. */
export { COMPARISON_DISPLAY_MAP };

interface AgentsTabContentProps {
  name: string;
  enabled?: boolean;
}

export function AgentsTabContent({ name, enabled = true }: AgentsTabContentProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "30px" }}>
      <AppendsSection name={name} enabled={enabled} />
      <OverridesSection name={name} enabled={enabled} />
    </div>
  );
}
