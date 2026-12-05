import test from "node:test";
import assert from "node:assert/strict";
import {
  canIssueOfficialDecision,
  computeFeeWaiver,
  getExemptionClauses,
  validateDecisionRecord,
} from "../lib/decisions.js";
import { DAY_MS } from "../lib/deadlines.js";

const t0 = new Date("2026-01-01T00:00:00.000Z");

test("PIO decision validation: partial disclosure requires exemptions, public-interest analysis, and severability note", () => {
  const app = { createdAt: t0, status: "under_review" };

  assert.throws(
    () =>
      validateDecisionRecord(
        {
          outcome: "partial_disclosure",
          supportingFacts: "Inspection report has 10 pages; pages 8-10 contain third-party trade secrets.",
          reasons: "Pages 1-7 are disclosable; pages 8-10 are severed.",
          exemptionClauses: [],
          publicInterestAnalysis: "No overriding public interest in trade secrets.",
          severabilityNote: "Pages 8-10 severed manually.",
        },
        app,
        t0
      ),
    /exemption clause/i
  );

  assert.throws(
    () =>
      validateDecisionRecord(
        {
          outcome: "partial_disclosure",
          supportingFacts: "Inspection report has 10 pages; pages 8-10 contain trade secrets.",
          reasons: "Pages 1-7 are disclosable; pages 8-10 are severed.",
          exemptionClauses: ["8(1)(d)"],
          publicInterestAnalysis: "No overriding public interest in trade secrets.",
          severabilityNote: "",
        },
        app,
        t0
      ),
    /severability/i
  );

  const valid = validateDecisionRecord(
    {
      outcome: "partial_disclosure",
      supportingFacts: "Inspection report has 10 pages; pages 8-10 contain third-party trade secrets.",
      reasons: "Pages 1-7 are disclosed after severing exempt commercial clauses under Section 10.",
      exemptionClauses: ["8(1)(d)"],
      publicInterestAnalysis: "Public interest in safety compliance is met by pages 1-7 without exposing proprietary formulas.",
      severabilityNote: "Pages 8-10 removed in the officer-supplied redacted PDF.",
    },
    app,
    t0
  );
  assert.equal(valid.outcome, "partial_disclosure");
  assert.deepEqual(valid.exemptionClauses, ["8(1)(d)"]);
});

test("third-party consultation blocks premature decision until 10-day response window expires or party responds", () => {
  const notifiedAt = new Date(t0.getTime() + 2 * DAY_MS);
  const appAwaiting = {
    createdAt: t0,
    status: "under_review",
    thirdParty: { partyName: "Vendor Co", notifiedAt },
  };

  assert.throws(
    () =>
      validateDecisionRecord(
        {
          outcome: "full_disclosure",
          supportingFacts: "Contract pricing schedule requested.",
          reasons: "Disclosing public procurement contract schedule.",
          thirdPartyConsidered: true,
        },
        appAwaiting,
        new Date(notifiedAt.getTime() + 5 * DAY_MS)
      ),
    /10-day Section 11/i
  );

  // Allowed once third party responds
  const appResponded = {
    ...appAwaiting,
    thirdParty: {
      ...appAwaiting.thirdParty,
      respondedAt: new Date(notifiedAt.getTime() + 5 * DAY_MS),
    },
  };
  const ok = validateDecisionRecord(
    {
      outcome: "full_disclosure",
      supportingFacts: "Contract pricing schedule requested.",
      reasons: "Third party consented to disclosure of non-confidential pricing.",
      thirdPartyConsidered: true,
    },
    appResponded,
    new Date(notifiedAt.getTime() + 6 * DAY_MS)
  );
  assert.equal(ok.thirdPartyConsidered, true);
});

test("BPL verified and overdue cases waive additional fees under Sections 7(5) and 7(6)", () => {
  const bpl = computeFeeWaiver({ bplVerified: true, isOverdueFree: false, requestedAmount: 50 });
  assert.equal(bpl.waived, true);
  assert.equal(bpl.payableAmount, 0);
  assert.match(bpl.waiverReason, /7\(5\)/);

  const overdue = computeFeeWaiver({ bplVerified: false, isOverdueFree: true, requestedAmount: 50 });
  assert.equal(overdue.waived, true);
  assert.equal(overdue.payableAmount, 0);
  assert.match(overdue.waiverReason, /7\(6\)/);

  const regular = computeFeeWaiver({ bplVerified: false, isOverdueFree: false, requestedAmount: 50 });
  assert.equal(regular.waived, false);
  assert.equal(regular.payableAmount, 50);
});

test("Section 8(1)(j) wording is configurable between DPDP-amended and legacy wording", () => {
  const amended = getExemptionClauses({ dpdpAmended: true }).find((c) => c.code === "8(1)(j)");
  const legacy = getExemptionClauses({ dpdpAmended: false }).find((c) => c.code === "8(1)(j)");

  assert.match(amended.label, /DPDP Act, 2023/i);
  assert.match(legacy.label, /no public activity or interest/i);
});

test("official decision issuance is restricted to PIOs (officers) and refusals require structured reasons", () => {
  assert.equal(canIssueOfficialDecision({ id: "o1", role: "officer" }), true);
  assert.equal(canIssueOfficialDecision({ id: "a1", role: "admin" }), false);
  assert.equal(canIssueOfficialDecision({ id: "f1", role: "faa" }), false);
  assert.equal(canIssueOfficialDecision({ id: "c1", role: "citizen" }), false);

  const app = { createdAt: t0, status: "under_review" };
  assert.throws(
    () =>
      validateDecisionRecord(
        {
          outcome: "refusal",
          supportingFacts: "Personal medical file requested by third party.",
          reasons: "Exempt under Section 8(1)(j).",
          exemptionClauses: [],
          publicInterestAnalysis: "No overriding public interest.",
        },
        app,
        t0
      ),
    /exemption clause/i
  );
});
