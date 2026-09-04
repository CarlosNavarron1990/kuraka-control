import { ProjectAppendsResponse } from "@kuraka-control/contracts";

/**
 * fetchProjectAppends — GET /api/projects/:name/agent-appends
 *
 * Parses the response with the shared zod schema (ProjectAppendsResponse).
 * Mirrors the fetch+zod-parse pattern from fetchProjectOverrides
 * (api/projectOverrides.ts): a generic error carrying `code`/`detail` from
 * the ApiError envelope — the jade Agentes section never special-cases a
 * 404 here, since the project name was already resolved by the detail-page
 * fetch before this section can mount. The response deliberately carries no
 * `content` field (D-A2, I-A6) — a body is fetched on demand via
 * `fetchLayerFile` (api/projectLayer.ts), never through this endpoint.
 */
export async function fetchProjectAppends(name: string): Promise<ProjectAppendsResponse> {
  const res = await fetch(`/api/projects/${encodeURIComponent(name)}/agent-appends`);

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
  return ProjectAppendsResponse.parse(json);
}
