import { useState } from "react";
import type { OverrideEntry } from "@kuraka-control/contracts";
import { OverrideRow } from "./OverridesSection.js";
import { OverrideDiffView } from "./OverrideDiffView.js";

// ── DivergentOverrideRow ─────────────────────────────────────────────────────
//
// Wraps a `divergent` OverrideRow in a native `<details>` (Story D AC9):
// `summary` is the existing row unchanged; the body mounts OverrideDiffView,
// whose own `enabled: open` query option means a closed row makes zero
// fetch and reopening reuses the cache (staleTime: Infinity) — zero refetch.
// Native keyboard support (Enter/Space toggles a focused `<summary>`) needs
// no extra wiring (AC10).

interface DivergentOverrideRowProps {
  name: string;
  platform: string;
  entry: OverrideEntry;
}

export function DivergentOverrideRow({ name, platform, entry }: DivergentOverrideRowProps) {
  const [open, setOpen] = useState(false);

  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary style={{ cursor: "pointer", listStyle: "revert" }}>
        <OverrideRow entry={entry} />
      </summary>
      <div style={{ padding: "6px 10px 10px" }}>
        <OverrideDiffView name={name} platform={platform} relPath={entry.rel_path} open={open} />
      </div>
    </details>
  );
}
