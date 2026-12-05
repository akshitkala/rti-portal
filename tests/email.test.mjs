import test from "node:test";
import assert from "node:assert/strict";
import {
  buildDeadlineEmailPayload,
  createDeadlineEmailSender,
  getEmailConfig,
  normalizeRecipients,
} from "../lib/email.js";

const env = {
  RESEND_API_KEY: "re_test_key",
  EMAIL_FROM: "RTI Portal <alerts@example.test>",
  NEXT_PUBLIC_APP_URL: "https://portal.example.test/",
};
const app = { _id: "app-123", reference: "RTI-2026-000001" };
const state = {
  alertStage: "due_3d",
  dueAt: new Date("2026-03-04T12:00:00.000Z"),
  slaLabel: "30 days",
};

test("email config skips missing values and validates the sign-in URL origin", () => {
  assert.equal(getEmailConfig({ RESEND_API_KEY: "key", EMAIL_FROM: "a@example.test" }), null);
  assert.equal(createDeadlineEmailSender({ env: { EMAIL_FROM: env.EMAIL_FROM } }), null);
  assert.throws(() => getEmailConfig({ ...env, NEXT_PUBLIC_APP_URL: "javascript:alert(1)" }), /http or https/);
});

test("recipient normalization removes missing, invalid, and duplicate addresses", () => {
  assert.deepEqual(
    normalizeRecipients([
      { email: " User@example.test ", id: "citizen-1" },
      { email: "user@example.test", id: "officer-1" },
      { email: "not-an-email", id: "x" },
      null,
    ]),
    ["user@example.test"]
  );
});

test("deadline email payload contains only reference, stage/date, and sign-in link", () => {
  const payload = buildDeadlineEmailPayload({
    app: { ...app, body: "private application text", subject: "private subject" },
    state,
    title: "RTI deadline approaching",
    recipients: [{ email: "user@example.test", id: "citizen-1" }],
    from: env.EMAIL_FROM,
    appUrl: env.NEXT_PUBLIC_APP_URL,
  });
  assert.equal(payload.from, env.EMAIL_FROM);
  assert.deepEqual(payload.to, ["user@example.test"]);
  assert.match(payload.text, /RTI-2026-000001/);
  assert.match(payload.text, /due_3d/);
  assert.match(payload.text, /2026-03-04T12:00:00\.000Z/);
  assert.match(payload.text, /https:\/\/portal\.example\.test\/login/);
  assert.doesNotMatch(payload.text, /private application text|private subject|30 days/);
});

test("sender sends unique recipients separately with stable Resend idempotency keys", async () => {
  const calls = [];
  const sender = createDeadlineEmailSender({
    env,
    resolveRecipients: () => [
      { email: "citizen@example.test", id: "citizen-1" },
      { email: "OFFICER@example.test", id: "officer-1" },
      { email: "citizen@example.test", id: "duplicate-id" },
    ],
    fetchImpl: async (url, init) => {
      calls.push({ url, init, payload: JSON.parse(init.body) });
      return { ok: true, json: async () => ({ id: `email-${calls.length}` }) };
    },
  });

  const result = await sender({ app, state, title: "Reminder" });
  assert.deepEqual(result, { sent: 2 });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, "https://api.resend.com/emails");
  assert.deepEqual(calls.map((call) => call.payload.to), [["citizen@example.test"], ["officer@example.test"]]);
  assert.notEqual(calls[0].init.headers["Idempotency-Key"], calls[1].init.headers["Idempotency-Key"]);
  assert.equal(calls[0].init.headers.Authorization, "Bearer re_test_key");
  const firstRunKeys = calls.map((call) => call.init.headers["Idempotency-Key"]);
  await sender({ app, state, title: "Reminder" });
  assert.deepEqual(calls.slice(2).map((call) => call.init.headers["Idempotency-Key"]), firstRunKeys);
});

test("sender skips missing recipient email without calling the provider", async () => {
  let called = false;
  const sender = createDeadlineEmailSender({
    env,
    resolveRecipients: () => ["", null, "invalid"],
    fetchImpl: async () => { called = true; return { ok: true }; },
  });
  assert.deepEqual(await sender({ app, state, title: "Reminder" }), {
    sent: false,
    skipped: true,
    reason: "no_recipients",
  });
  assert.equal(called, false);
});

test("sender rejects non-success provider responses", async () => {
  const sender = createDeadlineEmailSender({
    env,
    resolveRecipients: () => [{ email: "citizen@example.test", id: "citizen-1" }],
    fetchImpl: async () => ({ ok: false, status: 503, text: async () => "private provider detail" }),
  });
  await assert.rejects(sender({ app, state, title: "Reminder" }), /Resend API error \(503\)/);
});
