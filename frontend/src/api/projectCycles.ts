import { ProjectCyclesResponse } from "@kuraka-control/contracts";

/**
 * fetchProjectCycles — GET /api/projects/:name/cycles
 *
 * Parses the response with the shared zod schema (ProjectCyclesResponse).
 * Mirrors the fetch+zod-parse pattern from fetchLayerTree (projectLayer.ts):
 * a non-404/500-specific generic error carrying `code`/`detail` from the
 * ApiError envelope, since the RETRO/Telemetría tabs never special-case a
 * 404 here (the project name was already resolved by the detail-page fetch
 * before either tab can mount).
 */
export async function fetchProjectCycles(name: string): Promise<ProjectCyclesResponse> {
  const res = await fetch(`/api/projects/${encodeURIComponent(name)}/cycles`);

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
  return ProjectCyclesResponse.parse(json);
}
