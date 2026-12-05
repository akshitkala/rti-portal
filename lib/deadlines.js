export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;
export const NORMAL_DAYS = 30;
export const THIRD_PARTY_DECISION_DAYS = 40;
export const THIRD_PARTY_NOTICE_DAYS = 5;
export const THIRD_PARTY_RESPONSE_DAYS = 10;
export const APIO_EXTRA_DAYS = 5;
export const TRANSFER_LIMIT_DAYS = 5;
export const LIFE_OR_LIBERTY_HOURS = 48;

const COMPLETED_STATUSES = new Set(["response_published", "approved", "closed"]);

function toDate(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Pure RTI deadline calculation (RTI Act Sections 5(2), 6(3), 7(1)-(3) & DoPT Guide).
 * Kept separate from API/DB/UI code.
 */
export function computeDeadlineState(application, nowInput = new Date()) {
  const now = toDate(nowInput) || new Date();
  const initialReceivedAt = toDate(application?.receivedAt) || toDate(application?.createdAt) || now;

  const transfer = application?.transfer;
  const transferredAt = toDate(transfer?.transferredAt);
  const recipientReceivedAt = toDate(transfer?.recipientReceivedAt);
  const hasTransfer = Boolean(transferredAt || recipientReceivedAt || transfer?.toAuthority);
  const transferLimitAt = new Date(initialReceivedAt.getTime() + TRANSFER_LIMIT_DAYS * DAY_MS);
  const transferOverdue = Boolean(transferredAt && transferredAt.getTime() > transferLimitAt.getTime());

  // For transfers, calculate the recipient authority's response time from its receipt of the transferred request.
  const startAt = hasTransfer && (recipientReceivedAt || transferredAt)
    ? (recipientReceivedAt || transferredAt)
    : initialReceivedAt;

  const lifeOrLibertyApproved = application?.lifeOrLiberty?.decision === "approved";
  const apioApplied = Boolean(application?.apioReceived);
  const thirdPartyNotifiedAt = toDate(application?.thirdParty?.notifiedAt);
  const thirdPartyReceivedAt = toDate(application?.thirdParty?.receivedByThirdPartyAt) || thirdPartyNotifiedAt;
  const thirdPartyRespondedAt = toDate(application?.thirdParty?.respondedAt);
  const hasThirdParty = Boolean(thirdPartyNotifiedAt);
  const thirdPartyNoticeLimitAt = new Date(initialReceivedAt.getTime() + THIRD_PARTY_NOTICE_DAYS * DAY_MS);
  const thirdPartyNoticeOverdue = Boolean(
    thirdPartyNotifiedAt && thirdPartyNotifiedAt.getTime() > thirdPartyNoticeLimitAt.getTime()
  );
  const thirdPartyResponseDueAt = thirdPartyReceivedAt
    ? new Date(thirdPartyReceivedAt.getTime() + THIRD_PARTY_RESPONSE_DAYS * DAY_MS)
    : null;
  const thirdPartyAwaitingResponse = Boolean(
    hasThirdParty &&
      !thirdPartyRespondedAt &&
      thirdPartyResponseDueAt &&
      now.getTime() <= thirdPartyResponseDueAt.getTime()
  );

  const normalOrThirdPartyDays = hasThirdParty ? THIRD_PARTY_DECISION_DAYS : NORMAL_DAYS;
  const baseDurationMs =
    (lifeOrLibertyApproved ? LIFE_OR_LIBERTY_HOURS * HOUR_MS : normalOrThirdPartyDays * DAY_MS) +
    (apioApplied ? APIO_EXTRA_DAYS * DAY_MS : 0);

  const slaLabel = lifeOrLibertyApproved
    ? apioApplied
      ? "48 hours + 5 days APIO"
      : "48 hours (Life or Liberty)"
    : hasThirdParty
      ? apioApplied
        ? "45 days (40 Third-Party + 5 APIO)"
        : "40 days (Section 11 Third-Party)"
      : apioApplied
        ? "35 days (30 + 5 APIO)"
        : "30 days";

  let completedPauseMs = 0;
  let activePauseStartMs = null;

  for (const pause of application?.feePauses || []) {
    const noticeAt = toDate(pause?.noticeAt);
    if (!noticeAt) continue;
    const paidAt = toDate(pause?.paidAt);
    const effectiveStart = Math.max(noticeAt.getTime(), startAt.getTime());
    if (paidAt) {
      if (paidAt.getTime() > effectiveStart) {
        completedPauseMs += paidAt.getTime() - effectiveStart;
      }
    } else {
      activePauseStartMs =
        activePauseStartMs === null ? effectiveStart : Math.min(activePauseStartMs, effectiveStart);
    }
  }

  const isPaused = activePauseStartMs !== null;
  const dueAt = new Date(startAt.getTime() + baseDurationMs + completedPauseMs);
  const completed =
    Boolean(application?.officialResponse?.body) || COMPLETED_STATUSES.has(application?.status);
  const isOverdue = !completed && !isPaused && now.getTime() > dueAt.getTime();
  const deemedRefusal = isOverdue;

  const remainingMs = completed
    ? 0
    : isPaused
      ? dueAt.getTime() - activePauseStartMs
      : dueAt.getTime() - now.getTime();

  let alertStage = null;
  if (!completed && !isPaused) {
    if (isOverdue) {
      alertStage = "overdue";
    } else if (remainingMs <= 24 * HOUR_MS) {
      alertStage = "due_24h";
    } else if (remainingMs <= 3 * DAY_MS) {
      alertStage = "due_3d";
    } else if (remainingMs <= 7 * DAY_MS) {
      alertStage = "due_7d";
    }
  }

  return {
    initialReceivedAt,
    startAt,
    dueAt,
    slaLabel,
    lifeOrLibertyApproved,
    apioApplied,
    hasTransfer,
    transferLimitAt,
    transferOverdue,
    hasThirdParty,
    thirdPartyNoticeLimitAt,
    thirdPartyNoticeOverdue,
    thirdPartyResponseDueAt,
    thirdPartyAwaitingResponse,
    pausedMs: completedPauseMs,
    isPaused,
    completed,
    isOverdue,
    deemedRefusal,
    remainingMs,
    alertStage,
  };
}
