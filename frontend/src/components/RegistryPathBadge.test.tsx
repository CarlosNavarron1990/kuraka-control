import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import type { RegistryPathCheck } from "@kuraka-control/contracts";
import { RegistryPathBadge, REGISTRY_PATH_DISPLAY_MAP } from "./RegistryPathBadge.js";

/**
 * RegistryPathBadge unit tests (Story C / REQ-20260901-S7, header badge).
 * All fixtures are synthetic — no test fixes a vault-real branch/date name
 * (rules/17 T9.1 / SCHEMA-FROZEN I-A6).
 */

afterEach(() => {
  cleanup();
});

function makeCheck(overrides: Partial<RegistryPathCheck> = {}): RegistryPathCheck {
  return {
    name: "fixture-proj",
    registered_path: "/synthetic/fixture-proj",
    exists: true,
    is_directory: true,
    head_branch: "main",
    last_backup_branch: "main",
    last_backup: "2026-09-01",
    last_mount: "2026-09-01",
    status: "ok",
    ...overrides,
  };
}

describe("RegistryPathBadge — each status renders the correct label", () => {
  it('renders "ruta verificada" for status ok', () => {
    render(<RegistryPathBadge check={makeCheck({ status: "ok" })} />);
    expect(screen.getByText("ruta verificada")).toBeTruthy();
  });

  it('renders "la ruta registrada no existe en disco" for status missing', () => {
    render(
      <RegistryPathBadge
        check={makeCheck({ status: "missing", exists: false, is_directory: null, head_branch: null })}
      />,
    );
    expect(screen.getByText("la ruta registrada no existe en disco")).toBeTruthy();
  });

  it('renders "la ruta registrada no es un directorio" for status not_directory', () => {
    render(
      <RegistryPathBadge
        check={makeCheck({ status: "not_directory", is_directory: false, head_branch: null })}
      />,
    );
    expect(screen.getByText("la ruta registrada no es un directorio")).toBeTruthy();
  });

  it('renders "copia en rama X · último respaldo desde Y" for status branch_differs', () => {
    render(
      <RegistryPathBadge
        check={makeCheck({
          status: "branch_differs",
          head_branch: "test/overrides-drift-badge",
          last_backup_branch: "feat/integration-s1-s9",
          last_backup: "2026-08-31",
        })}
      />,
    );
    expect(
      screen.getByText(
        "copia en rama test/overrides-drift-badge · último respaldo desde feat/integration-s1-s9",
      ),
    ).toBeTruthy();
  });

  it('renders "ruta sin verificar" for status unverified', () => {
    render(
      <RegistryPathBadge
        check={makeCheck({ status: "unverified", head_branch: null, last_backup_branch: null })}
      />,
    );
    expect(screen.getByText("ruta sin verificar")).toBeTruthy();
  });
});

describe("RegistryPathBadge — a11y (AC8)", () => {
  it("is keyboard-focusable (tabIndex=0)", () => {
    render(<RegistryPathBadge check={makeCheck({ status: "ok" })} />);
    const el = screen.getByText("ruta verificada").closest("[tabindex]");
    expect(el?.getAttribute("tabindex")).toBe("0");
  });

  it("carries the consequence text in its accessible name (aria-label)", () => {
    render(<RegistryPathBadge check={makeCheck({ status: "ok" })} />);
    const el = screen.getByText("ruta verificada").closest("[aria-label]");
    expect(el?.getAttribute("aria-label")).toContain("Config, Project Layer y la sección jade de Agentes");
  });

  it("carries the English consequence subtitle in title", () => {
    render(<RegistryPathBadge check={makeCheck({ status: "ok" })} />);
    const el = screen.getByText("ruta verificada").closest("[title]");
    expect(el?.getAttribute("title")).toContain("Config, Project Layer and the jade Agents section");
  });
});

describe("RegistryPathBadge — REGISTRY_PATH_DISPLAY_MAP variants", () => {
  it("exports the map with all five statuses", () => {
    const keys = Object.keys(REGISTRY_PATH_DISPLAY_MAP);
    expect(keys).toEqual(
      expect.arrayContaining(["ok", "missing", "not_directory", "branch_differs", "unverified"]),
    );
  });

  it("maps ok to jade and missing to warning", () => {
    expect(REGISTRY_PATH_DISPLAY_MAP.ok.variant).toBe("jade");
    expect(REGISTRY_PATH_DISPLAY_MAP.missing.variant).toBe("warning");
  });

  it("maps unverified to muted and branch_differs to accent", () => {
    expect(REGISTRY_PATH_DISPLAY_MAP.unverified.variant).toBe("muted");
    expect(REGISTRY_PATH_DISPLAY_MAP.branch_differs.variant).toBe("accent");
  });
});
