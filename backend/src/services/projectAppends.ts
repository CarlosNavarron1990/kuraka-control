/**
 * Service — project layer appends use-case (Story A / REQ-20260903-S7b,
 * SCHEMA-FROZEN-REQ-20260903-S7b.md §4.1).
 *
 * Orchestrates: :name → findProjectByName (registry → the project's OWN fs
 * location) + findProjectDirByName (registry → the VAULT STORE dir, for
 * archived cycle names) → appendsReader → resolveRef per ref → sortAppends
 * → typed response. Does not touch fs directly — repository adapters do.
 *
 * Returns "NOT_FOUND" (sentinel string) when the name is not in the
 * registry. VaultUnreadableError propagates unchanged (route maps to 500).
 */
import type { AgentAppend, ProjectAppendsResponse } from "@kuraka-control/contracts";
import { env } from "../config/env.js";
import { findProjectByName } from "../repositories/projectReader.js";
import { findProjectDirByName } from "../repositories/projectRegistry.js";
import { listAgentAppends, listCycleDirNames } from "../repositories/appendsReader.js";
import { resolveRef, sortAppends } from "../domain/appends.js";

export interface GetProjectAppendsOptions {
  vaultRoot?: string;
}

export async function getProjectAppends(
  name: string,
  opts: GetProjectAppendsOptions = {},
): Promise<ProjectAppendsResponse | "NOT_FOUND"> {
  const vaultRoot = opts.vaultRoot ?? env.vaultRoot;

  const summary = await findProjectByName(name, { vaultRoot });
  if (summary === null) return "NOT_FOUND";

  const projectDir = await findProjectDirByName(name, { vaultRoot });
  const cycleDirs = projectDir === null ? [] : await listCycleDirNames(projectDir);

  const listed = await listAgentAppends(summary.path, vaultRoot);

  const entries: AgentAppend[] = listed.entries.map((entry) => ({
    ...entry,
    refs: entry.refs.map((ref) => ({ ...ref, ...resolveRef(ref.ref, ref.kind, cycleDirs) })),
  }));

  return {
    name,
    registered_path: summary.path,
    state: listed.state,
    entries: sortAppends(entries),
    empty: entries.length === 0,
    truncated: listed.truncated,
  };
}
