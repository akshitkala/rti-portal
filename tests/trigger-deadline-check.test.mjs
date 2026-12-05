import test from "node:test";
import assert from "node:assert/strict";
import { triggerDeadlineCheck } from "../scripts/trigger-deadline-check.mjs";

test("cron trigger requires an app URL and secret without calling a server", async () => {
  let called = false;
  await assert.rejects(
    triggerDeadlineCheck({ env: {}, fetchImpl: async () => { called = true; } }),
    /APP_URL.*required/
  );
  await assert.rejects(
    triggerDeadlineCheck({ env: { APP_URL: "https://portal.example.test" }, fetchImpl: async () => { called = true; } }),
    /CRON_SECRET is required/
  );
  assert.equal(called, false);
});

test("cron trigger posts to the protected endpoint and returns its JSON summary", async () => {
  let request;
  const summary = await triggerDeadlineCheck({
    env: { APP_URL: "https://portal.example.test/", CRON_SECRET: "test-secret" },
    fetchImpl: async (url, init) => {
      request = { url, init };
      return { ok: true, json: async () => ({ checked: 3, emailStatus: "sent" }) };
    },
  });

  assert.equal(request.url, "https://portal.example.test/api/admin/deadlines/check");
  assert.equal(request.init.method, "POST");
  assert.deepEqual(request.init.headers, { "x-cron-secret": "test-secret" });
  assert.deepEqual(summary, { checked: 3, emailStatus: "sent" });
});

test("cron trigger rejects non-success responses so the scheduled process exits nonzero", async () => {
  await assert.rejects(
    triggerDeadlineCheck({
      env: { NEXT_PUBLIC_APP_URL: "https://portal.example.test", CRON_SECRET: "test-secret" },
      fetchImpl: async () => ({ ok: false, status: 503, text: async () => "temporarily unavailable" }),
    }),
    /Deadline check failed \(503\)/
  );
});
