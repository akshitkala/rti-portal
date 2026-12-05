import test from "node:test";
import assert from "node:assert/strict";
import { evaluateAndDispatchDeadlineAlerts } from "../lib/alerts.js";
import { DAY_MS } from "../lib/deadlines.js";
import {
  buildDeadlineEmailPayload,
  createDeadlineEmailSender,
  isEmailConfigured,
  normalizeRecipients,
} from "../lib/email.js";
import { triggerDeadlineCheck } from "../scripts/trigger-deadline-check.mjs";

function makeMarkChannel(appsById) {
  return async (appId, key, stage, channel, now) => {
    const app = appsById.get(appId);
    let entry = app.deadlineAlertsSent.find((e) => e.key === key);
    if (!entry) {
      entry = {
        key,
        stage,
        sentAt: now,
        officerNotified: false,
        citizenNotified: false,
        emailSent: false,
      };
      app.deadlineAlertsSent.push(entry);
    }
    entry[channel] = true;
    entry.sentAt = now;
  };
}

test("deadline alerts are duplicate-safe and skip paused or completed applications", async () => {
  const t0 = new Date("2026-01-01T00:00:00.000Z");
  const nowOverdue = new Date(t0.getTime() + 31 * DAY_MS);

  const app = {
    _id: "app-overdue",
    reference: "RTI-2026-000001",
    createdAt: t0,
    status: "under_review",
    citizen: "cit-1",
    assignedOfficer: "off-1",
    deadlineAlertsSent: [],
  };
  const pausedApp = {
    _id: "app-paused",
    reference: "RTI-2026-000002",
    createdAt: t0,
    status: "additional_information_required",
    citizen: "cit-1",
    assignedOfficer: "off-1",
    feePauses: [{ amount: 20, noticeAt: new Date(t0.getTime() + 5 * DAY_MS) }],
    deadlineAlertsSent: [],
  };

  const notifications = [];
  const deps = {
    now: nowOverdue,
    markAlertChannel: makeMarkChannel(new Map([[app._id, app], [pausedApp._id, pausedApp]])),
    createNotification: async (n) => notifications.push(n),
  };

  const firstRun = await evaluateAndDispatchDeadlineAlerts([app, pausedApp], deps);
  assert.equal(firstRun.checked, 2);
  assert.equal(firstRun.sent, 1);
  assert.equal(firstRun.failed, 0);
  assert.equal(firstRun.overdueCount, 1);
  assert.equal(firstRun.skippedDuplicate, 0);
  assert.equal(firstRun.emailConfigured, false);
  assert.equal(notifications.length, 2);

  const secondRun = await evaluateAndDispatchDeadlineAlerts([app, pausedApp], deps);
  assert.equal(secondRun.sent, 0);
  assert.equal(secondRun.skippedDuplicate, 1);
  assert.equal(notifications.length, 2);
});

test("failed delivery is retryable without duplicating already-sent notifications", async () => {
  const t0 = new Date("2026-01-01T00:00:00.000Z");
  const nowOverdue = new Date(t0.getTime() + 31 * DAY_MS);

  const app = {
    _id: "app-retry",
    reference: "RTI-2026-000003",
    createdAt: t0,
    status: "under_review",
    citizen: "cit-1",
    assignedOfficer: "off-1",
    deadlineAlertsSent: [],
  };

  const notifications = [];
  const emails = [];
  let shouldFailEmail = true;

  const deps = {
    now: nowOverdue,
    markAlertChannel: makeMarkChannel(new Map([[app._id, app]])),
    createNotification: async (n) => notifications.push(n),
    sendEmail: async (payload) => {
      if (shouldFailEmail) throw new Error("SMTP connection refused");
      emails.push(payload);
    },
  };

  // Run 1: notifications succeed, email fails -> failed: 1
  const run1 = await evaluateAndDispatchDeadlineAlerts([app], deps);
  assert.equal(run1.failed, 1);
  assert.equal(app.deadlineAlertsSent[0].emailSent, false);
  assert.equal(notifications.length, 2);
  assert.equal(emails.length, 0);

  // Run 2: email recovers -> retries ONLY email, no duplicate notifications
  shouldFailEmail = false;
  const run2 = await evaluateAndDispatchDeadlineAlerts([app], deps);
  assert.equal(run2.failed, 0);
  assert.equal(run2.sent, 1);
  assert.equal(notifications.length, 2);
  assert.equal(emails.length, 1);

  // Run 3: everything already delivered -> skippedDuplicate: 1
  const run3 = await evaluateAndDispatchDeadlineAlerts([app], deps);
  assert.equal(run3.skippedDuplicate, 1);
  assert.equal(notifications.length, 2);
  assert.equal(emails.length, 1);
});

