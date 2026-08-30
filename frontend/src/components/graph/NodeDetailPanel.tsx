/**
 * NodeDetailPanel — side card for the selected graph node (AC 15).
 * Kind-specific fields (model/phase/skills for agents, invocable/fork for
 * skills, agents/skills for commands) render only when present. The
 * "relaciones" section (SCHEMA-FROZEN-REQ-20260829-S9C §5.4, I5) is the
 * text-form safeguard for the dimmed graph: a relation is never conveyed
 * ONLY by opacity — it's always also here as plain text, derived from the
 * SAME `computeRelatedSet`/`deriveRelationLines` source as the canvas's own
 * `.hot`/`.dimmed` classes.
 */
import type { GraphNodeKind } from "../../lib/graphLayout.js";

export interface SelectedNodeDetail {
  key: string;
  kind: GraphNodeKind;
  id: string;
  desc: string;
  model?: string;
  phase?: string;
  skills?: string[];
  invocable?: boolean;
  fork?: boolean;
  agents?: string[];
  receivesFrom: string[];
  deliversTo: string[];
  summonedBy: string[];
}

interface NodeDetailPanelProps {
  node: SelectedNodeDetail;
  onClose: () => void;
  onViewPrompt: () => void;
}

const KIND_LABEL: Record<GraphNodeKind, string> = {
  agent: "Agente",
  skill: "Skill",
  command: "Comando",
};

export function NodeDetailPanel({ node, onClose, onViewPrompt }: NodeDetailPanelProps) {
  return (
    <aside
      className="flex flex-col gap-3 p-4 rounded-lg w-80 flex-shrink-0"
      style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
      aria-label={`Detalle de ${node.id}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-3)" }}>
            {KIND_LABEL[node.kind]}
          </span>
          <h2 className="text-base font-semibold" style={{ color: "var(--text)" }}>
            {node.id}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar detalle"
          className="text-sm"
          style={{ color: "var(--text-3)" }}
        >
          ✕
        </button>
      </div>

      <p className="text-sm" style={{ color: "var(--text-2)" }}>
        {node.desc}
      </p>

      {node.model !== undefined && (
        <p className="text-xs" style={{ color: "var(--text-3)" }}>
          modelo: <span style={{ color: "var(--text-2)" }}>{node.model}</span>
        </p>
      )}
      {node.phase !== undefined && (
        <p className="text-xs" style={{ color: "var(--text-3)" }}>
          fase: <span style={{ color: "var(--text-2)" }}>{node.phase}</span>
        </p>
      )}
      {node.skills !== undefined && node.skills.length > 0 && (
        <p className="text-xs" style={{ color: "var(--text-3)" }}>
          skills: <span style={{ color: "var(--text-2)" }}>{node.skills.join(", ")}</span>
        </p>
      )}
      {node.agents !== undefined && node.agents.length > 0 && (
        <p className="text-xs" style={{ color: "var(--text-3)" }}>
          agentes: <span style={{ color: "var(--text-2)" }}>{node.agents.join(", ")}</span>
        </p>
      )}
      {node.invocable !== undefined && (
        <p className="text-xs" style={{ color: "var(--text-3)" }}>
          invocable: <span style={{ color: "var(--text-2)" }}>{node.invocable ? "sí" : "no"}</span>
        </p>
      )}

      {(node.receivesFrom.length > 0 || node.deliversTo.length > 0 || node.summonedBy.length > 0) && (
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-3)" }}>
            relaciones
          </span>
          {node.receivesFrom.length > 0 && (
            <p className="text-xs" style={{ color: "var(--text-3)" }}>
              recibe de: <span style={{ color: "var(--text-2)" }}>{node.receivesFrom.join(", ")}</span>
            </p>
          )}
          {node.deliversTo.length > 0 && (
            <p className="text-xs" style={{ color: "var(--text-3)" }}>
              entrega a: <span style={{ color: "var(--text-2)" }}>{node.deliversTo.join(", ")}</span>
            </p>
          )}
          {node.summonedBy.length > 0 && (
            <p className="text-xs" style={{ color: "var(--text-3)" }}>
              convocado por: <span style={{ color: "var(--text-2)" }}>{node.summonedBy.join(", ")}</span>
            </p>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={onViewPrompt}
        className="self-start px-3 py-1.5 rounded text-sm font-medium"
        style={{ background: "var(--surface-2)", border: "1px solid var(--accent)", color: "var(--accent)" }}
      >
        Ver prompt completo
      </button>
    </aside>
  );
}
