/**
 * Ayllu routes — D5 router factory. Reads NEITHER `process.env` NOR
 * `env.vaultRoot` directly; `vaultRoot` is injected by the caller
 * (`backend/src/index.ts`, the only file that reads `env.vaultRoot`).
 * This is what makes the router testable against a disposable fixture
 * vault without touching `process.env` in tests (freeze D5).
 */
import { Router } from "express";
import { z } from "zod";
import { AGENT_KEY_PATTERN, AylluDocKind, ERROR_CODE } from "@kuraka-control/contracts";
import { buildAylluMap } from "../services/ayllu-map.js";
import {
  BadRequestError,
  NotFoundError,
  readDoc,
} from "../repositories/aylluRepository.js";
import { FileTooLargeError } from "../repositories/boundedRead.js";

// AC 19 — defense-in-depth duplicate of readDoc's own steps 1-2; the SAME
// exported constant, never a locally re-declared regex.
const IdParam = z.string().regex(AGENT_KEY_PATTERN);

export function createAylluRouter({ vaultRoot }: { vaultRoot: string }): Router {
  const router = Router();

  router.get("/ayllu/map", async (_req, res) => {
    try {
      const map = await buildAylluMap(vaultRoot);
      res.status(200).json(map);
    } catch (err) {
      // FIX 5 — a VaultUnreadableError and any other unexpected throw were
      // reported identically anyway; collapsed to one branch so an
      // unexpected throw (e.g. a parse failure) is never mislabeled as
      // "vault unreadable" when the vault itself was perfectly readable.
      res.status(500).json({
        error: {
          code: ERROR_CODE.VAULT_UNREADABLE,
          message: err instanceof Error ? err.message : "unexpected error",
        },
      });
    }
  });

  router.get("/ayllu/doc/:kind/:id", async (req, res) => {
    const kindResult = AylluDocKind.safeParse(req.params.kind);
    if (!kindResult.success) {
      res.status(400).json({
        error: { code: ERROR_CODE.BAD_REQUEST, message: `invalid kind: ${req.params.kind}` },
      });
      return;
    }
    const idResult = IdParam.safeParse(req.params.id);
    if (!idResult.success) {
      res.status(400).json({
        error: { code: ERROR_CODE.BAD_REQUEST, message: `invalid id: ${req.params.id}` },
      });
      return;
    }

    try {
      const raw = readDoc(vaultRoot, kindResult.data, idResult.data);
      res.status(200).json({ kind: kindResult.data, id: idResult.data, raw });
    } catch (err) {
      if (err instanceof BadRequestError) {
        res.status(400).json({ error: { code: ERROR_CODE.BAD_REQUEST, message: err.message } });
        return;
      }
      if (err instanceof NotFoundError) {
        res.status(404).json({ error: { code: ERROR_CODE.NOT_FOUND, message: err.message } });
        return;
      }
      // AC5/E-7 — must be checked BEFORE the catch-all below; `detail` carries
      // only size_bytes/max_bytes, never the absolute server path (SEC5, I-B5).
      if (err instanceof FileTooLargeError) {
        res.status(500).json({
          error: {
            code: ERROR_CODE.FILE_TOO_LARGE,
            message: "file exceeds the size limit",
            detail: { size_bytes: err.size_bytes, max_bytes: err.max_bytes },
          },
        });
        return;
      }
      res.status(500).json({
        error: {
          code: ERROR_CODE.VAULT_UNREADABLE,
          message: err instanceof Error ? err.message : "unreadable",
        },
      });
    }
  });

  return router;
}
