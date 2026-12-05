import test from "node:test";
import assert from "node:assert/strict";
import { resolveCitizenRouting } from "../lib/citizen-routing.js";

const activeAuth = { _id: "auth-1", name: "Central Water Commission" };
const activeDept = { _id: "dept-1", name: "Reservoir Operations", authority: "auth-1" };

const baseDeps = {
  findActiveDepartmentById: async (id) => (id === "dept-1" ? activeDept : null),
  findActiveAuthorityById: async (id) => (id === "auth-1" ? activeAuth : null),
  analyzeRequest: async () => {
    throw new Error("analyzeRequest should not be called in this case");
  },
};

test("accepted active routing choice routes using server-verified authority and department", async () => {
  const result = await resolveCitizenRouting(
    {
      subject: "Water release data for Q1 2026",
      body: "Please provide daily water release logs for Q1 2026 from the reservoir.",
      routingDecision: "accept",
      selectedDepartmentId: "dept-1",
      selectedAuthorityId: "auth-1",
    },
    baseDeps
  );

  assert.equal(result.manualReview, false);
  assert.equal(result.assignedAuthority, "auth-1");
  assert.equal(result.assignedDepartmentId, "dept-1");
  assert.equal(result.assignedDepartmentName, "Reservoir Operations");
});

test("citizen acceptance does not report 100% AI confidence", async () => {
  const result = await resolveCitizenRouting(
    {
      subject: "Water release data for Q1 2026",
      body: "Please provide daily water release logs for Q1 2026 from the reservoir.",
      routingDecision: "accept",
      selectedDepartmentId: "dept-1",
      selectedAuthorityId: "auth-1",
    },
    baseDeps
  );

  assert.equal(result.routing.confidence, undefined);
  assert.equal(result.ai.classification.confidence, undefined);
  assert.notEqual(result.routing.confidence, 1);
  assert.notEqual(result.ai.classification.confidence, 1);
});

test("ignored routing choice skips AI routing and goes to manual review", async () => {
  let analyzeCalled = false;
  const result = await resolveCitizenRouting(
    {
      subject: "Water release data for Q1 2026",
      body: "Please provide daily water release logs for Q1 2026 from the reservoir.",
      routingDecision: "ignore",
      selectedDepartmentId: "dept-1",
    },
    {
      ...baseDeps,
      analyzeRequest: async () => {
        analyzeCalled = true;
        return {};
      },
    }
  );

  assert.equal(analyzeCalled, false);
  assert.equal(result.manualReview, true);
  assert.equal(result.assignedAuthority, undefined);
  assert.equal(result.assignedDepartmentId, undefined);
});

test("invalid, stale/inactive, or mismatched accepted routing choices fall back to manual review", async () => {
  // Stale or inactive department (not returned by active lookup)
  const staleDept = await resolveCitizenRouting(
    {
      subject: "Water release data for Q1 2026",
      body: "Please provide daily water release logs for Q1 2026 from the reservoir.",
      routingDecision: "accept",
      selectedDepartmentId: "dept-inactive",
      selectedAuthorityId: "auth-1",
    },
    baseDeps
  );
  assert.equal(staleDept.manualReview, true);
  assert.equal(staleDept.assignedDepartmentId, undefined);

  // Inactive authority
  const inactiveAuth = await resolveCitizenRouting(
    {
      subject: "Water release data for Q1 2026",
      body: "Please provide daily water release logs for Q1 2026 from the reservoir.",
      routingDecision: "accept",
      selectedDepartmentId: "dept-1",
      selectedAuthorityId: "auth-1",
    },
    {
      ...baseDeps,
      findActiveAuthorityById: async () => null,
    }
  );
  assert.equal(inactiveAuth.manualReview, true);
  assert.equal(inactiveAuth.assignedAuthority, undefined);

  // Client-supplied authority mismatch
  const mismatchedAuth = await resolveCitizenRouting(
    {
      subject: "Water release data for Q1 2026",
      body: "Please provide daily water release logs for Q1 2026 from the reservoir.",
      routingDecision: "accept",
      selectedDepartmentId: "dept-1",
      selectedAuthorityId: "auth-spoofed",
    },
    baseDeps
  );
  assert.equal(mismatchedAuth.manualReview, true);
  assert.equal(mismatchedAuth.assignedAuthority, undefined);
});

test("omitted routing decision preserves analyzeRequest high-confidence routing and AI failure fallback", async () => {
  const highConfidence = await resolveCitizenRouting(
    {
      subject: "Water release data for Q1 2026",
      body: "Please provide daily water release logs for Q1 2026 from the reservoir.",
    },
    {
      ...baseDeps,
      analyzeRequest: async () => ({
        authorityId: "auth-1",
        departmentId: "dept-1",
        department: "Central Water Commission — Reservoir Operations",
        departmentName: "Reservoir Operations",
        confidence: 0.92,
        reason: "High confidence match",
        manualDepartmentReview: false,
      }),
    }
  );

  assert.equal(highConfidence.manualReview, false);
  assert.equal(highConfidence.assignedAuthority, "auth-1");
  assert.equal(highConfidence.assignedDepartmentId, "dept-1");

  const aiFailure = await resolveCitizenRouting(
    {
      subject: "Water release data for Q1 2026",
      body: "Please provide daily water release logs for Q1 2026 from the reservoir.",
    },
    {
      ...baseDeps,
      analyzeRequest: async () => {
        throw new Error("OpenRouter timeout");
      },
    }
  );

  assert.equal(aiFailure.manualReview, true);
  assert.equal(aiFailure.assignedAuthority, undefined);
  assert.equal(aiFailure.assignedDepartmentId, undefined);
});
