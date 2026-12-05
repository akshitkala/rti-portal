import { computeDeadlineState } from "./deadlines.js";

export function buildAlertKey(stage, dueAt) {
  return `${stage}:${dueAt ? dueAt.toISOString() : "none"}`;
}

const STAGE_TITLES = {
  due_7d: "RTI deadline approaching (7 days remaining)",
  due_3d: "RTI deadline approaching (3 days remaining)",
  due_24h: "RTI deadline urgent (24 hours remaining)",
  overdue: "RTI application overdue — deemed refusal risk",
};

/**
 * Evaluates open applications and dispatches retryable, duplicate-safe deadline alerts.
 * Each delivery channel (officer notification, citizen notification, email) is marked only after it succeeds.
 */
export async function evaluateAndDispatchDeadlineAlerts(
  applications,
  { now = new Date(), markAlertChannel, createNotification, sendEmail = null }
) {
  let checked = 0;
  let sent = 0;
  let skippedDuplicate = 0;
  let failed = 0;
  let overdueCount = 0;
  let emailSent = 0;
  let emailSkipped = 0;
  let emailFailed = 0;

  for (const app of applications) {
    checked += 1;
    const state = computeDeadlineState(app, now);
    if (state.deemedRefusal) overdueCount += 1;
    if (!state.alertStage) continue;

    const key = buildAlertKey(state.alertStage, state.dueAt);
    const entry = (app.deadlineAlertsSent || []).find((a) => a.key === key);

    const needOfficerNotif = Boolean(app.assignedOfficer) && !entry?.officerNotified;
    const needCitizenNotif = Boolean(state.deemedRefusal && app.citizen) && !entry?.citizenNotified;
    const needEmail = Boolean(sendEmail) && !entry?.emailSent;

    if (!needOfficerNotif && !needCitizenNotif && !needEmail) {
      skippedDuplicate += 1;
      continue;
    }

    const title = STAGE_TITLES[state.alertStage] || "RTI deadline reminder";
    const dueLabel = state.dueAt ? state.dueAt.toISOString() : "N/A";
    const message = state.deemedRefusal
      ? `${app.reference} has exceeded its statutory deadline (${dueLabel}) and is marked as deemed refusal under Section 7(2).`
      : `${app.reference} (${state.slaLabel}) is due on ${dueLabel}.`;

    try {
      let deliveredAny = false;

      if (needOfficerNotif) {
        await createNotification({
          recipient: app.assignedOfficer,
          application: app._id,
          title,
          message,
        });
        await markAlertChannel(app._id, key, state.alertStage, "officerNotified", now);
        deliveredAny = true;
      }

      if (needCitizenNotif) {
        await createNotification({
          recipient: app.citizen,
          application: app._id,
          title: "RTI statutory deadline expired",
          message,
        });
        await markAlertChannel(app._id, key, state.alertStage, "citizenNotified", now);
        deliveredAny = true;
      }

      if (needEmail) {
        try {
          const result = await sendEmail({ app, state, title, message });
          if (result?.sent === false || result?.skipped === true) {
            emailSkipped += 1;
          } else {
            await markAlertChannel(app._id, key, state.alertStage, "emailSent", now);
            emailSent += Number.isFinite(result?.sent) ? result.sent : 1;
            deliveredAny = true;
          }
        } catch (error) {
          emailFailed += 1;
          throw error;
        }
      }

      if (deliveredAny) sent += 1;
    } catch {
      failed += 1;
    }
  }

  return {
    checked,
    sent,
    skippedDuplicate,
    failed,
    overdueCount,
    emailSent,
    emailSkipped,
    emailFailed,
    emailConfigured: Boolean(sendEmail),
  };
}
