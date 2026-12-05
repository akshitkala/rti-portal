import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { Appeal, Application, User } from "@/lib/models";
import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { computeDeadlineState } from "@/lib/deadlines";

export async function GET() {
  try {
    await requireUser(["admin"]);
    await connectDb();
    const [total, users, byStatus, byDepartment, openApps, appealsTotal, appealsPending] = await Promise.all([
      Application.countDocuments(),
      User.countDocuments(),
      Application.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Application.aggregate([
        { $group: { _id: { $ifNull: ["$department", "Unassigned"] }, count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Application.find({ status: { $nin: ["response_published", "approved", "closed"] } })
        .select("createdAt receivedAt status apioReceived lifeOrLiberty transfer feePauses thirdParty officialResponse bpl")
        .lean(),
      Appeal.countDocuments(),
      Appeal.countDocuments({ status: { $nin: ["decided", "rejected_late"] } }),
    ]);

    let overdueCount = 0;
    let pausedCount = 0;
    for (const app of openApps) {
      const dl = computeDeadlineState(app);
      if (dl.deemedRefusal) overdueCount += 1;
      if (dl.isPaused) pausedCount += 1;
    }

    return NextResponse.json({
      total,
      users,
      byStatus,
      byDepartment,
      overdueCount,
      pausedCount,
      appealsTotal,
      appealsPending,
    });
  } catch (e) {
    return errorResponse(e);
  }
}
