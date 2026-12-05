import { computeDeadlineState, DAY_MS } from "./deadlines.js";

export const APPEAL_FILING_DAYS = 30;
export const APPEAL_DECISION_DAYS = 30;
export const APPEAL_EXTENDED_DAYS = 45;

const RESPONSE_ISSUED_STATUSES = new Set(["response_published", "approved", "closed"]);

function toDate(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function refId(value) {
  if (!value) return "";
  return value._id ? String(value._id) : String(value);
}

/**
 * Evaluates whether a citizen can file a first appeal under RTI Act Section 19(1),
 * and whether the 30-day filing window has expired (requiring sufficient cause for late admission).
 */
export function evaluateAppealEligibility(application, nowInput = new Date()) {
  const now = toDate(nowInput) || new Date();
  if (!application) {
    return { eligible: false, reason: "Application not found" };
  }

  const hasDecision =
    Boolean(application?.officialResponse?.body) || RESPONSE_ISSUED_STATUSES.has(application?.status);
  const appDeadline = computeDeadlineState(application, now);

  if (!hasDecision && !appDeadline.deemedRefusal) {
    return {
      eligible: false,
      reason: "A first appeal may be filed only after receiving a decision or after the response deadline expires",
    };
  }

  const triggerAt = hasDecision
    ? toDate(application?.officialResponse?.approvedAt) || toDate(application?.updatedAt) || now
    : appDeadline.dueAt;

  const filingDeadlineAt = new Date(triggerAt.getTime() + APPEAL_FILING_DAYS * DAY_MS);
  const isLate = now.getTime() > filingDeadlineAt.getTime();

  return {
    eligible: true,
    hasDecision,
    deemedRefusal: appDeadline.deemedRefusal,
    triggerAt,
    filingDeadlineAt,
    isLate,
  };
}

export function canViewAppeal(user, appeal) {
  if (!user || !appeal) return false;
  if (user.role === "admin") return true;
  if (user.role === "citizen") {
    return refId(appeal.citizen) === String(user.id);
  }
  if (user.role === "faa") {
    const userAuth = refId(user.authority);
    const appealAuth = refId(appeal.authority);
    return Boolean(userAuth && appealAuth && userAuth === appealAuth);
  }
  return false;
}

export function canDecideAppeal(user, appeal) {
  if (!user || !appeal) return false;
  if (user.role !== "faa") return false;
  const userAuth = refId(user.authority);
  const appealAuth = refId(appeal.authority);
  return Boolean(userAuth && appealAuth && userAuth === appealAuth);
}

export function appealScopeQuery(user) {
  if (!user) return { _id: null };
  if (user.role === "admin") return {};
  if (user.role === "citizen") return { citizen: user.id };
  if (user.role === "faa") {
    return user.authority ? { authority: user.authority } : { _id: null };
  }
  return { _id: null };
}

/**
 * Computes the 30-day (or reasoned 45-day) FAA decision deadline under RTI Act Section 19(6).
 */
export function computeAppealDeadlineState(appeal, nowInput = new Date()) {
  const now = toDate(nowInput) || new Date();
  const startAt = toDate(appeal?.filedAt) || toDate(appeal?.createdAt) || now;
  const days = appeal?.extendedTo45Days ? APPEAL_EXTENDED_DAYS : APPEAL_DECISION_DAYS;
  const dueAt = new Date(startAt.getTime() + days * DAY_MS);
  const completed = appeal?.status === "decided" || appeal?.status === "rejected_late";
  const isOverdue = !completed && now.getTime() > dueAt.getTime();

  return {
    startAt,
    days,
    dueAt,
    completed,
    isOverdue,
    remainingMs: completed ? 0 : dueAt.getTime() - now.getTime(),
  };
}
