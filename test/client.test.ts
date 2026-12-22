import test from "node:test";
import assert from "node:assert/strict";
import { ApiError, OptaReachClient } from "../src/client";

function response(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

test("GET sends documented API key header and returns the API payload", async () => {
  let requested = "";
  let headers: HeadersInit | undefined;
  const client = new OptaReachClient("test-key", async (url, init) => {
    requested = String(url); headers = init?.headers; return response(200, { data: [] });
  });
  const result = await client.get("/platforms");
  assert.equal(requested, "https://optareach.com/api/v1/platforms");
  assert.equal(new Headers(headers).get("x-api-key"), "test-key");
  assert.deepEqual(result, { data: [] });
});

test("API failures preserve status and extract documented error envelope", async () => {
  const client = new OptaReachClient("key", async () => response(422, { error: { code: "INVALID", message: "Invalid request", details: { field: "x" } } }));
  await assert.rejects(client.get("/platforms/example"), (error: unknown) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 422);
    assert.equal(error.code, "INVALID");
    assert.deepEqual(error.details, { field: "x" });
    assert.equal(error.message, "Invalid request");
    return true;
  });
});

test("non-JSON upstream error is reported as an API error", async () => {
  const client = new OptaReachClient("key", async () => new Response("not json", { status: 503 }));
  await assert.rejects(client.get("/analytics/overview"), /invalid JSON \(HTTP 503\)/);
});
