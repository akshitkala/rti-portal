import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDb } from "@/lib/db";
import { Appeal, Notification } from "@/lib/models";
import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { audit } from "@/lib/audit";
import { canDecideAppeal, canViewAppeal, computeAppealDeadlineState } from "@/lib/appeals";
import { getDocumentSource, isIssuedReply } from "@/lib/documents";

const patchInput = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("assign"),
  }),
  z.object({
    action: z.literal("admit_late"),
    admitted: z.boolean(),
    reason: z.string().trim().min(5).max(1000),
  }),
  z.object({
    action: z.literal("extend"),
    reason: z.string().trim().min(5).max(1000),
  }),
  z.object({
    action: z.literal("decide"),
    outcome: z.enum(["upheld", "modified", "remanded", "dismissed"]),
    orderText: z.string().trim().min(20).max(15000),
  }),
]);

function relevantAppealDocuments(app) {
  if (!app) return [];
  return (app.documents || []).filter(
    (doc) => getDocumentSource(doc) === "citizen" || (Boolean(doc.includeInReply) && isIssuedReply(app))
  );
}

export async function GET(_, { params }) {
  try {
    const user = await requireUser(["citizen", "faa", "admin"]);
    await connectDb();
    const appeal = await Appeal.findById((await params).id)
      .populate("application", "reference subject body status officialResponse documents department createdAt receivedAt")
      .populate("citizen", "name email")
      .populate("authority", "name")
      .populate("assignedFaa", "name")
      .lean();

    if (!appeal) throw new Error("Appeal not found");
    if (!canViewAppeal(user, appeal)) throw new Error("FORBIDDEN");

    return NextResponse.json({
      appeal: {
        ...appeal,
        application: appeal.application
          ? { ...appeal.application, documents: relevantAppealDocuments(appeal.application) }
          : null,
        deadline: computeAppealDeadlineState(appeal),
      },
    });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PATCH(req, { params }) {
  try {
    const user = await requireUser(["faa"]);
    const data = patchInput.parse(await req.json());
    await connectDb();
    const appeal = await Appeal.findById((await params).id);
    if (!appeal) throw new Error("Appeal not found");
    if (!canDecideAppeal(user, appeal)) throw new Error("FORBIDDEN");

    const now = new Date();
    let auditAction = "appeal.updated";

    if (data.action === "assign") {
      appeal.assignedFaa = user.id;
      if (appeal.status === "filed") appeal.status = "under_review";
      appeal.timeline.push({
        status: appeal.status,
        message: `Assigned to FAA ${user.name} for review`,
        actor: user.id,
        at: now,
      });
      auditAction = "appeal.assigned";
    } else if (data.action === "admit_late") {
      if (appeal.status !== "late_pending_admission") {
        throw new Error("Only appeals pending late admission can be admitted or rejected as time-barred");
      }
      appeal.assignedFaa = appeal.assignedFaa || user.id;
      appeal.lateFiling = {
        ...(appeal.lateFiling || {}),
        isLate: true,
        admitted: data.admitted,
        admissionReason: data.reason,
        admittedBy: user.id,
        admittedAt: now,
      };
      appeal.status = data.admitted ? "under_review" : "rejected_late";
      appeal.timeline.push({
        status: appeal.status,
        message: data.admitted
          ? `Late appeal admitted (sufficient cause accepted): ${data.reason}`
          : `Late appeal rejected as time-barred: ${data.reason}`,
        actor: user.id,
        at: now,
      });
      auditAction = data.admitted ? "appeal.late_admitted" : "appeal.late_rejected";
      await Notification.create({
        recipient: appeal.citizen,
        application: appeal.application,
        title: data.admitted ? "Late first appeal admitted" : "Late first appeal rejected",
        message: data.admitted
          ? `Your first appeal ${appeal.reference} has been admitted for review.`
          : `Your late first appeal ${appeal.reference} was not admitted: ${data.reason}`,
      });
    } else if (data.action === "extend") {
      if (appeal.status === "decided" || appeal.status === "rejected_late") {
        throw new Error("Cannot extend deadline for a closed appeal");
      }
      if (appeal.extendedTo45Days) {
        throw new Error("Appeal decision deadline is already extended to 45 days");
      }
      appeal.extendedTo45Days = true;
      appeal.extensionReason = data.reason;
      appeal.extendedBy = user.id;
      appeal.extendedAt = now;
      appeal.timeline.push({
        status: appeal.status,
        message: `Decision period extended to 45 days: ${data.reason}`,
        actor: user.id,
        at: now,
      });
      auditAction = "appeal.deadline_extended";
      await Notification.create({
        recipient: appeal.citizen,
        application: appeal.application,
        title: "First appeal decision period extended",
        message: `FAA extended the decision period for ${appeal.reference} to 45 days: ${data.reason}`,
      });
    } else if (data.action === "decide") {
      if (appeal.status === "late_pending_admission") {
        throw new Error("Late appeal must be admitted before a decision can be issued");
      }
      if (appeal.status === "rejected_late" || appeal.status === "decided") {
        throw new Error("Appeal has already been closed");
      }
      appeal.assignedFaa = appeal.assignedFaa || user.id;
      appeal.decision = {
        outcome: data.outcome,
        orderText: data.orderText,
        decidedBy: user.id,
        decidedAt: now,
      };
      appeal.status = "decided";
      appeal.timeline.push({
        status: "decided",
        message: `FAA issued reasoned order (${data.outcome})`,
        actor: user.id,
        at: now,
      });
      auditAction = "appeal.decided";
      await Notification.create({
        recipient: appeal.citizen,
        application: appeal.application,
        title: "First appeal order issued",
        message: `FAA issued a decision (${data.outcome}) on your first appeal ${appeal.reference}.`,
      });
    }

    await appeal.save();
    await audit(user.id, auditAction, "Appeal", appeal._id, data);

    const populated = await Appeal.findById(appeal._id)
      .populate("application", "reference subject body status officialResponse documents department createdAt receivedAt")
      .populate("citizen", "name email")
      .populate("authority", "name")
      .populate("assignedFaa", "name")
      .lean();

    return NextResponse.json({
      appeal: {
        ...populated,
        application: populated.application
          ? { ...populated.application, documents: relevantAppealDocuments(populated.application) }
          : null,
        deadline: computeAppealDeadlineState(populated),
      },
    });
  } catch (e) {
    return errorResponse(e);
  }
}
