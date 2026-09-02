import { ProjectOverridesResponse } from "@kuraka-control/contracts";

/**
 * fetchProjectOverrides — GET /api/projects/:name/overrides
 *
 * Parses the response with the shared zod schema (ProjectOverridesResponse).
 * Mirrors the fetch+zod-parse pattern from fetchProjectCycles
 * (api/projectCycles.ts): a generic error carrying `code`/`detail` from the
 * ApiError envelope — the Agentes tab never special-cases a 404 here, since
 * the project name was already resolved by the detail-page fetch before
 * this tab can mount.
 */
export async function fetchProjectOverrides(name: string): Promise<ProjectOverridesResponse> {
  const res = await fetch(`/api/projects/${encodeURIComponent(name)}/overrides`);

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const message =
      body?.error?.message ?? `Request failed with status ${res.status}`;
    const err = new Error(message) as Error & { code: string; detail: unknown };
    err.code = body?.error?.code ?? "UNKNOWN";
    err.detail = body?.error?.detail ?? null;
    throw err;
  }

  const json = await res.json();
  return ProjectOverridesResponse.parse(json);
}
