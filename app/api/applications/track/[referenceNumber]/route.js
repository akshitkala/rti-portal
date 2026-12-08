import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDb } from "@/lib/db";
import { Application } from "@/lib/models";
import { checkRateLimit } from "@/lib/rate-limit";
import { errorResponse } from "@/lib/http";

export async function GET(req, { params }) {
  try {
    const limited = await checkRateLimit(req, "track", { limit: 60, windowMs: 15 * 60 * 1000 });
    if (limited) return limited;
    const reference = z.string().trim().regex(/^RTI-\d{4}-\d{6}$/).parse((await params).referenceNumber);
    await connectDb();
    const app = await Application.findOne({ reference })
      .select("reference department recommendedDepartment status createdAt updatedAt officialResponse.approvedAt officialResponse.body")
      .lean();
    if (!app) throw new Error("Application not found");
    return NextResponse.json({
      application: {
        referenceNumber: app.reference,
        subject: "RTI Request Status Summary",
        submittedAt: app.createdAt,
        department: app.department || app.recommendedDepartment || "Manual assignment required",
        status: app.status,
        updatedAt: app.updatedAt,
        hasOfficialResponse: Boolean(app.officialResponse?.body),
        officialResponse: app.officialResponse?.body
          ? { approvedAt: app.officialResponse.approvedAt }
          : null,
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
