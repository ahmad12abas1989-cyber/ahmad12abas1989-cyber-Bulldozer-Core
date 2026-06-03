import { describe, it, expect } from "vitest";
import { generateRequestId } from "./requestId";

describe("generateRequestId", () => {
  it("returns a 16-character hex string", () => {
    const id = generateRequestId();
    expect(id).toMatch(/^[0-9a-f]{16}$/);
  });

  it("generates unique IDs on successive calls", () => {
    const ids = new Set(Array.from({ length: 100 }, () => generateRequestId()));
    expect(ids.size).toBe(100);
  });

  it("has consistent length", () => {
    for (let i = 0; i < 50; i++) {
      expect(generateRequestId()).toHaveLength(16);
    }
  });
});
