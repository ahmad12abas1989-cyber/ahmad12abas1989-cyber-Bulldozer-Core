import { describe, it, expect } from "vitest";
import { validateRequest } from "./validate";
import type { IncomingMessage } from "node:http";

function fakeReq(method?: string, url?: string): IncomingMessage {
  return { method, url } as unknown as IncomingMessage;
}

describe("validateRequest", () => {
  it("returns ok for valid GET /path", () => {
    const result = validateRequest(fakeReq("GET", "/health"));
    expect(result).toEqual({ ok: true, method: "GET", path: "/health" });
  });

  it("normalizes method to uppercase", () => {
    const result = validateRequest(fakeReq("post", "/tasks"));
    expect(result).toEqual({ ok: true, method: "POST", path: "/tasks" });
  });

  it("accepts all standard HTTP methods", () => {
    const methods = [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "HEAD",
      "OPTIONS",
    ];
    for (const method of methods) {
      const result = validateRequest(fakeReq(method, "/ok"));
      expect(result.ok).toBe(true);
    }
  });

  it("rejects unknown methods with 405", () => {
    const result = validateRequest(fakeReq("TRACE", "/foo"));
    expect(result).toEqual({
      ok: false,
      status: 405,
      message: "Method Not Allowed",
    });
  });

  it("rejects empty method with 405", () => {
    const result = validateRequest(fakeReq("", "/foo"));
    expect(result).toEqual({
      ok: false,
      status: 405,
      message: "Method Not Allowed",
    });
  });

  it("rejects undefined method with 405", () => {
    const result = validateRequest(fakeReq(undefined, "/foo"));
    expect(result).toEqual({
      ok: false,
      status: 405,
      message: "Method Not Allowed",
    });
  });

  it("rejects URL not starting with /", () => {
    const result = validateRequest(fakeReq("GET", "relative-path"));
    expect(result).toEqual({ ok: false, status: 400, message: "Bad Request" });
  });

  it("rejects URL containing null byte", () => {
    const result = validateRequest(fakeReq("GET", "/bad\0path"));
    expect(result).toEqual({ ok: false, status: 400, message: "Bad Request" });
  });

  it("rejects empty URL", () => {
    const result = validateRequest(fakeReq("GET", ""));
    expect(result).toEqual({ ok: false, status: 400, message: "Bad Request" });
  });

  it("rejects undefined URL", () => {
    const result = validateRequest(fakeReq("GET", undefined));
    expect(result).toEqual({ ok: false, status: 400, message: "Bad Request" });
  });

  it("strips query string from path", () => {
    const result = validateRequest(fakeReq("GET", "/api?foo=bar"));
    expect(result).toEqual({ ok: true, method: "GET", path: "/api" });
  });

  it("handles paths with encoded characters", () => {
    const result = validateRequest(fakeReq("GET", "/api/hello%20world"));
    expect(result).toEqual({
      ok: true,
      method: "GET",
      path: "/api/hello%20world",
    });
  });
});
