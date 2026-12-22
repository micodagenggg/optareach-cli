import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadConfig } from "../src/config";

test("missing config is a usable empty configuration", async () => {
  assert.deepEqual(await loadConfig(join(tmpdir(), "optareach-config-not-created.json")), {});
});

test("loads supported non-secret defaults", async () => {
  const dir = await mkdtemp(join(tmpdir(), "optareach-test-"));
  try {
    const path = join(dir, "config.json");
    await writeFile(path, JSON.stringify({ platform: "linkedin", output: "json" }));
    assert.deepEqual(await loadConfig(path), { platform: "linkedin", output: "json" });
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("rejects malformed config values clearly", async () => {
  const dir = await mkdtemp(join(tmpdir(), "optareach-test-"));
  try {
    const path = join(dir, "config.json");
    await writeFile(path, "{broken");
    await assert.rejects(loadConfig(path), /Invalid JSON/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
