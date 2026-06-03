import { describe, it, expect } from "vitest";
import { attachRequestId } from "./requestContext";
import type { IncomingMessage } from "node:http";

describe("attachRequestId", () => {
  it("attaches a requestId to the request object", () => {
    const req = {} as IncomingMessage;
    const id = attachRequestId(req);
    expect(req.requestId).toBe(id);
  });

  it("returns a 16-character hex string", () => {
    const req = {} as IncomingMessage;
    const id = attachRequestId(req);
    expect(id).toMatch(/^[0-9a-f]{16}$/);
  });

  it("generates unique IDs for different requests", () => {
    const req1 = {} as IncomingMessage;
    const req2 = {} as IncomingMessage;
    const id1 = attachRequestId(req1);
    const id2 = attachRequestId(req2);
    expect(id1).not.toBe(id2);
  });
});
