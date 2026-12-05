import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { Application, Notification, User } from "@/lib/models";
import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { evaluateAndDispatchDeadlineAlerts } from "@/lib/alerts";
import { createDeadlineEmailSender } from "@/lib/email";

const OPEN_STATUSES = [
  "submitted",
  "assigned",
  "under_review",
  "additional_information_required",
  "draft_ready",
];

async function markAlertChannel(appId, key, stage, channel, now) {
  const existing = await Application.findOneAndUpdate(
    { _id: appId, "deadlineAlertsSent.key": key },
    { $set: { [`deadlineAlertsSent.$.${channel}`]: true, "deadlineAlertsSent.$.sentAt": now } }
  );
  if (!existing) {
    await Application.findOneAndUpdate(
      { _id: appId, "deadlineAlertsSent.key": { $ne: key } },
      {
        $push: {
          deadlineAlertsSent: {
            key,
            stage,
            sentAt: now,
            officerNotified: channel === "officerNotified",
            citizenNotified: channel === "citizenNotified",
            emailSent: channel === "emailSent",
          },
        },
      }
    );
  }
}

export async function POST(req) {
  try {
    const cronSecret = process.env.CRON_SECRET;
    const headerSecret = req.headers.get("x-cron-secret");
    if (!cronSecret || headerSecret !== cronSecret) {
      await requireUser(["admin"]);
    }

    await connectDb();
    const openApps = await Application.find({
      status: { $in: OPEN_STATUSES },
      "officialResponse.body": { $exists: false },
    }).lean();

    const userIds = Array.from(
      new Set(
        openApps
          .flatMap((app) => [app.assignedOfficer, app.citizen])
          .filter(Boolean)
          .map((id) => String(id))
      )
    );
    const users = userIds.length
      ? await User.find({ _id: { $in: userIds } }).select("email").lean()
      : [];
    const emailByUserId = new Map(
      users.filter((u) => u.email).map((u) => [String(u._id), u.email])
    );

    const sendEmail = createDeadlineEmailSender({
      resolveRecipients: ({ app, state }) => {
        const recipients = [];
        if (app.assignedOfficer) {
          const officerEmail = emailByUserId.get(String(app.assignedOfficer));
          if (officerEmail) recipients.push({ email: officerEmail, id: String(app.assignedOfficer) });
        }
        if (state.deemedRefusal && app.citizen) {
          const citizenEmail = emailByUserId.get(String(app.citizen));
          if (citizenEmail) recipients.push({ email: citizenEmail, id: String(app.citizen) });
        }
        return recipients;
      },
    });

    const summary = await evaluateAndDispatchDeadlineAlerts(openApps, {
      now: new Date(),
      markAlertChannel,
      createNotification: async (payload) => Notification.create(payload),
      sendEmail,
    });

    const emailStatus = !summary.emailConfigured
      ? "skipped_unconfigured"
      : summary.emailFailed > 0
        ? "partial_failure"
        : summary.emailSkipped > 0
          ? "skipped_missing_recipient"
          : summary.emailSent > 0
            ? "sent"
            : "configured_no_due_email";

    return NextResponse.json({
      ...summary,
      emailStatus,
      ...(summary.emailConfigured
        ? {}
        : { note: "No email provider is configured in this repository; in-app notifications were recorded." }),
    });
  } catch (e) {
    return errorResponse(e);
  }
}
