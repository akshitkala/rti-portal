import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { connectDb } from "@/lib/db";
import { Application, Authority, Department, Notification, User } from "@/lib/models";
import { requireUser } from "@/lib/auth";
import { canManageApplication, departmentMatches } from "@/lib/permissions";
import { getDocumentSource, sanitizeApplicationForUser } from "@/lib/documents";
import { computeDeadlineState, DAY_MS, THIRD_PARTY_RESPONSE_DAYS } from "@/lib/deadlines";
import { canIssueOfficialDecision, computeFeeWaiver, validateDecisionRecord } from "@/lib/decisions";
import { canTransition } from "@/lib/workflow";
import { errorResponse } from "@/lib/http";
import { audit } from "@/lib/audit";

const change = z.object({
  status: z
    .enum([
      "submitted",
      "assigned",
      "under_review",
      "additional_information_required",
      "draft_ready",
      "response_published",
      "approved",
      "closed",
    ])
    .optional(),
  assignedOfficer: z.string().nullable().optional(),
  departmentId: z.string().optional(),
  department: z.string().trim().min(2).max(100).optional(),
  officialResponse: z.string().min(30).max(15000).optional(),
  includedDocumentIds: z.array(z.string()).optional(),
  apioReceived: z.boolean().optional(),
  apioReceivedAt: z.string().datetime().optional(),
  lifeOrLibertyDecision: z.enum(["approved", "rejected"]).optional(),
  lifeOrLibertyReason: z.string().trim().min(5).max(500).optional(),
  transfer: z
    .object({
      toAuthorityId: z.string().trim().min(1),
      toDepartmentId: z.string().trim().optional(),
      reason: z.string().trim().min(5).max(500),
      transferredAt: z.string().datetime().optional(),
      recipientReceivedAt: z.string().datetime().optional(),
    })
    .optional(),
  transferRecipientReceivedAt: z.string().datetime().optional(),
  feeNotice: z
    .object({
      amount: z.number().positive(),
      note: z.string().trim().max(300).optional(),
      noticeAt: z.string().datetime().optional(),
    })
    .optional(),
  feePayment: z
    .object({
      paidAt: z.string().datetime().optional(),
    })
    .optional(),
  bplVerification: z
    .object({
      verified: z.boolean(),
      note: z.string().trim().max(300).optional(),
    })
    .optional(),
  thirdPartyNotice: z
    .object({
      partyName: z.string().trim().min(2).max(160),
      contactEmail: z.string().trim().max(160).optional(),
      reason: z.string().trim().min(5).max(500),
      notifiedAt: z.string().datetime().optional(),
      receivedByThirdPartyAt: z.string().datetime().optional(),
    })
    .optional(),
  thirdPartyResponse: z
    .object({
      representation: z.string().trim().min(5).max(2000),
      consentGiven: z.boolean(),
      respondedAt: z.string().datetime().optional(),
    })
    .optional(),
  thirdPartyReceipt: z
    .object({
      receivedByThirdPartyAt: z.string().datetime(),
    })
    .optional(),
  pioDecision: z
    .object({
      outcome: z.enum(["full_disclosure", "partial_disclosure", "refusal"]),
      exemptionClauses: z.array(z.string()).optional(),
      supportingFacts: z.string().trim().min(10).max(2000),
      reasons: z.string().trim().min(15).max(4000),
      publicInterestAnalysis: z.string().trim().max(2000).optional(),
      severabilityNote: z.string().trim().max(2000).optional(),
      thirdPartyConsidered: z.boolean().optional(),
      decidingOfficerDesignation: z.string().trim().max(120).optional(),
    })
    .optional(),
});

