import { OverrideDiffResponse } from "@kuraka-control/contracts";

/**
 * fetchOverrideDiff — GET /api/projects/:name/overrides/diff?platform=&path=
 *
 * Mirrors the fetch+zod-parse pattern from fetchProjectOverrides
 * (api/projectOverrides.ts). `encodeURIComponent` on all 3 values (AC7).
 */
export async function fetchOverrideDiff(
  name: string,
  platform: string,
  relPath: string,
): Promise<OverrideDiffResponse> {
  const url = `/api/projects/${encodeURIComponent(name)}/overrides/diff?platform=${encodeURIComponent(platform)}&path=${encodeURIComponent(relPath)}`;
  const res = await fetch(url);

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
  return OverrideDiffResponse.parse(json);
}
