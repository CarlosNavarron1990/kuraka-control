import { describe, it, expect, vi, afterEach } from "vitest";
import { fetchOverrideDiff } from "./overrideDiff.js";

/**
 * Unit tests for fetchOverrideDiff (Story D / REQ-20260903-S7b AC7).
 * `fetch` is stubbed globally — no network, no MSW dependency (mirrors the
 * pattern used by the api-layer's zod-parse contract elsewhere in this repo).
 */

function _mockFetchOnce(status: number, body: unknown): ReturnType<typeof vi.fn> {
  const mockFetch = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
  vi.stubGlobal("fetch", mockFetch);
  return mockFetch;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchOverrideDiff — URL construction (AC7)", () => {
  it("should URL-encode name, platform, and path in the request URL", async () => {
    // Arrange
    const mockFetch = _mockFetchOnce(200, {
      name: "proj a",
      platform: "claude",
      rel_path: "agents/x.md",
      baseline_rel_path: "agents/x.md",
      comparison: "identical",
      baseline_lines: 1,
      override_lines: 1,
      hunks: [],
      truncated: false,
      empty: true,
    });

    // Act
    await fetchOverrideDiff("proj a", "claude", "agents/weird name.md");

    // Assert
    const calledUrl = mockFetch.mock.calls[0]?.[0] as string;
    expect(calledUrl).toBe(
      "/api/projects/proj%20a/overrides/diff?platform=claude&path=agents%2Fweird%20name.md",
    );
  });
});

describe("fetchOverrideDiff — success: parses with OverrideDiffResponse", () => {
  it("should return the parsed, zod-valid response body", async () => {
    // Arrange
    _mockFetchOnce(200, {
      name: "fixture-proj",
      platform: "claude",
      rel_path: "agents/x.md",
      baseline_rel_path: "agents/x.md",
      comparison: "divergent",
      baseline_lines: 3,
      override_lines: 4,
      hunks: [{ old_start: 1, old_lines: 3, new_start: 1, new_lines: 4, lines: [] }],
      truncated: false,
      empty: false,
    });

    // Act
    const result = await fetchOverrideDiff("fixture-proj", "claude", "agents/x.md");

    // Assert
    expect(result.comparison).toBe("divergent");
    expect(result.hunks).toHaveLength(1);
  });
});

describe("fetchOverrideDiff — error envelope", () => {
  it("should throw an Error carrying the backend's error code and message on a non-ok response", async () => {
    // Arrange
    _mockFetchOnce(403, { error: { code: "PATH_FORBIDDEN", message: "Path escapes the override store" } });

    // Act / Assert
    await expect(fetchOverrideDiff("fixture-proj", "claude", "../etc")).rejects.toMatchObject({
      code: "PATH_FORBIDDEN",
      message: "Path escapes the override store",
    });
  });
});
