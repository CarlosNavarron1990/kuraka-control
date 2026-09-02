/**
 * Service — registry-path drift use-case (Story C / REQ-20260901-S7, header badge).
 *
 * Orchestrates: :name → findProjectByName (registry summary → `path`,
 * `last_mount`) + findProjectDirByName (VAULT STORE dir → `backup.yaml`) →
 * probeRegisteredPath + readBackupYaml → classifyRegistryPath → typed
 * response. Does not touch fs directly — repository adapters do that.
 *
 * Returns "NOT_FOUND" (sentinel string) when the name is not in the
 * registry — in that case `probeRegisteredPath` is never invoked, so `stat`
 * never runs against an unregistered name (I-C2). VaultUnreadableError
 * (from findProjectByName / findProjectDirByName) propagates to the caller
 * unchanged so the route can map it to 500. Never writes the registry (I-C1).
 */
import type { RegistryPathCheck } from "@kuraka-control/contracts";
import { env } from "../config/env.js";
import { findProjectByName } from "../repositories/projectReader.js";
import { findProjectDirByName } from "../repositories/projectRegistry.js";
import { probeRegisteredPath, readBackupYaml } from "../repositories/registryPathProbe.js";
import { classifyRegistryPath } from "../domain/registryPath.js";

export interface GetRegistryPathCheckOptions {
  vaultRoot?: string;
}

/**
 * Returns a RegistryPathCheck for the named project, or the sentinel
 * "NOT_FOUND" when the name is not in the registry.
 */
export async function getRegistryPathCheck(
  name: string,
  opts: GetRegistryPathCheckOptions = {},
): Promise<RegistryPathCheck | "NOT_FOUND"> {
  const vaultRoot = opts.vaultRoot ?? env.vaultRoot;

  const summary = await findProjectByName(name, { vaultRoot });
  if (summary === null) return "NOT_FOUND";

  const [probe, projectDir] = await Promise.all([
    probeRegisteredPath(summary.path),
    findProjectDirByName(name, { vaultRoot }),
  ]);

  const backup =
    projectDir === null
      ? { last_backup_branch: null, last_backup: null }
      : await readBackupYaml(projectDir);

  const status = classifyRegistryPath({
    exists: probe.exists,
    is_directory: probe.is_directory,
    head_branch: probe.head_branch,
    last_backup_branch: backup.last_backup_branch,
  });

  return {
    name,
    registered_path: summary.path,
    exists: probe.exists,
    is_directory: probe.is_directory,
    head_branch: probe.head_branch,
    last_backup_branch: backup.last_backup_branch,
    last_backup: backup.last_backup,
    last_mount: summary.last_mount,
    status,
  };
}
