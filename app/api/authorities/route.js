import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { Authority, Department } from "@/lib/models";
import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/http";

export async function GET() {
  try {
    await requireUser(["officer", "admin"]);
    await connectDb();
    const authorities = await Authority.find({ active: true }).select("name").sort({ name: 1 }).lean();
    const departments = await Department.find({
      active: true,
      authority: { $in: authorities.map((a) => a._id) },
    })
      .select("name authority")
      .sort({ name: 1 })
      .lean();
    return NextResponse.json({ authorities, departments });
  } catch (e) {
    return errorResponse(e);
  }
}
