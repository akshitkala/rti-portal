import { computeDeadlineState } from "./deadlines.js";

export function getExemptionClauses({ dpdpAmended = process.env.RTI_8_1_J_MODE !== "legacy" } = {}) {
  return [
    { code: "8(1)(a)", label: "Section 8(1)(a) — Sovereignty, integrity, security, strategic interests" },
    { code: "8(1)(b)", label: "Section 8(1)(b) — Expressly forbidden by court/tribunal or contempt" },
    { code: "8(1)(c)", label: "Section 8(1)(c) — Breach of privilege of Parliament or State Legislature" },
    { code: "8(1)(d)", label: "Section 8(1)(d) — Commercial confidence, trade secrets, or intellectual property" },
    { code: "8(1)(e)", label: "Section 8(1)(e) — Information available in a fiduciary relationship" },
    { code: "8(1)(f)", label: "Section 8(1)(f) — Information received in confidence from foreign Government" },
    { code: "8(1)(g)", label: "Section 8(1)(g) — Endanger life/physical safety or identify confidential source" },
    { code: "8(1)(h)", label: "Section 8(1)(h) — Impede investigation, apprehension, or prosecution" },
    { code: "8(1)(i)", label: "Section 8(1)(i) — Cabinet papers (prior to decision completion)" },
    {
      code: "8(1)(j)",
      label: dpdpAmended
        ? "Section 8(1)(j) — Information relating to personal information (DPDP Act, 2023 amended)"
        : "Section 8(1)(j) — Personal information with no public activity or interest (pre-DPDP wording)",
    },
    { code: "9", label: "Section 9 — Infringement of third-party copyright" },
  ];
}

export const EXEMPTION_CLAUSES = getExemptionClauses();

const VALID_EXEMPTION_CODES = new Set(EXEMPTION_CLAUSES.map((c) => c.code));
export const DISCLOSURE_OUTCOMES = ["full_disclosure", "partial_disclosure", "refusal"];

export function canIssueOfficialDecision(user) {
  return Boolean(user && user.role === "officer");
}

/**
 * Validates a PIO decision record under RTI Act Sections 7(8), 8, 9, 10, and 11.
 */
export function validateDecisionRecord(decision, application, nowInput = new Date()) {
  if (!decision || !DISCLOSURE_OUTCOMES.includes(decision.outcome)) {
    throw new Error("Decision outcome must be full_disclosure, partial_disclosure, or refusal");
  }
  if (!decision.supportingFacts || String(decision.supportingFacts).trim().length < 10) {
    throw new Error("Supporting facts are required (minimum 10 characters)");
  }
  if (!decision.reasons || String(decision.reasons).trim().length < 15) {
    throw new Error("Decision reasons are required (minimum 15 characters)");
  }

  const clauses = Array.isArray(decision.exemptionClauses)
    ? decision.exemptionClauses.filter((c) => VALID_EXEMPTION_CODES.has(c))
    : [];

  if (decision.outcome !== "full_disclosure") {
    if (clauses.length === 0) {
      throw new Error("At least one Section 8(1) or Section 9 exemption clause is required for partial disclosure or refusal");
    }
    if (!decision.publicInterestAnalysis || String(decision.publicInterestAnalysis).trim().length < 10) {
      throw new Error("Section 8(2) public-interest analysis is required for partial disclosure or refusal");
    }
  }

  if (decision.outcome === "partial_disclosure") {
    if (!decision.severabilityNote || String(decision.severabilityNote).trim().length < 10) {
      throw new Error("Section 10 severability note is required for partial disclosure");
    }
  }

  const dl = computeDeadlineState(application, nowInput);
  if (dl.hasThirdParty) {
    if (dl.thirdPartyAwaitingResponse) {
      throw new Error("Cannot issue decision before the third party responds or the 10-day Section 11(2) response window expires");
    }
    if (!decision.thirdPartyConsidered) {
      throw new Error("PIO must confirm the third-party representation/window was considered under Section 7(7)");
    }
  }

  return {
    outcome: decision.outcome,
    exemptionClauses: clauses,
    supportingFacts: String(decision.supportingFacts).trim(),
    reasons: String(decision.reasons).trim(),
    publicInterestAnalysis: decision.publicInterestAnalysis
      ? String(decision.publicInterestAnalysis).trim()
      : "",
    severabilityNote: decision.severabilityNote ? String(decision.severabilityNote).trim() : "",
    thirdPartyConsidered: Boolean(decision.thirdPartyConsidered),
    decidingOfficerDesignation: decision.decidingOfficerDesignation
      ? String(decision.decidingOfficerDesignation).trim()
      : "Public Information Officer (PIO)",
  };
}

/**
 * Computes statutory fee waiver under RTI Act Section 7(5) proviso (BPL) and Section 7(6) (overdue).
 */
export function computeFeeWaiver({ bplVerified = false, isOverdueFree = false, requestedAmount = 0 }) {
  const amount = Math.max(0, Number(requestedAmount) || 0);
  if (bplVerified) {
    return {
      waived: true,
      payableAmount: 0,
      originalAmount: amount,
      waiverReason: "Exempt from fee under Section 7(5) proviso (verified BPL applicant)",
    };
  }
  if (isOverdueFree) {
    return {
      waived: true,
      payableAmount: 0,
      originalAmount: amount,
      waiverReason: "Free of charge under Section 7(6) due to missed statutory response deadline",
    };
  }
  return {
    waived: false,
    payableAmount: amount,
    originalAmount: amount,
    waiverReason: "",
  };
}
