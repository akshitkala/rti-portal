import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { connectDb } from "@/lib/db";
import { Appeal, Application, Notification, User } from "@/lib/models";
import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { audit } from "@/lib/audit";
import {
  appealScopeQuery,
  computeAppealDeadlineState,
  evaluateAppealEligibility,
} from "@/lib/appeals";
import { getDocumentSource, isIssuedReply } from "@/lib/documents";

const createInput = z.object({
  applicationId: z.string().trim().min(1),
  grounds: z.string().trim().min(15).max(4000),
  lateCause: z.string().trim().max(1000).optional(),
});

function appealReference() {
  return `FA-${new Date().getFullYear()}-${String(Math.floor(100000 + Math.random() * 900000))}`;
}

function relevantAppealDocuments(app) {
  if (!app) return [];
  return (app.documents || []).filter(
    (doc) => getDocumentSource(doc) === "citizen" || (Boolean(doc.includeInReply) && isIssuedReply(app))
  );
}

export async function GET() {
  try {
    const user = await requireUser(["citizen", "faa", "admin"]);
    await connectDb();
    const appeals = await Appeal.find(appealScopeQuery(user))
      .populate("application", "reference subject body status officialResponse documents department createdAt receivedAt")
      .populate("citizen", "name email")
      .populate("authority", "name")
      .populate("assignedFaa", "name")
      .sort({ updatedAt: -1 })
      .limit(100)
      .lean();

    const formatted = appeals.map((appeal) => ({
      ...appeal,
      application: appeal.application
        ? { ...appeal.application, documents: relevantAppealDocuments(appeal.application) }
        : null,
      deadline: computeAppealDeadlineState(appeal),
    }));

    return NextResponse.json({ appeals: formatted });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function POST(req) {
  try {
    const user = await requireUser(["citizen"]);
    const data = createInput.parse(await req.json());
    if (!mongoose.isValidObjectId(data.applicationId)) {
      throw new Error("Invalid application ID");
    }

    await connectDb();
    const app = await Application.findById(data.applicationId).lean();
    if (!app) throw new Error("Application not found");
    if (String(app.citizen) !== user.id) throw new Error("FORBIDDEN");
    if (!app.authority) {
      throw new Error("Application must be assigned to an authority before filing a first appeal");
    }

    const existing = await Appeal.findOne({ application: app._id }).select("_id").lean();
    if (existing) {
      throw new Error("A first appeal has already been filed for this application");
    }

    const now = new Date();
    const eligibility = evaluateAppealEligibility(app, now);
    if (!eligibility.eligible) {
      throw new Error(eligibility.reason);
    }

    if (eligibility.isLate && (!data.lateCause || data.lateCause.trim().length < 5)) {
      throw new Error("The 30-day appeal window has expired; provide a sufficient cause for late filing");
    }

    const faaUser = await User.findOne({ role: "faa", authority: app.authority }).select("_id").lean();
    const status = eligibility.isLate ? "late_pending_admission" : "filed";
    const timeline = [
      {
        status,
        message: eligibility.isLate
          ? "Late first appeal filed — pending FAA admission decision"
          : "First appeal filed under Section 19(1)",
        actor: user.id,
        at: now,
      },
    ];

    if (faaUser) {
      timeline.push({
        status,
        message: "Appeal routed to authority First Appellate Authority",
        actor: user.id,
        at: now,
      });
    }

    let appeal;
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        appeal = await Appeal.create({
          reference: appealReference(),
          application: app._id,
          citizen: user.id,
          authority: app.authority,
          assignedFaa: faaUser?._id,
          grounds: data.grounds,
          status,
          filedAt: now,
          lateFiling: eligibility.isLate
            ? { isLate: true, citizenCause: data.lateCause.trim(), admitted: false }
            : { isLate: false, admitted: true },
          timeline,
        });
        break;
      } catch (err) {
        if (err?.code !== 11000 || attempt === 4) throw err;
      }
    }

    await audit(user.id, "appeal.filed", "Appeal", appeal._id, {
      applicationId: String(app._id),
      isLate: eligibility.isLate,
    });

    if (faaUser) {
      await audit(user.id, "appeal.assigned", "Appeal", appeal._id, {
        assignedFaa: String(faaUser._id),
      });
      await Notification.create({
        recipient: faaUser._id,
        application: app._id,
        title: "New first appeal assigned",
        message: `First appeal ${appeal.reference} has been filed for ${app.reference}.`,
      });
    }

    const plain = appeal.toObject();
    plain.deadline = computeAppealDeadlineState(plain);
    return NextResponse.json({ appeal: plain }, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
