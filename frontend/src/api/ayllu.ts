/**
 * `@tanstack/react-query` hooks over the `AylluMap` / `AylluDoc` contracts
 * (S9-3 AC 12–13). Every response is parsed with the zod schema at the
 * client boundary — a malformed payload surfaces as a query error, never a
 * silent `undefined`/crash.
 */
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { AylluDoc, AylluMap, type AylluDocKind } from "@kuraka-control/contracts";

async function fetchAylluMap(): Promise<AylluMap> {
  const response = await fetch("/api/ayllu/map");
  if (!response.ok) {
    throw new Error(`GET /api/ayllu/map failed with status ${response.status}`);
  }
  return AylluMap.parse(await response.json());
}

/** `queryKey: ["ayllu", "map"]` — fetches + zod-parses the live agent/skill/command map. */
export function useAylluMap(): UseQueryResult<AylluMap, Error> {
  return useQuery({
    queryKey: ["ayllu", "map"],
    queryFn: fetchAylluMap,
  });
}

async function fetchAylluDoc(kind: AylluDocKind, id: string): Promise<AylluDoc> {
  const response = await fetch(`/api/ayllu/doc/${kind}/${encodeURIComponent(id)}`);
  if (!response.ok) {
    throw new Error(`GET /api/ayllu/doc/${kind}/${id} failed with status ${response.status}`);
  }
  return AylluDoc.parse(await response.json());
}

/**
 * `queryKey: ["ayllu", "doc", kind, id]` — `enabled` gates the fetch so it
 * never prefetches every node's full `.md` body eagerly; it only fires once
 * the caller explicitly opens the prompt viewer for that node.
 */
export function useAylluDoc(kind: AylluDocKind, id: string, enabled: boolean): UseQueryResult<AylluDoc, Error> {
  return useQuery({
    queryKey: ["ayllu", "doc", kind, id],
    queryFn: () => fetchAylluDoc(kind, id),
    enabled,
  });
}
