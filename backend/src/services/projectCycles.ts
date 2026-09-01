/**
 * Service — project archived cycles use-case (Story A / REQ-20260831-S6).
 *
 * Orchestrates: :name → findProjectDirByName (registry, vault store dir) →
 * readRawCycles (repository) → buildCycles (domain, pure curation + sort) →
 * typed response. Does not touch fs directly — repository adapters do that.
 *
 * Returns "NOT_FOUND" (sentinel string) when the name is not in the registry.
 * VaultUnreadableError (from findProjectDirByName, only when `projects/`
 * itself is unreadable) propagates to the caller unchanged so the route can
 * map it to 500. An absent/non-directory `cycles/` degrades to
 * `{ cycles: [], empty: true }` — a 200, never a 404/500, for a registered
 * project (A3).
 */
import type { ProjectCyclesResponse } from "@kuraka-control/contracts";
import { env } from "../config/env.js";
import { findProjectDirByName } from "../repositories/projectRegistry.js";
import { readRawCycles } from "../repositories/cyclesReader.js";
import { buildCycles } from "../domain/cycles.js";

export interface GetProjectCyclesOptions {
  vaultRoot?: string;
}

/**
 * Returns a ProjectCyclesResponse for the named project, or the sentinel
 * "NOT_FOUND" when the name is not in the registry.
 */
export async function getProjectCycles(
  name: string,
  opts: GetProjectCyclesOptions = {},
): Promise<ProjectCyclesResponse | "NOT_FOUND"> {
  const vaultRoot = opts.vaultRoot ?? env.vaultRoot;

  const projectDir = await findProjectDirByName(name, { vaultRoot });
  if (projectDir === null) return "NOT_FOUND";

  // readRawCycles never throws — an absent/non-directory cycles/ degrades to [].
  const bundles = await readRawCycles(projectDir);
  const cycles = buildCycles(bundles);

  return { name, cycles, empty: cycles.length === 0 };
}