export async function GET(_, { params }) {
  try {
    const user = await requireUser();
    await connectDb();
    const app = await Application.findById((await params).id)
      .populate("citizen", "name email")
      .populate("assignedOfficer", "name email")
      .populate("authority", "name")
      .populate("departmentId", "name")
      .populate("transfer.fromAuthority", "name")
      .populate("transfer.toAuthority", "name")
      .populate("transfer.toDepartmentId", "name");

    if (!app) throw new Error("Application not found");
    if (user.role === "citizen" && String(app.citizen._id) !== user.id) {
      throw new Error("FORBIDDEN");
    }
    if (user.role !== "citizen" && !canManageApplication(user, app)) {
      throw new Error("FORBIDDEN");
    }

    const plain = app.toObject();
    const sanitized = sanitizeApplicationForUser(user, plain);
    sanitized.deadline = computeDeadlineState(plain);
    return NextResponse.json({ application: sanitized });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PATCH(req, { params }) {
  try {
    const user = await requireUser(["officer", "admin"]);
    const data = change.parse(await req.json());
    await connectDb();
    const app = await Application.findById((await params).id);
    if (!app) throw new Error("Application not found");
    if (!canManageApplication(user, app)) throw new Error("FORBIDDEN");

    const auditActions = [];

    if (data.departmentId) {
      const dept = await Department.findById(data.departmentId).select("name authority active").lean();
      if (!dept) throw new Error("Department not found");
      if (!dept.active) throw new Error("Cannot assign an inactive department");
      if (String(app.departmentId || "") !== String(dept._id)) {
        app.assignedOfficer = undefined;
      }
      app.authority = dept.authority;
      app.departmentId = dept._id;
      app.department = dept.name;
      app.manualDepartmentReview = false;
    } else if (data.department) {
      if (data.department !== app.department) {
        app.department = data.department;
        app.assignedOfficer = undefined;
      }
      app.manualDepartmentReview = false;
    }

    if (data.assignedOfficer === null || data.assignedOfficer === "") {
      if (user.role !== "admin") throw new Error("FORBIDDEN");
      app.assignedOfficer = undefined;
    } else if (data.assignedOfficer) {
      if (user.role !== "admin") throw new Error("FORBIDDEN");
      const officer = await User.findById(data.assignedOfficer).select("role authority departmentId department");
      if (!officer || officer.role !== "officer") throw new Error("Assigned user must be an officer");
      const targetAuth = String(app.authority || "");
      const targetDeptId = String(app.departmentId || "");
      const authMatches = targetAuth && String(officer.authority || "") === targetAuth;
      const deptMatches =
        (targetDeptId && String(officer.departmentId || "") === targetDeptId) ||
        departmentMatches(officer.department, app.department);
      if (!authMatches || !deptMatches) {
        throw new Error("Assigned officer must match the application authority and department");
      }
      app.assignedOfficer = officer._id;
      app.manualDepartmentReview = false;
    }

    if (typeof data.apioReceived === "boolean") {
      app.apioReceived = data.apioReceived;
      app.apioReceivedAt = data.apioReceived
        ? data.apioReceivedAt
          ? new Date(data.apioReceivedAt)
          : app.apioReceivedAt || new Date()
        : undefined;
      app.timeline.push({
        status: app.status,
        message: data.apioReceived
          ? "Marked as received via APIO (+5 days added to response deadline)"
          : "APIO receipt flag cleared",
        actor: user.id,
        at: new Date(),
      });
      auditActions.push("application.apio_updated");
    }

    if (data.lifeOrLibertyDecision) {
      if (!data.lifeOrLibertyReason) {
        throw new Error("A reason is required for the life-or-liberty decision");
      }
      app.lifeOrLiberty = {
        ...(app.lifeOrLiberty || {}),
        requested: Boolean(app.lifeOrLiberty?.requested),
        decision: data.lifeOrLibertyDecision,
        decisionReason: data.lifeOrLibertyReason,
        decidedBy: user.id,
        decidedAt: new Date(),
      };
      app.timeline.push({
        status: app.status,
        message: `Life-or-liberty request ${data.lifeOrLibertyDecision}: ${data.lifeOrLibertyReason}`,
        actor: user.id,
        at: new Date(),
      });
      auditActions.push("application.life_or_liberty_decided");
    }

    if (data.transfer) {
      if (!mongoose.isValidObjectId(data.transfer.toAuthorityId)) {
        throw new Error("Invalid target authority");
      }
      const targetAuth = await Authority.findOne({ _id: data.transfer.toAuthorityId, active: true })
        .select("name")
        .lean();
      if (!targetAuth) throw new Error("Target authority not found or inactive");

      let targetDept = null;
      if (data.transfer.toDepartmentId) {
        if (!mongoose.isValidObjectId(data.transfer.toDepartmentId)) {
          throw new Error("Invalid target department");
        }
        targetDept = await Department.findOne({
          _id: data.transfer.toDepartmentId,
          authority: targetAuth._id,
          active: true,
        })
          .select("name")
          .lean();
        if (!targetDept) throw new Error("Target department not found or inactive");
      }

      const transferredAt = data.transfer.transferredAt ? new Date(data.transfer.transferredAt) : new Date();
      const recipientReceivedAt = data.transfer.recipientReceivedAt
        ? new Date(data.transfer.recipientReceivedAt)
        : undefined;

      app.transfer = {
        fromAuthority: app.authority,
        toAuthority: targetAuth._id,
        toDepartmentId: targetDept?._id,
        reason: data.transfer.reason,
        transferredBy: user.id,
        transferredAt,
        recipientReceivedAt,
      };
      app.authority = targetAuth._id;
      app.departmentId = targetDept?._id;
      app.department = targetDept ? targetDept.name : targetAuth.name;
      app.assignedOfficer = undefined;
      app.manualDepartmentReview = !targetDept;
      if (app.status === "submitted" || app.status === "under_review" || app.status === "draft_ready") {
        app.status = "assigned";
      }
      app.timeline.push({
        status: app.status,
        message: `Transferred under Section 6(3) to ${targetAuth.name}${targetDept ? ` — ${targetDept.name}` : ""}: ${data.transfer.reason}`,
        actor: user.id,
        at: new Date(),
      });
      await Notification.create({
        recipient: app.citizen,
        application: app._id,
        title: "RTI application transferred under Section 6(3)",
        message: `${app.reference} has been transferred to ${targetAuth.name}${targetDept ? ` — ${targetDept.name}` : ""}.`,
      });
      auditActions.push("application.transferred");
    }

    if (data.transferRecipientReceivedAt) {
      if (!app.transfer?.transferredAt) {
        throw new Error("Application has not been transferred");
      }
      app.transfer.recipientReceivedAt = new Date(data.transferRecipientReceivedAt);
      app.timeline.push({
        status: app.status,
        message: "Recipient authority confirmed receipt of transferred application",
        actor: user.id,
        at: new Date(),
      });
      auditActions.push("application.transfer_received");
    }

    if (data.feeNotice) {
      const hasOpenPause = (app.feePauses || []).some((p) => p.noticeAt && !p.paidAt);
      if (hasOpenPause) {
        throw new Error("An unpaid additional-fee notice is already active");
      }
      const noticeAt = data.feeNotice.noticeAt ? new Date(data.feeNotice.noticeAt) : new Date();
      const dlNow = computeDeadlineState(app, noticeAt);
      const waiver = computeFeeWaiver({
        bplVerified: Boolean(app.bpl?.verified),
        isOverdueFree: Boolean(dlNow.deemedRefusal),
        requestedAmount: data.feeNotice.amount,
      });

      if (waiver.waived) {
        app.feePauses.push({
          amount: 0,
          note: data.feeNotice.note || "",
          noticeAt,
          paidAt: noticeAt,
          waived: true,
          waiverReason: waiver.waiverReason,
          recordedBy: user.id,
        });
        app.timeline.push({
          status: app.status,
          message: `Additional fee waived (Rs. 0): ${waiver.waiverReason}`,
          actor: user.id,
          at: new Date(),
        });
        auditActions.push("application.fee_waived");
      } else {
        app.feePauses.push({
          amount: waiver.payableAmount,
          note: data.feeNotice.note || "",
          noticeAt,
          waived: false,
          recordedBy: user.id,
        });
        if (app.status === "under_review" || app.status === "draft_ready") {
          app.status = "additional_information_required";
        }
        app.timeline.push({
          status: app.status,
          message: `Additional-fee notice issued (Rs. ${waiver.payableAmount}); response clock paused`,
          actor: user.id,
          at: new Date(),
        });
        auditActions.push("application.fee_notice_issued");
      }
    }

    if (data.bplVerification) {
      app.bpl = {
        ...(app.bpl || {}),
        claimed: Boolean(app.bpl?.claimed || data.bplVerification.verified),
        verified: data.bplVerification.verified,
        verifiedBy: user.id,
        verifiedAt: new Date(),
        verificationNote: data.bplVerification.note || "",
      };
      app.timeline.push({
        status: app.status,
        message: data.bplVerification.verified
          ? "BPL status verified — fee exemption applies under Section 7(5) proviso"
          : `BPL claim rejected${data.bplVerification.note ? `: ${data.bplVerification.note}` : ""}`,
        actor: user.id,
        at: new Date(),
      });
      auditActions.push(data.bplVerification.verified ? "application.bpl_verified" : "application.bpl_rejected");
    }

    if (data.thirdPartyNotice) {
      const notifiedAt = data.thirdPartyNotice.notifiedAt
        ? new Date(data.thirdPartyNotice.notifiedAt)
        : new Date();
      const receivedByThirdPartyAt = data.thirdPartyNotice.receivedByThirdPartyAt
        ? new Date(data.thirdPartyNotice.receivedByThirdPartyAt)
        : notifiedAt;
      const responseDueAt = new Date(
        receivedByThirdPartyAt.getTime() + THIRD_PARTY_RESPONSE_DAYS * DAY_MS
      );
      app.thirdParty = {
        partyName: data.thirdPartyNotice.partyName,
        contactEmail: data.thirdPartyNotice.contactEmail || "",
        reason: data.thirdPartyNotice.reason,
        notifiedAt,
        receivedByThirdPartyAt,
        responseDueAt,
      };
      app.timeline.push({
        status: app.status,
        message: `Section 11 third-party notice sent to ${data.thirdPartyNotice.partyName} (10-day response window; 40-day decision period)`,
        actor: user.id,
        at: new Date(),
      });
      auditActions.push("application.third_party_notified");
    }

    if (data.thirdPartyReceipt) {
      if (!app.thirdParty?.notifiedAt) {
        throw new Error("No Section 11 third-party notice has been issued for this application");
      }
      const receivedAt = new Date(data.thirdPartyReceipt.receivedByThirdPartyAt);
      app.thirdParty.receivedByThirdPartyAt = receivedAt;
      app.thirdParty.responseDueAt = new Date(
        receivedAt.getTime() + THIRD_PARTY_RESPONSE_DAYS * DAY_MS
      );
      app.timeline.push({
        status: app.status,
        message: `Third-party notice receipt recorded (${receivedAt.toLocaleDateString()}); 10-day response window updated`,
        actor: user.id,
        at: new Date(),
      });
      auditActions.push("application.third_party_received");
    }

    if (data.thirdPartyResponse) {
      if (!app.thirdParty?.notifiedAt) {
        throw new Error("No Section 11 third-party notice has been issued for this application");
      }
      app.thirdParty.respondedAt = data.thirdPartyResponse.respondedAt
        ? new Date(data.thirdPartyResponse.respondedAt)
        : new Date();
      app.thirdParty.representation = data.thirdPartyResponse.representation;
      app.thirdParty.consentGiven = data.thirdPartyResponse.consentGiven;
      app.timeline.push({
        status: app.status,
        message: `Third-party representation recorded (${data.thirdPartyResponse.consentGiven ? "consented" : "objected"})`,
        actor: user.id,
        at: new Date(),
      });
      auditActions.push("application.third_party_responded");
    }

    if (data.feePayment) {
      const openPause = (app.feePauses || []).find((p) => p.noticeAt && !p.paidAt);
      if (!openPause) {
        throw new Error("No active unpaid additional-fee notice found");
      }
      openPause.paidAt = data.feePayment.paidAt ? new Date(data.feePayment.paidAt) : new Date();
      if (app.status === "additional_information_required") {
        app.status = "under_review";
      }
      app.timeline.push({
        status: app.status,
        message: "Additional-fee payment recorded; response clock resumed",
        actor: user.id,
        at: new Date(),
      });
      auditActions.push("application.fee_paid");
    }

    if (data.officialResponse) {
      if (!canIssueOfficialDecision(user)) {
        throw new Error("FORBIDDEN");
      }
      if (
        app.officialResponse?.body ||
        app.status === "response_published" ||
        app.status === "approved" ||
        app.status === "closed"
      ) {
        throw new Error("Issued responses are immutable");
      }
      if (!canTransition(app.status, "response_published")) {
        throw new Error(`Cannot publish response from status ${app.status}`);
      }
      if (data.status && data.status !== "response_published") {
        throw new Error("Cannot combine officialResponse with a different status");
      }
      if (!data.pioDecision) {
        throw new Error("A structured PIO decision record is required when issuing an official response");
      }
      if (Array.isArray(data.includedDocumentIds)) {
        const allowedIds = new Set(data.includedDocumentIds.map(String));
        for (const doc of app.documents) {
          if (
            getDocumentSource(doc) === "officer" &&
            ((doc._id && allowedIds.has(String(doc._id))) ||
              (doc.gridfsId && allowedIds.has(String(doc.gridfsId))))
          ) {
            doc.includeInReply = true;
          }
        }
      }
      const validatedDecision = validateDecisionRecord(data.pioDecision, app, new Date());
      app.pioDecision = {
        ...validatedDecision,
        decidingOfficerName: user.name,
        appealParticulars:
          "First appeal may be filed within 30 days under Section 19(1) before the First Appellate Authority of this public authority.",
        decidedBy: user.id,
        decidedAt: new Date(),
      };
      app.officialResponse = {
        body: data.officialResponse,
        approvedBy: user.id,
        approvedAt: new Date(),
      };
      app.status = "response_published";
      app.timeline.push({
        status: "response_published",
        message: data.pioDecision
          ? `Official decision (${data.pioDecision.outcome.replaceAll("_", " ")}) approved and issued`
          : "Official response approved and issued",
        actor: user.id,
        at: new Date(),
      });
      await Notification.create({
        recipient: app.citizen,
        application: app._id,
        title: "Official RTI response available",
        message: `A response has been issued for ${app.reference}.`,
      });
      auditActions.push("response.approved");
    } else if (data.status) {
      if (data.status === "response_published") {
        throw new Error("response_published requires an officialResponse");
      }
      if (data.status !== app.status) {
        if (!canTransition(app.status, data.status)) {
          throw new Error(`Invalid status transition from ${app.status} to ${data.status}`);
        }
        app.status = data.status;
        app.timeline.push({
          status: data.status,
          message: `Status updated to ${data.status}`,
          actor: user.id,
          at: new Date(),
        });
      }
    }

    await app.save();
    const actionName = auditActions.length === 1 ? auditActions[0] : auditActions[0] || "application.updated";
    await audit(user.id, actionName, "Application", app._id, data);

    const plain = app.toObject();
    plain.deadline = computeDeadlineState(plain);
    return NextResponse.json({ application: plain });
  } catch (e) {
    return errorResponse(e);
  }
}
