/**
 * Registry-path drift projection (Story C / REQ-20260901-S7, header badge).
 *
 * Wire format for GET /api/projects/:name/registry-path — states whether
 * the registry's `path:` still points at a real, verifiable copy of the
 * project, compared by branch against the last backup. See
 * SCHEMA-FROZEN-REQ-20260901-S7.md §1 D3 (states) and §2.2.
 *
 * Read-only projection: this endpoint NEVER rewrites the registry (I-C1).
 */
import { z } from "zod";

export const RegistryPathStatus = z.enum([
  "ok",
  "missing",
  "not_directory",
  "branch_differs",
  "unverified",
]);
export type RegistryPathStatus = z.infer<typeof RegistryPathStatus>;

export const RegistryPathCheck = z.object({
  name: z.string(),
  registered_path: z.string(), // = ProjectSummary.path (ya público, S1)
  exists: z.boolean().nullable(), // null ⇔ stat falló por algo != ENOENT/ENOTDIR (p.ej. EACCES)
  is_directory: z.boolean().nullable(), // null ⇔ !exists
  head_branch: z.string().nullable(), // parseGitHead; null ⇔ detached | gitfile | ausente | ilegible
  last_backup_branch: z.string().nullable(), // backup.yaml.last_branch; null ⇔ ausente | no-string | "(no-git)"
  last_backup: z.string().nullable(), // backup.yaml.last_backup verbatim
  last_mount: z.string().nullable(), // ProjectSummary.last_mount
  status: RegistryPathStatus,
});
export type RegistryPathCheck = z.infer<typeof RegistryPathCheck>;
