import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  getFreezeStatus,
  startFreezeDetector,
  stopFreezeDetector,
} from "./freezeDetector";

describe("freezeDetector", () => {
  afterEach(() => {
    stopFreezeDetector();
  });

  describe("getFreezeStatus", () => {
    it("returns initial state before starting", () => {
      const state = getFreezeStatus();
      expect(state.status).toBe("normal");
      expect(state.freezeCount).toBeTypeOf("number");
      expect(state.lastLagMs).toBeTypeOf("number");
      expect(state.maxLagMs).toBeTypeOf("number");
      expect(state.timestamp).toBeTruthy();
      expect(new Date(state.timestamp).getTime()).not.toBeNaN();
    });

    it("has correct shape", () => {
      const state = getFreezeStatus();
      expect(state).toHaveProperty("status");
      expect(state).toHaveProperty("lastCheckAt");
      expect(state).toHaveProperty("lastLagMs");
      expect(state).toHaveProperty("maxLagMs");
      expect(state).toHaveProperty("freezeCount");
      expect(state).toHaveProperty("lastFreezeAt");
      expect(state).toHaveProperty("timestamp");
    });
  });

  describe("startFreezeDetector / stopFreezeDetector", () => {
    it("can start and stop without errors", () => {
      expect(() => startFreezeDetector()).not.toThrow();
      expect(() => stopFreezeDetector()).not.toThrow();
    });

    it("starting twice is idempotent (no error)", () => {
      startFreezeDetector();
      expect(() => startFreezeDetector()).not.toThrow();
    });

    it("stopping without starting is a no-op", () => {
      expect(() => stopFreezeDetector()).not.toThrow();
    });
  });
});
