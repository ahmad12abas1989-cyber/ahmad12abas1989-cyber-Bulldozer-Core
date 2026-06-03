import { describe, it, expect, beforeEach } from "vitest";
import {
  observeRateLimit,
  getRateLimitSummary,
  resetRateLimitMemory,
} from "./rateLimitCore";

describe("rateLimitCore", () => {
  beforeEach(() => {
    resetRateLimitMemory();
  });

  describe("observeRateLimit", () => {
    it("returns allowed=true and observeOnly=true (skeleton mode)", () => {
      const decision = observeRateLimit("ip", "192.168.1.1");
      expect(decision.allowed).toBe(true);
      expect(decision.observeOnly).toBe(true);
    });

    it("returns the correct scope and key", () => {
      const decision = observeRateLimit("session", "sess-abc");
      expect(decision.scope).toBe("session");
      expect(decision.key).toBe("sess-abc");
    });

    it("increments requestCount on repeated calls", () => {
      const d1 = observeRateLimit("ip", "10.0.0.1");
      expect(d1.requestCount).toBe(1);

      const d2 = observeRateLimit("ip", "10.0.0.1");
      expect(d2.requestCount).toBe(2);

      const d3 = observeRateLimit("ip", "10.0.0.1");
      expect(d3.requestCount).toBe(3);
    });

    it("tracks different keys independently", () => {
      observeRateLimit("ip", "key-a");
      observeRateLimit("ip", "key-a");
      observeRateLimit("ip", "key-b");

      const da = observeRateLimit("ip", "key-a");
      const db = observeRateLimit("ip", "key-b");
      expect(da.requestCount).toBe(3);
      expect(db.requestCount).toBe(2);
    });

    it("tracks different scopes independently", () => {
      observeRateLimit("ip", "same-key");
      observeRateLimit("session", "same-key");

      const ipDecision = observeRateLimit("ip", "same-key");
      const sessDecision = observeRateLimit("session", "same-key");
      expect(ipDecision.requestCount).toBe(2);
      expect(sessDecision.requestCount).toBe(2);
    });

    it("records windowStartedAt on first observation", () => {
      const d1 = observeRateLimit("operator", "op-1");
      expect(d1.windowStartedAt).toBeTruthy();

      const d2 = observeRateLimit("operator", "op-1");
      expect(d2.windowStartedAt).toBe(d1.windowStartedAt);
    });

    it("includes observedAt timestamp", () => {
      const decision = observeRateLimit("employee", "emp-1");
      expect(decision.observedAt).toBeTruthy();
      expect(new Date(decision.observedAt).getTime()).not.toBeNaN();
    });
  });

  describe("getRateLimitSummary", () => {
    it("returns empty summary when no observations", () => {
      const summary = getRateLimitSummary();
      expect(summary.totalKeys).toBe(0);
      expect(summary.totalObservations).toBe(0);
      expect(summary.enforcing).toBe(false);
      expect(summary.persistenceEnabled).toBe(false);
      expect(summary.implementationPhase).toBe("skeleton");
    });

    it("counts distinct keys correctly", () => {
      observeRateLimit("ip", "a");
      observeRateLimit("ip", "b");
      observeRateLimit("session", "c");

      const summary = getRateLimitSummary();
      expect(summary.totalKeys).toBe(3);
    });

    it("counts total observations across all entries", () => {
      observeRateLimit("ip", "x");
      observeRateLimit("ip", "x");
      observeRateLimit("ip", "x");
      observeRateLimit("session", "y");

      const summary = getRateLimitSummary();
      expect(summary.totalObservations).toBe(4);
    });

    it("breaks down key count by scope", () => {
      observeRateLimit("ip", "a");
      observeRateLimit("ip", "b");
      observeRateLimit("session", "c");
      observeRateLimit("operator", "d");

      const summary = getRateLimitSummary();
      expect(summary.byScope.ip).toBe(2);
      expect(summary.byScope.session).toBe(1);
      expect(summary.byScope.operator).toBe(1);
      expect(summary.byScope.employee).toBe(0);
      expect(summary.byScope.service_token).toBe(0);
      expect(summary.byScope.generated_product).toBe(0);
    });
  });

  describe("resetRateLimitMemory", () => {
    it("clears all tracked state", () => {
      observeRateLimit("ip", "a");
      observeRateLimit("session", "b");
      resetRateLimitMemory();

      const summary = getRateLimitSummary();
      expect(summary.totalKeys).toBe(0);
      expect(summary.totalObservations).toBe(0);
    });

    it("is a no-op when store is already empty", () => {
      resetRateLimitMemory();
      const summary = getRateLimitSummary();
      expect(summary.totalKeys).toBe(0);
    });
  });
});