test("missing email recipients do not mark the email channel delivered", async () => {
  const t0 = new Date("2026-01-01T00:00:00.000Z");
  const app = {
    _id: "app-no-email",
    reference: "RTI-2026-000004",
    createdAt: t0,
    status: "under_review",
    citizen: "cit-1",
    assignedOfficer: null,
    deadlineAlertsSent: [],
  };
  const summary = await evaluateAndDispatchDeadlineAlerts([app], {
    now: new Date(t0.getTime() + 31 * DAY_MS),
    markAlertChannel: makeMarkChannel(new Map([[app._id, app]])),
    createNotification: async () => {},
    sendEmail: async () => ({ sent: false, skipped: true }),
  });

  assert.equal(summary.emailConfigured, true);
  assert.equal(summary.emailSkipped, 1);
  assert.equal(summary.emailFailed, 0);
  assert.equal(app.deadlineAlertsSent[0].emailSent, false);
});

test("email sender returns null when Resend config is missing and preserves in-app notifications", async () => {
  assert.equal(isEmailConfigured({}), false);
  assert.equal(isEmailConfigured({ RESEND_API_KEY: "test-key" }), false);
  assert.equal(isEmailConfigured({ EMAIL_FROM: "alerts@example.com" }), false);
  assert.equal(createDeadlineEmailSender({ env: {} }), null);

  const t0 = new Date("2026-01-01T00:00:00.000Z");
  const nowOverdue = new Date(t0.getTime() + 31 * DAY_MS);
  const app = {
    _id: "app-unconfigured",
    reference: "RTI-2026-000010",
    createdAt: t0,
    status: "under_review",
    citizen: "cit-1",
    assignedOfficer: "off-1",
    deadlineAlertsSent: [],
  };
  const notifications = [];
  const res = await evaluateAndDispatchDeadlineAlerts([app], {
    now: nowOverdue,
    markAlertChannel: makeMarkChannel(new Map([[app._id, app]])),
    createNotification: async (n) => notifications.push(n),
    sendEmail: createDeadlineEmailSender({ env: {} }),
  });

  assert.equal(res.emailConfigured, false);
  assert.equal(res.sent, 1);
  assert.equal(notifications.length, 2);
  assert.equal(app.deadlineAlertsSent[0].emailSent, false);
});

test("buildDeadlineEmailPayload includes minimal metadata only and deduplicates recipients", () => {
  const payload = buildDeadlineEmailPayload({
    app: {
      reference: "RTI-2026-000011",
      subject: "SENSITIVE_SUBJECT_SHOULD_NOT_LEAK",
      body: "SENSITIVE_BODY_SHOULD_NOT_LEAK",
    },
    state: {
      alertStage: "due_3d",
      slaLabel: "30 days",
      dueAt: new Date("2026-01-31T00:00:00.000Z"),
      deemedRefusal: false,
    },
    title: "RTI deadline approaching (3 days remaining)",
    recipients: ["Officer@Example.com", "officer@example.com", "", "citizen@example.com"],
    from: "RTI Portal <alerts@example.com>",
    appUrl: "https://portal.example.com/",
  });

  assert.deepEqual(payload.to, ["officer@example.com", "citizen@example.com"]);
  assert.equal(payload.from, "RTI Portal <alerts@example.com>");
  assert.match(payload.subject, /RTI-2026-000011/);
  assert.match(payload.text, /RTI-2026-000011/);
  assert.match(payload.text, /due_3d/);
  assert.match(payload.text, /https:\/\/portal\.example\.com\/login/);
  assert.doesNotMatch(payload.subject + payload.text, /SENSITIVE_SUBJECT_SHOULD_NOT_LEAK/);
  assert.doesNotMatch(payload.subject + payload.text, /SENSITIVE_BODY_SHOULD_NOT_LEAK/);
  assert.deepEqual(normalizeRecipients(["invalid", " A@B.COM ", "a@b.com"]), ["a@b.com"]);
});

