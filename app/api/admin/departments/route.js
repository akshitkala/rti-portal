import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDb } from "@/lib/db";
import { Application, Authority, Department } from "@/lib/models";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { errorResponse } from "@/lib/http";

const OPEN_STATUSES = [
  "submitted",
  "assigned",
  "under_review",
  "additional_information_required",
  "draft_ready",
];

const createInput = z.object({
  authority: z.string().trim().min(1),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional(),
});

const patchInput = z.object({
  id: z.string().min(1),
  authority: z.string().trim().min(1).optional(),
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(500).optional(),
  active: z.boolean().optional(),
});

export async function GET() {
  try {
    await requireUser(["admin"]);
    await connectDb();
    const departments = await Department.find()
      .populate("authority", "name active")
      .sort({ name: 1 })
      .limit(200)
      .lean();
    return NextResponse.json({ departments });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(req) {
  try {
    const admin = await requireUser(["admin"]);
    const data = createInput.parse(await req.json());
    await connectDb();
    const auth = await Authority.findById(data.authority).select("active").lean();
    if (!auth) throw new Error("Authority not found");
    if (!auth.active) throw new Error("Cannot add a department to an inactive authority");

    const department = await Department.create(data);
    await audit(admin.id, "department.created", "Department", department._id, {
      name: department.name,
      authority: department.authority,
    });
    return NextResponse.json({ department }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(req) {
  try {
    const admin = await requireUser(["admin"]);
    const data = patchInput.parse(await req.json());
    await connectDb();
    const existing = await Department.findById(data.id);
    if (!existing) throw new Error("Department not found");

    if (data.active === false && existing.active) {
      const hasOpen = await Application.exists({
        departmentId: existing._id,
        status: { $in: OPEN_STATUSES },
      });
      if (hasOpen) {
        throw new Error("Cannot deactivate department while open cases remain");
      }
    }

    const updates = {};
    if (data.authority !== undefined) {
      const auth = await Authority.findById(data.authority).select("active").lean();
      if (!auth) throw new Error("Authority not found");
      updates.authority = auth._id;
    }
    if (data.name !== undefined) updates.name = data.name;
    if (data.description !== undefined) updates.description = data.description;
    if (data.active !== undefined) updates.active = data.active;

    const department = await Department.findByIdAndUpdate(data.id, updates, { new: true }).populate(
      "authority",
      "name active"
    );
    await audit(
      admin.id,
      data.active === false ? "department.deactivated" : "department.updated",
      "Department",
      department._id,
      updates
    );
    return NextResponse.json({ department });
  } catch (error) {
    return errorResponse(error);
  }
}
