import { describe, it, expect, vi } from "vitest";
import { emit, subscribe, unsubscribe, getEventStats } from "./eventBus";

describe("eventBus", () => {
  describe("emit", () => {
    it("returns a BusEvent with correct fields", () => {
      const event = emit("test:event", "test-source", { foo: "bar" });
      expect(event.eventName).toBe("test:event");
      expect(event.source).toBe("test-source");
      expect(event.payload).toEqual({ foo: "bar" });
      expect(event.id).toMatch(/^[0-9a-f]{8}$/);
      expect(new Date(event.timestamp).getTime()).not.toBeNaN();
    });

    it("includes requestId when provided", () => {
      const event = emit("test:req", "src", {}, "req-123");
      expect(event.requestId).toBe("req-123");
    });

    it("omits requestId when not provided", () => {
      const event = emit("test:noreq", "src", {});
      expect(event.requestId).toBeUndefined();
    });

    it("increments totalEmitted", () => {
      const before = getEventStats().totalEmitted;
      emit("test:count", "src");
      const after = getEventStats().totalEmitted;
      expect(after).toBe(before + 1);
    });

    it("tracks event counts per event name", () => {
      const uniqueName = `test:unique-${Date.now()}`;
      emit(uniqueName, "src");
      emit(uniqueName, "src");
      const stats = getEventStats();
      expect(stats.eventCounts[uniqueName]).toBe(2);
    });
  });

  describe("subscribe / unsubscribe", () => {
    it("calls handler when event is emitted", () => {
      const handler = vi.fn();
      subscribe("test:sub", handler);
      emit("test:sub", "src", { data: 1 });
      expect(handler).toHaveBeenCalledOnce();
      expect(handler.mock.calls[0][0].payload).toEqual({ data: 1 });
      unsubscribe("test:sub", handler);
    });

    it("does not call handler after unsubscribe", () => {
      const handler = vi.fn();
      subscribe("test:unsub", handler);
      unsubscribe("test:unsub", handler);
      emit("test:unsub", "src");
      expect(handler).not.toHaveBeenCalled();
    });

    it("supports multiple handlers for same event", () => {
      const h1 = vi.fn();
      const h2 = vi.fn();
      subscribe("test:multi", h1);
      subscribe("test:multi", h2);
      emit("test:multi", "src");
      expect(h1).toHaveBeenCalledOnce();
      expect(h2).toHaveBeenCalledOnce();
      unsubscribe("test:multi", h1);
      unsubscribe("test:multi", h2);
    });

    it("swallows handler errors without crashing", () => {
      const badHandler = vi.fn(() => {
        throw new Error("boom");
      });
      const goodHandler = vi.fn();
      subscribe("test:error", badHandler);
      subscribe("test:error", goodHandler);
      expect(() => emit("test:error", "src")).not.toThrow();
      expect(goodHandler).toHaveBeenCalledOnce();
      unsubscribe("test:error", badHandler);
      unsubscribe("test:error", goodHandler);
    });

    it("unsubscribing non-existent handler is a no-op", () => {
      const handler = vi.fn();
      expect(() => unsubscribe("nonexistent", handler)).not.toThrow();
    });
  });

  describe("getEventStats", () => {
    it("returns stats with expected shape", () => {
      const stats = getEventStats();
      expect(stats).toHaveProperty("totalEmitted");
      expect(stats).toHaveProperty("activeSubscriptions");
      expect(stats).toHaveProperty("eventCounts");
      expect(stats).toHaveProperty("timestamp");
      expect(typeof stats.totalEmitted).toBe("number");
      expect(typeof stats.activeSubscriptions).toBe("number");
    });

    it("tracks active subscriptions", () => {
      const handler = vi.fn();
      const before = getEventStats().activeSubscriptions;
      subscribe("test:active-count", handler);
      const after = getEventStats().activeSubscriptions;
      expect(after).toBe(before + 1);
      unsubscribe("test:active-count", handler);
    });

    it("tracks lastEvent", () => {
      const event = emit("test:last", "src", { marker: true });
      const stats = getEventStats();
      expect(stats.lastEvent).toEqual(event);
    });
  });
});
