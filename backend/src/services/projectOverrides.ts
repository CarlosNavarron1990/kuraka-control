/**
 * Service — project overrides use-case (Story A / REQ-20260901-S7, tab Agentes).
 *
 * Orchestrates: :name → findProjectDirByName (registry → VAULT STORE dir, not
 * the project's own filesystem path) → listOverridePlatforms (repository) →
 * typed response. Does not touch fs directly — repository adapters do that.
 *
 * Returns "NOT_FOUND" (sentinel string) when the name is not in the registry.
 * VaultUnreadableError (from findProjectDirByName, only when `projects/`
 * itself is unreadable) propagates to the caller unchanged so the route can
 * map it to 500. An absent/empty `overrides/` degrades to
 * `{ platforms: [], empty: true }` — a 200, never a 404/500, for a registered
 * project (AC8).
 */
import type { ProjectOverridesResponse } from "@kuraka-control/contracts";
import { env } from "../config/env.js";
import { findProjectDirByName } from "../repositories/projectRegistry.js";
import { listOverridePlatforms } from "../repositories/overridesReader.js";

export interface GetProjectOverridesOptions {
  vaultRoot?: string;
}

/**
 * Returns a ProjectOverridesResponse for the named project, or the sentinel
 * "NOT_FOUND" when the name is not in the registry.
 */
export async function getProjectOverrides(
  name: string,
  opts: GetProjectOverridesOptions = {},
): Promise<ProjectOverridesResponse | "NOT_FOUND"> {
  const vaultRoot = opts.vaultRoot ?? env.vaultRoot;

  const projectDir = await findProjectDirByName(name, { vaultRoot });
  if (projectDir === null) return "NOT_FOUND";

  const platforms = await listOverridePlatforms(projectDir, vaultRoot);
  const empty = platforms.every((p) => p.entries.length === 0);

  return { name, platforms, empty };
}
