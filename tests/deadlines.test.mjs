import test from "node:test";
import assert from "node:assert/strict";
import { computeDeadlineState, DAY_MS, HOUR_MS } from "../lib/deadlines.js";

const t0 = new Date("2026-01-01T00:00:00.000Z");

test("normal request: exact 30-day boundary", () => {
  const app = { createdAt: t0, status: "under_review" };
  const exactDue = new Date(t0.getTime() + 30 * DAY_MS);
  const oneMsPast = new Date(exactDue.getTime() + 1);

  const atBoundary = computeDeadlineState(app, exactDue);
  assert.equal(atBoundary.dueAt.getTime(), exactDue.getTime());
  assert.equal(atBoundary.isOverdue, false);
  assert.equal(atBoundary.deemedRefusal, false);
  assert.equal(atBoundary.alertStage, "due_24h");

  const pastBoundary = computeDeadlineState(app, oneMsPast);
  assert.equal(pastBoundary.isOverdue, true);
  assert.equal(pastBoundary.deemedRefusal, true);
  assert.equal(pastBoundary.alertStage, "overdue");
});

test("life-or-liberty request: 48-hour boundary only when PIO approved", () => {
  const pendingApp = {
    createdAt: t0,
    status: "under_review",
    lifeOrLiberty: { requested: true, decision: "pending" },
  };
  const at49h = new Date(t0.getTime() + 49 * HOUR_MS);
  assert.equal(computeDeadlineState(pendingApp, at49h).isOverdue, false);
  assert.equal(computeDeadlineState(pendingApp, at49h).lifeOrLibertyApproved, false);

  const approvedApp = {
    createdAt: t0,
    status: "under_review",
    lifeOrLiberty: { requested: true, decision: "approved" },
  };
  const exact48h = new Date(t0.getTime() + 48 * HOUR_MS);
  const past48h = new Date(exact48h.getTime() + 1);

  assert.equal(computeDeadlineState(approvedApp, exact48h).isOverdue, false);
  assert.equal(computeDeadlineState(approvedApp, past48h).isOverdue, true);
  assert.equal(computeDeadlineState(approvedApp, past48h).deemedRefusal, true);
});

test("APIO receipt adds 5 days (35-day boundary)", () => {
  const app = { createdAt: t0, status: "under_review", apioReceived: true };
  const day35 = new Date(t0.getTime() + 35 * DAY_MS);
  const day35Plus1 = new Date(day35.getTime() + 1);

  assert.equal(computeDeadlineState(app, day35).dueAt.getTime(), day35.getTime());
  assert.equal(computeDeadlineState(app, day35).isOverdue, false);
  assert.equal(computeDeadlineState(app, day35Plus1).isOverdue, true);
});

test("APIO receipt plus approved life-or-liberty adds 5 days to 48 hours (168-hour boundary)", () => {
  const app = {
    createdAt: t0,
    status: "under_review",
    apioReceived: true,
    lifeOrLiberty: { requested: true, decision: "approved" },
  };
  const exactDue = new Date(t0.getTime() + 48 * HOUR_MS + 5 * DAY_MS);
  const oneMsPast = new Date(exactDue.getTime() + 1);

  const atBoundary = computeDeadlineState(app, exactDue);
  assert.equal(atBoundary.lifeOrLibertyApproved, true);
  assert.equal(atBoundary.apioApplied, true);
  assert.equal(atBoundary.slaLabel, "48 hours + 5 days APIO");
  assert.equal(atBoundary.dueAt.getTime(), exactDue.getTime());
  assert.equal(atBoundary.isOverdue, false);

  assert.equal(computeDeadlineState(app, oneMsPast).isOverdue, true);
});

test("transfers: 5-day transfer limit and recipient clock starts at recipientReceivedAt", () => {
  const transferredAt = new Date(t0.getTime() + 4 * DAY_MS);
  const recipientReceivedAt = new Date(t0.getTime() + 6 * DAY_MS);
  const app = {
    createdAt: t0,
    status: "assigned",
    transfer: {
      toAuthority: "auth-2",
      transferredAt,
      recipientReceivedAt,
    },
  };

  const expectedDue = new Date(recipientReceivedAt.getTime() + 30 * DAY_MS);
  const state = computeDeadlineState(app, expectedDue);
  assert.equal(state.transferOverdue, false);
  assert.equal(state.startAt.getTime(), recipientReceivedAt.getTime());
  assert.equal(state.dueAt.getTime(), expectedDue.getTime());
  assert.equal(state.isOverdue, false);

  // Late transfer (> 5 days from initial receipt) flags transferOverdue
  const lateTransferApp = {
    createdAt: t0,
    status: "assigned",
    transfer: {
      toAuthority: "auth-2",
      transferredAt: new Date(t0.getTime() + 5 * DAY_MS + 1),
    },
  };
  assert.equal(computeDeadlineState(lateTransferApp, t0).transferOverdue, true);
});

