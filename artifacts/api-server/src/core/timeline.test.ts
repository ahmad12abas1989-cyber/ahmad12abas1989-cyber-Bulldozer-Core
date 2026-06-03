import { describe, it, expect, beforeEach } from "vitest";
import {
  addTimelineEvent,
  getTimeline,
  getTimelineSize,
  clearTimeline,
} from "./timeline";

describe("timeline", () => {
  beforeEach(() => {
    clearTimeline();
  });

  describe("addTimelineEvent", () => {
    it("adds an event with correct fields", () => {
      addTimelineEvent({ level: "info", source: "test", message: "hello" });
      const events = getTimeline();
      expect(events).toHaveLength(1);
      expect(events[0].level).toBe("info");
      expect(events[0].source).toBe("test");
      expect(events[0].message).toBe("hello");
      expect(new Date(events[0].timestamp).getTime()).not.toBeNaN();
    });

    it("includes optional requestId", () => {
      addTimelineEvent({
        level: "warn",
        source: "s",
        message: "m",
        requestId: "req-1",
      });
      const events = getTimeline();
      expect(events[0].requestId).toBe("req-1");
    });

    it("includes optional metadata", () => {
      addTimelineEvent({
        level: "error",
        source: "s",
        message: "m",
        metadata: { key: "val" },
      });
      const events = getTimeline();
      expect(events[0].metadata).toEqual({ key: "val" });
    });

    it("omits requestId when not provided", () => {
      addTimelineEvent({ level: "info", source: "s", message: "m" });
      const events = getTimeline();
      expect(events[0].requestId).toBeUndefined();
    });

    it("respects MAX_EVENTS capacity (200)", () => {
      for (let i = 0; i < 250; i++) {
        addTimelineEvent({
          level: "info",
          source: "bulk",
          message: `event-${i}`,
        });
      }
      expect(getTimelineSize()).toBe(200);
    });

    it("evicts oldest events when at capacity", () => {
      for (let i = 0; i < 210; i++) {
        addTimelineEvent({ level: "info", source: "s", message: `msg-${i}` });
      }
      const events = getTimeline();
      // Most recent event is first (reversed)
      expect(events[0].message).toBe("msg-209");
      // Oldest surviving event
      expect(events[events.length - 1].message).toBe("msg-10");
    });
  });

  describe("getTimeline", () => {
    it("returns events in reverse chronological order", () => {
      addTimelineEvent({ level: "info", source: "s", message: "first" });
      addTimelineEvent({ level: "info", source: "s", message: "second" });
      addTimelineEvent({ level: "info", source: "s", message: "third" });
      const events = getTimeline();
      expect(events[0].message).toBe("third");
      expect(events[2].message).toBe("first");
    });

    it("limits results when limit is specified", () => {
      for (let i = 0; i < 10; i++) {
        addTimelineEvent({ level: "info", source: "s", message: `e-${i}` });
      }
      const events = getTimeline(3);
      expect(events).toHaveLength(3);
      expect(events[0].message).toBe("e-9");
    });

    it("returns all events when limit is larger than size", () => {
      addTimelineEvent({ level: "info", source: "s", message: "only" });
      const events = getTimeline(100);
      expect(events).toHaveLength(1);
    });

    it("returns all events when limit is undefined", () => {
      addTimelineEvent({ level: "info", source: "s", message: "a" });
      addTimelineEvent({ level: "info", source: "s", message: "b" });
      expect(getTimeline()).toHaveLength(2);
    });
  });

  describe("getTimelineSize", () => {
    it("returns 0 for empty timeline", () => {
      expect(getTimelineSize()).toBe(0);
    });

    it("returns correct count after adding events", () => {
      addTimelineEvent({ level: "info", source: "s", message: "a" });
      addTimelineEvent({ level: "info", source: "s", message: "b" });
      expect(getTimelineSize()).toBe(2);
    });
  });

  describe("clearTimeline", () => {
    it("removes all events", () => {
      addTimelineEvent({ level: "info", source: "s", message: "a" });
      clearTimeline();
      expect(getTimelineSize()).toBe(0);
      expect(getTimeline()).toEqual([]);
    });
  });
});
