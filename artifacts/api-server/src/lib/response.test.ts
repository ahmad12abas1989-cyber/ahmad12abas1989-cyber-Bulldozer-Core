import { describe, it, expect, vi } from "vitest";
import { sendJson, sendError } from "./response";
import type { ServerResponse } from "node:http";

function mockResponse(): ServerResponse & {
  _status: number;
  _headers: Record<string, string>;
  _body: string;
} {
  const res = {
    headersSent: false,
    _status: 0,
    _headers: {} as Record<string, string>,
    _body: "",
    writeHead(status: number, headers: Record<string, string>) {
      res._status = status;
      res._headers = headers;
    },
    end(payload: string) {
      res._body = payload;
    },
  };
  return res as unknown as ServerResponse & {
    _status: number;
    _headers: Record<string, string>;
    _body: string;
  };
}

describe("sendJson", () => {
  it("writes JSON response with correct headers", () => {
    const res = mockResponse();
    sendJson(res, 200, { hello: "world" });

    expect(res._status).toBe(200);
    expect(res._headers["Content-Type"]).toBe("application/json");
    expect(JSON.parse(res._body)).toEqual({ hello: "world" });
  });

  it("sets Content-Length based on byte length", () => {
    const res = mockResponse();
    const body = { emoji: "🎉" };
    sendJson(res, 200, body);

    const payload = JSON.stringify(body);
    expect(res._headers["Content-Length"]).toBe(
      Buffer.byteLength(payload).toString(),
    );
  });

  it("handles various status codes", () => {
    const res = mockResponse();
    sendJson(res, 404, { error: "not found" });
    expect(res._status).toBe(404);
  });

  it("does nothing when headers already sent", () => {
    const res = mockResponse();
    (res as unknown as { headersSent: boolean }).headersSent = true;
    sendJson(res, 200, { data: "test" });
    expect(res._status).toBe(0);
    expect(res._body).toBe("");
  });

  it("serializes null, arrays, and nested objects", () => {
    const res = mockResponse();
    sendJson(res, 200, [1, null, { nested: true }]);
    expect(JSON.parse(res._body)).toEqual([1, null, { nested: true }]);
  });
});

describe("sendError", () => {
  it("sends error object with given status and message", () => {
    const res = mockResponse();
    sendError(res, 500, "Internal Server Error");

    expect(res._status).toBe(500);
    expect(JSON.parse(res._body)).toEqual({ error: "Internal Server Error" });
  });

  it("sends 400 with custom message", () => {
    const res = mockResponse();
    sendError(res, 400, "Bad Request");
    expect(JSON.parse(res._body)).toEqual({ error: "Bad Request" });
  });
});