test("additional-fee pauses: active pause prevents deemed refusal; paid pause extends dueAt", () => {
  const noticeAt = new Date(t0.getTime() + 10 * DAY_MS);
  const activePauseApp = {
    createdAt: t0,
    status: "additional_information_required",
    feePauses: [{ amount: 50, noticeAt }],
  };

  const day60 = new Date(t0.getTime() + 60 * DAY_MS);
  const pausedState = computeDeadlineState(activePauseApp, day60);
  assert.equal(pausedState.isPaused, true);
  assert.equal(pausedState.isOverdue, false);
  assert.equal(pausedState.deemedRefusal, false);
  assert.equal(pausedState.alertStage, null);

  // Paid after 10 days -> dueAt becomes t0 + 30d + 10d = t0 + 40d
  const paidAt = new Date(noticeAt.getTime() + 10 * DAY_MS);
  const resumedApp = {
    createdAt: t0,
    status: "under_review",
    feePauses: [{ amount: 50, noticeAt, paidAt }],
  };
  const day40 = new Date(t0.getTime() + 40 * DAY_MS);
  const day40Plus1 = new Date(day40.getTime() + 1);

  assert.equal(computeDeadlineState(resumedApp, day40).isPaused, false);
  assert.equal(computeDeadlineState(resumedApp, day40).dueAt.getTime(), day40.getTime());
  assert.equal(computeDeadlineState(resumedApp, day40).isOverdue, false);
  assert.equal(computeDeadlineState(resumedApp, day40Plus1).isOverdue, true);
});

test("issued or closed applications are never overdue", () => {
  const issuedApp = {
    createdAt: t0,
    status: "response_published",
    officialResponse: { body: "Official response body" },
  };
  const day90 = new Date(t0.getTime() + 90 * DAY_MS);
  const state = computeDeadlineState(issuedApp, day90);
  assert.equal(state.completed, true);
  assert.equal(state.isOverdue, false);
  assert.equal(state.deemedRefusal, false);
});

test("Section 11 third-party consultation: 5-day notice limit, 10-day response window, and 40-day decision boundary", () => {
  const notifiedAt = new Date(t0.getTime() + 4 * DAY_MS);
  const app = {
    createdAt: t0,
    status: "under_review",
    thirdParty: {
      partyName: "Acme Infra Ltd.",
      notifiedAt,
    },
  };

  // Day 10: still within 10-day third-party response window (notifiedAt + 10d = day 14)
  const day10 = new Date(t0.getTime() + 10 * DAY_MS);
  const s10 = computeDeadlineState(app, day10);
  assert.equal(s10.hasThirdParty, true);
  assert.equal(s10.thirdPartyNoticeOverdue, false);
  assert.equal(s10.thirdPartyAwaitingResponse, true);
  assert.equal(s10.slaLabel, "40 days (Section 11 Third-Party)");

  // Day 40 exact boundary: not overdue; Day 40 + 1ms: overdue
  const day40 = new Date(t0.getTime() + 40 * DAY_MS);
  const day40Plus1 = new Date(day40.getTime() + 1);
  assert.equal(computeDeadlineState(app, day40).thirdPartyAwaitingResponse, false);
  assert.equal(computeDeadlineState(app, day40).isOverdue, false);
  assert.equal(computeDeadlineState(app, day40Plus1).isOverdue, true);

  // Recording actual third-party notice-receipt date shifts the 10-day response window
  const receivedAt = new Date(t0.getTime() + 7 * DAY_MS);
  const appWithReceipt = {
    ...app,
    thirdParty: {
      ...app.thirdParty,
      receivedByThirdPartyAt: receivedAt,
    },
  };
  const day16 = new Date(t0.getTime() + 16 * DAY_MS);
  const s16 = computeDeadlineState(appWithReceipt, day16);
  assert.equal(s16.thirdPartyResponseDueAt.getTime(), receivedAt.getTime() + 10 * DAY_MS);
  assert.equal(s16.thirdPartyAwaitingResponse, true);
});
