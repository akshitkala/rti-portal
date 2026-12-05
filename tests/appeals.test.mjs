import test from "node:test";
import assert from "node:assert/strict";
import {
  canDecideAppeal,
  canViewAppeal,
  computeAppealDeadlineState,
  evaluateAppealEligibility,
} from "../lib/appeals.js";
import { DAY_MS } from "../lib/deadlines.js";

const t0 = new Date("2026-01-01T00:00:00.000Z");

test("appeal filing eligibility: blocked before decision/deadline, allowed after decision or deemed refusal", () => {
  const activeApp = {
    createdAt: t0,
    status: "under_review",
  };
  assert.equal(evaluateAppealEligibility(activeApp, new Date(t0.getTime() + 10 * DAY_MS)).eligible, false);

  // Allowed after deemed refusal (day 31)
  const afterDeadline = evaluateAppealEligibility(activeApp, new Date(t0.getTime() + 31 * DAY_MS));
  assert.equal(afterDeadline.eligible, true);
  assert.equal(afterDeadline.deemedRefusal, true);
  assert.equal(afterDeadline.isLate, false);

  // Allowed after decision
  const decidedApp = {
    createdAt: t0,
    status: "response_published",
    officialResponse: {
      body: "Official response",
      approvedAt: new Date(t0.getTime() + 5 * DAY_MS),
    },
  };
  const onDay30 = evaluateAppealEligibility(decidedApp, new Date(t0.getTime() + 35 * DAY_MS));
  assert.equal(onDay30.eligible, true);
  assert.equal(onDay30.isLate, false);

  // Day 30 + 1ms is late
  const late = evaluateAppealEligibility(decidedApp, new Date(t0.getTime() + 35 * DAY_MS + 1));
  assert.equal(late.eligible, true);
  assert.equal(late.isLate, true);
});

test("authorization: only own citizen can view, only matching-authority FAA can decide, PIO is blocked", () => {
  const appeal = {
    citizen: "cit-1",
    authority: "auth-1",
    status: "filed",
  };

  const cit1 = { id: "cit-1", role: "citizen" };
  const cit2 = { id: "cit-2", role: "citizen" };
  const faa1 = { id: "faa-1", role: "faa", authority: "auth-1" };
  const faa2 = { id: "faa-2", role: "faa", authority: "auth-2" };
  const pio1 = { id: "pio-1", role: "officer", authority: "auth-1", departmentId: "dept-1" };
  const admin = { id: "adm-1", role: "admin" };

  assert.equal(canViewAppeal(cit1, appeal), true);
  assert.equal(canViewAppeal(cit2, appeal), false);
  assert.equal(canViewAppeal(faa1, appeal), true);
  assert.equal(canViewAppeal(faa2, appeal), false);
  assert.equal(canViewAppeal(pio1, appeal), false);
  assert.equal(canViewAppeal(admin, appeal), true);

  assert.equal(canDecideAppeal(faa1, appeal), true);
  assert.equal(canDecideAppeal(faa2, appeal), false);
  assert.equal(canDecideAppeal(pio1, appeal), false);
  assert.equal(canDecideAppeal(cit1, appeal), false);
  assert.equal(canDecideAppeal(admin, appeal), false);
});

test("appeal decision deadline: 30-day normal boundary and 45-day reasoned extension boundary", () => {
  const appeal30 = {
    filedAt: t0,
    status: "under_review",
    extendedTo45Days: false,
  };
  const day30 = new Date(t0.getTime() + 30 * DAY_MS);
  const day30Plus1 = new Date(day30.getTime() + 1);

  assert.equal(computeAppealDeadlineState(appeal30, day30).days, 30);
  assert.equal(computeAppealDeadlineState(appeal30, day30).isOverdue, false);
  assert.equal(computeAppealDeadlineState(appeal30, day30Plus1).isOverdue, true);

  const appeal45 = {
    filedAt: t0,
    status: "under_review",
    extendedTo45Days: true,
  };
  const day45 = new Date(t0.getTime() + 45 * DAY_MS);
  const day45Plus1 = new Date(day45.getTime() + 1);

  assert.equal(computeAppealDeadlineState(appeal45, day45).days, 45);
  assert.equal(computeAppealDeadlineState(appeal45, day45).isOverdue, false);
  assert.equal(computeAppealDeadlineState(appeal45, day45Plus1).isOverdue, true);
});
