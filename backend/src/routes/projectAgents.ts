/**
 * Route — project-agents routes, sibling of `routes/projects.ts` (Story A /
 * REQ-20260903-S7b, SCHEMA-FROZEN-REQ-20260903-S7b.md §5 ENMIENDA-R1).
 *
 * `routes/projects.ts` was already at 378/400 LOC; this endpoint plus the
 * Story D diff endpoint would have pushed it past the 400-line cap, so both
 * live in this sibling router instead. `projects.ts` gains only the `export`
 * keyword on `withRegisteredProject` (reused here, same envelope semantics
 * — the blank/`/`/`\` name guard, the `NOT_FOUND` → 404 and
 * `VaultUnreadableError` → 500 mappings).
 *
 * GET /projects/:name/agent-appends → 200 ProjectAppendsResponse | 404 NOT_FOUND | 500 VAULT_UNREADABLE
 * GET /projects/:name/overrides/diff → 200 OverrideDiffResponse | 400 BAD_REQUEST | 403 PATH_FORBIDDEN | 404 NOT_FOUND | 500 VAULT_UNREADABLE
 */
import { Router } from "express";
import type { Request, Response } from "express";
import { ERROR_CODE, OverrideDiffQuery } from "@kuraka-control/contracts";
import { withRegisteredProject } from "./projects.js";
import { getProjectAppends } from "../services/projectAppends.js";
import { getOverrideDiff } from "../services/overrideDiff.js";
import { VaultUnreadableError } from "../repositories/projectRegistry.js";

export interface ProjectAgentsRouterOptions {
  vaultRoot?: string;
}

export function createProjectAgentsRouter(options: ProjectAgentsRouterOptions = {}): Router {
  const router = Router();

  // ── GET /projects/:name/agent-appends ───────────────────────────────────────
  // Returns ProjectAppendsResponse (200) or NOT_FOUND (404) or VAULT_UNREADABLE
  // (500). An unreadable/absent project-layer agents/ dir degrades to a typed
  // `state` (never a 404) for a registered project — see AppendsState.
  router.get("/projects/:name/agent-appends", async (req: Request, res: Response) => {
    const name = req.params.name ?? "";
    await withRegisteredProject(name, res, () =>
      getProjectAppends(name, { vaultRoot: options.vaultRoot }),
    );
  });

  // ── GET /projects/:name/overrides/diff?platform=&path= ──────────────────────
  // Story D (SCHEMA-FROZEN §5, §2.2): zod validates the query BEFORE the
  // registry is touched (AC5). FORBIDDEN maps to 403 PATH_FORBIDDEN; an
  // unregistered project, an unknown platform dirent, or a missing file all
  // collapse to the SAME 404 NOT_FOUND (never leaking which one). Codes come
  // from the shared ERROR_CODE constant, per AC5.
  router.get("/projects/:name/overrides/diff", async (req: Request, res: Response) => {
    const name = req.params.name ?? "";

    const parsed = OverrideDiffQuery.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        error: { code: ERROR_CODE.BAD_REQUEST, message: "Invalid platform/path query parameters", detail: {} },
      });
      return;
    }
    const { platform, path: relPath } = parsed.data;

    if (!name || name.trim() === "" || name.includes("/") || name.includes("\\")) {
      res.status(404).json({
        error: { code: ERROR_CODE.NOT_FOUND, message: `Project '${name}' is not registered in the vault`, detail: { name } },
      });
      return;
    }

    try {
      const result = await getOverrideDiff(name, platform, relPath, { vaultRoot: options.vaultRoot });

      if (result === "BAD_REQUEST") {
        res.status(400).json({ error: { code: ERROR_CODE.BAD_REQUEST, message: "Invalid path", detail: {} } });
        return;
      }
      if (result === "FORBIDDEN") {
        res.status(403).json({ error: { code: ERROR_CODE.PATH_FORBIDDEN, message: "Path escapes the override store", detail: {} } });
        return;
      }
      if (result === "NOT_FOUND") {
        res.status(404).json({
          error: { code: ERROR_CODE.NOT_FOUND, message: "Project, platform, or file not found", detail: { name } },
        });
        return;
      }

      res.json(result);
    } catch (err) {
      if (err instanceof VaultUnreadableError) {
        res.status(500).json({
          error: { code: ERROR_CODE.VAULT_UNREADABLE, message: "Cannot read the Kuraka vault", detail: { path: err.vaultPath } },
        });
        return;
      }
      throw err;
    }
  });

  return router;
}
