import test from "node:test";
import assert from "node:assert/strict";
import { repository } from "../src/data/remote.ts";
import { ApiError } from "../src/data/client.ts";

test("settings load propagates missing routes and server errors", async () => {
  for (const status of [404, 500]) {
    const store = repository({ async api(path) {
      if (path === "v1/settings") throw new ApiError(status);
      return [];
    } });
    await assert.rejects(store.load(), { status });
  }
});

test("a legacy settings collection is not silently replaced with defaults", async () => {
  const store = repository({ async api() { return []; } });
  await assert.rejects(store.load(), /Invalid settings response/);
});

test("network errors never initialize an empty workspace", async () => {
  const store = repository({async api(){throw new TypeError("offline");}});
  await assert.rejects(store.load(), /offline/);
});
