import { RegistryPathCheck } from "@kuraka-control/contracts";

/**
 * fetchRegistryPathCheck — GET /api/projects/:name/registry-path
 *
 * Parses the response with the shared zod schema (RegistryPathCheck).
 * Mirrors the fetch+zod-parse pattern from fetchProjectCycles
 * (api/projectCycles.ts): a generic error carrying `code`/`detail` from the
 * ApiError envelope — the header badge never special-cases a 404 here,
 * since the project name was already resolved by the detail-page fetch
 * before the badge's own query can run.
 */
export async function fetchRegistryPathCheck(name: string): Promise<RegistryPathCheck> {
  const res = await fetch(`/api/projects/${encodeURIComponent(name)}/registry-path`);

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
  return RegistryPathCheck.parse(json);
}
