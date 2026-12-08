import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { AuditLog } from "@/lib/models";
import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/http";

export async function GET(req) {
  try {
    await requireUser(["admin"]);
    await connectDb();
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 50));
    const logs = await AuditLog.find()
      .populate("actor", "name email role")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
    return NextResponse.json({ logs, page, limit });
  } catch (error) {
    return errorResponse(error);
  }
}