test("Resend sender dispatches via mocked fetch, skips empty recipients, and does not mark emailSent on failure", async () => {
  const t0 = new Date("2026-01-01T00:00:00.000Z");
  const nowOverdue = new Date(t0.getTime() + 31 * DAY_MS);
  const env = {
    RESEND_API_KEY: "re_test_placeholder",
    EMAIL_FROM: "RTI Alerts <noreply@example.com>",
    NEXT_PUBLIC_APP_URL: "https://portal.example.com",
  };

  // 1. Provider failure -> emailSent stays false
  const appFail = {
    _id: "app-fail",
    reference: "RTI-2026-000012",
    createdAt: t0,
    status: "under_review",
    citizen: "cit-1",
    assignedOfficer: "off-1",
    deadlineAlertsSent: [],
  };
  const failCalls = [];
  const senderFail = createDeadlineEmailSender({
    env,
    fetchImpl: async (url, init) => {
      failCalls.push({ url, init });
      return new Response("upstream error", { status: 502 });
    },
    resolveRecipients: async () => ["officer@example.com", "citizen@example.com"],
  });
  const failRun = await evaluateAndDispatchDeadlineAlerts([appFail], {
    now: nowOverdue,
    markAlertChannel: makeMarkChannel(new Map([[appFail._id, appFail]])),
    createNotification: async () => {},
    sendEmail: senderFail,
  });
  assert.equal(failRun.failed, 1);
  assert.equal(failCalls.length, 1);
  assert.equal(appFail.deadlineAlertsSent[0].emailSent, false);

  // 2. Missing account emails -> fetch is not called
  let emptyFetchCalled = false;
  const senderEmpty = createDeadlineEmailSender({
    env,
    fetchImpl: async () => {
      emptyFetchCalled = true;
      return new Response("{}", { status: 200 });
    },
    resolveRecipients: async () => [],
  });
  const emptyResult = await senderEmpty({
    app: { reference: "RTI-2026-000013" },
    state: { alertStage: "due_7d", dueAt: nowOverdue },
    title: "Reminder",
  });
  assert.equal(emptyFetchCalled, false);
  assert.deepEqual(emptyResult, { sent: false, skipped: true, reason: "no_recipients" });

  // 3. Provider success -> marks emailSent true
  const appOk = {
    _id: "app-ok",
    reference: "RTI-2026-000014",
    createdAt: t0,
    status: "under_review",
    citizen: "cit-1",
    assignedOfficer: "off-1",
    deadlineAlertsSent: [],
  };
  const okCalls = [];
  const senderOk = createDeadlineEmailSender({
    env,
    fetchImpl: async (url, init) => {
      okCalls.push({ url, init });
      return new Response(JSON.stringify({ id: "email_123" }), { status: 200 });
    },
    resolveRecipients: async () => ["officer@example.com"],
  });
  const okRun = await evaluateAndDispatchDeadlineAlerts([appOk], {
    now: nowOverdue,
    markAlertChannel: makeMarkChannel(new Map([[appOk._id, appOk]])),
    createNotification: async () => {},
    sendEmail: senderOk,
  });
  assert.equal(okRun.failed, 0);
  assert.equal(okRun.sent, 1);
  assert.equal(okCalls.length, 1);
  assert.equal(okCalls[0].url, "https://api.resend.com/emails");
  assert.equal(okCalls[0].init.headers.Authorization, "Bearer re_test_placeholder");
  assert.equal(appOk.deadlineAlertsSent[0].emailSent, true);
});

test("triggerDeadlineCheck validates env, sends x-cron-secret, and throws on HTTP error", async () => {
  await assert.rejects(
    () => triggerDeadlineCheck({ env: {}, fetchImpl: async () => new Response() }),
    /APP_URL/
  );
  await assert.rejects(
    () => triggerDeadlineCheck({ env: { APP_URL: "https://portal.example.com" }, fetchImpl: async () => new Response() }),
    /CRON_SECRET/
  );

  const calls = [];
  const ok = await triggerDeadlineCheck({
    env: { APP_URL: "https://portal.example.com/", CRON_SECRET: "cron-secret-test" },
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return new Response(JSON.stringify({ checked: 3, sent: 1, emailStatus: "enabled" }), { status: 200 });
    },
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://portal.example.com/api/admin/deadlines/check");
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.headers["x-cron-secret"], "cron-secret-test");
  assert.equal(ok.checked, 3);

  await assert.rejects(
    () =>
      triggerDeadlineCheck({
        env: { APP_URL: "https://portal.example.com", CRON_SECRET: "cron-secret-test" },
        fetchImpl: async () => new Response("Unauthorized", { status: 401 }),
      }),
    /Deadline check failed \(401\)/
  );
});
