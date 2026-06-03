import { describe, it, expect } from "vitest";
import { Readable } from "node:stream";
import { readJsonBody, MAX_BODY_BYTES } from "./body";
import type { IncomingMessage } from "node:http";

function fakeRequest(chunks: (string | Buffer)[]): IncomingMessage {
  const readable = new Readable({
    read() {
      for (const chunk of chunks) {
        this.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
      }
      this.push(null);
    },
  });
  return readable as unknown as IncomingMessage;
}

function fakeErrorRequest(error: Error): IncomingMessage {
  const readable = new Readable({
    read() {
      process.nextTick(() => this.destroy(error));
    },
  });
  return readable as unknown as IncomingMessage;
}

describe("readJsonBody", () => {
  it("parses valid JSON body", async () => {
    const req = fakeRequest(['{"key":"value"}']);
    const result = await readJsonBody(req);
    expect(result).toEqual({ key: "value" });
  });

  it("returns empty object for empty body", async () => {
    const req = fakeRequest([""]);
    const result = await readJsonBody(req);
    expect(result).toEqual({});
  });

  it("returns empty object for whitespace-only body", async () => {
    const req = fakeRequest(["   "]);
    const result = await readJsonBody(req);
    expect(result).toEqual({});
  });

  it("handles multiple chunks", async () => {
    const req = fakeRequest(['{"a":', '"b"}']);
    const result = await readJsonBody(req);
    expect(result).toEqual({ a: "b" });
  });

  it("rejects body exceeding max bytes", async () => {
    const largeBody = Buffer.alloc(MAX_BODY_BYTES + 1, "a");
    const req = fakeRequest([largeBody]);
    await expect(readJsonBody(req)).rejects.toThrow("Request body too large");
  });

  it("rejects body exceeding custom max bytes", async () => {
    const req = fakeRequest([Buffer.alloc(100, "a")]);
    await expect(readJsonBody(req, 50)).rejects.toThrow(
      "Request body too large",
    );
  });

  it("rejects invalid JSON", async () => {
    const req = fakeRequest(["not-json"]);
    await expect(readJsonBody(req)).rejects.toThrow("Invalid JSON body");
  });

  it("rejects on stream error", async () => {
    const req = fakeErrorRequest(new Error("connection reset"));
    await expect(readJsonBody(req)).rejects.toThrow("connection reset");
  });

  it("parses arrays", async () => {
    const req = fakeRequest(["[1,2,3]"]);
    const result = await readJsonBody(req);
    expect(result).toEqual([1, 2, 3]);
  });

  it("parses nested objects", async () => {
    const req = fakeRequest(['{"nested":{"deep":true}}']);
    const result = await readJsonBody(req);
    expect(result).toEqual({ nested: { deep: true } });
  });

  it("trims whitespace before parsing", async () => {
    const req = fakeRequest(['  {"trimmed":true}  ']);
    const result = await readJsonBody(req);
    expect(result).toEqual({ trimmed: true });
  });
});
