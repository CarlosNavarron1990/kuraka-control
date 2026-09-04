/**
 * Service — override-vs-baseline diff use-case (Story D / REQ-20260903-S7b,
 * tab Agentes, gold half).
 *
 * Orchestrates: :name → findProjectDirByName (VAULT STORE dir) →
 * readOverridePair (repository) → typed response. Pass-through of the
 * repository's sentinels; does not touch fs directly.
 */
import type { OverrideDiffResponse } from "@kuraka-control/contracts";
import { env } from "../config/env.js";
import { findProjectDirByName } from "../repositories/projectRegistry.js";
import { readOverridePair } from "../repositories/overrideDiffReader.js";

export interface GetOverrideDiffOptions {
  vaultRoot?: string;
}

export type GetOverrideDiffResult = OverrideDiffResponse | "BAD_REQUEST" | "FORBIDDEN" | "NOT_FOUND";

/**
 * Returns an OverrideDiffResponse for the named project's `<platform>/<rel>`
 * override, or a sentinel when the project is unregistered, the platform/
 * file is not found, `rel` is malformed, or it escapes the store.
 */
export async function getOverrideDiff(
  name: string,
  platform: string,
  rel: string,
  opts: GetOverrideDiffOptions = {},
): Promise<GetOverrideDiffResult> {
  const vaultRoot = opts.vaultRoot ?? env.vaultRoot;

  const projectDir = await findProjectDirByName(name, { vaultRoot });
  if (projectDir === null) return "NOT_FOUND";

  const result = await readOverridePair(projectDir, vaultRoot, platform, rel);
  if (result === "BAD_REQUEST" || result === "FORBIDDEN" || result === "NOT_FOUND") return result;

  return {
    name,
    platform: result.platform,
    rel_path: result.rel_path,
    baseline_rel_path: result.baseline_rel_path,
    comparison: result.comparison,
    baseline_lines: result.baseline_lines,
    override_lines: result.override_lines,
    hunks: result.hunks,
    truncated: result.truncated,
    empty: result.empty,
  };
}
