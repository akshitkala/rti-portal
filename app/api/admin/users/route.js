import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDb } from "@/lib/db";
import { Application, Authority, Department, User } from "@/lib/models";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { errorResponse } from "@/lib/http";

const createInput = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().email().max(200),
  password: z.string().min(10).max(128),
  role: z.enum(["officer", "faa"]).default("officer"),
  authority: z.string().trim().min(1),
  departmentId: z.string().trim().optional(),
});

const patchInput = z.object({
  id: z.string(),
  role: z.enum(["citizen", "officer", "faa", "admin"]),
  authority: z.string().trim().optional().nullable(),
  departmentId: z.string().trim().optional().nullable(),
});

async function resolveAssignment(role, authorityId, departmentId) {
  if (role !== "officer" && role !== "faa") {
    return { authority: undefined, departmentId: undefined, department: undefined };
  }
  if (!authorityId) throw new Error("An authority is required for PIO and FAA accounts");
  const auth = await Authority.findById(authorityId).select("name active").lean();
  if (!auth) throw new Error("Authority not found");
  if (!auth.active) throw new Error("Cannot assign user to an inactive authority");

  if (role === "faa") {
    return { authority: auth._id, departmentId: undefined, department: undefined };
  }

  if (!departmentId) throw new Error("PIO (officer) requires a department");
  const dept = await Department.findById(departmentId).select("name authority active").lean();
  if (!dept) throw new Error("Department not found");
  if (!dept.active) throw new Error("Cannot assign PIO to an inactive department");
  if (String(dept.authority) !== String(auth._id)) {
    throw new Error("Department does not belong to the selected authority");
  }
  return { authority: auth._id, departmentId: dept._id, department: dept.name };
}

export async function GET(req) {
  try {
    await requireUser(["admin"]);
    await connectDb();
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.min(200, Math.max(1, Number(searchParams.get("limit")) || 100));
    const users = await User.find()
      .select("name email role authority departmentId department createdAt")
      .populate("authority", "name")
      .populate("departmentId", "name")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
    return NextResponse.json({ users, page, limit });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(req) {
  try {
    const admin = await requireUser(["admin"]);
    const data = createInput.parse(await req.json());
    await connectDb();
    const email = data.email.toLowerCase();
    if (await User.exists({ email })) throw new Error("An account already exists for this email");

    const assignment = await resolveAssignment(data.role, data.authority, data.departmentId);
    const created = await User.create({
      name: data.name,
      email,
      passwordHash: await bcrypt.hash(data.password, 12),
      role: data.role,
      ...assignment,
    });

    await audit(
      admin.id,
      data.role === "faa" ? "faa.created" : "officer.created",
      "User",
      created._id,
      { role: created.role, authority: created.authority, departmentId: created.departmentId, department: created.department }
    );

    return NextResponse.json(
      {
        user: {
          id: created.id,
          name: created.name,
          email: created.email,
          role: created.role,
          authority: created.authority,
          departmentId: created.departmentId,
          department: created.department,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(req) {
  try {
    const admin = await requireUser(["admin"]);
    const data = patchInput.parse(await req.json());
    if (String(data.id) === String(admin.id) && data.role !== "admin") {
      throw new Error("Administrators cannot remove their own admin role");
    }
    await connectDb();
    const previous = await User.findById(data.id)
      .select("role authority departmentId department")
      .lean();
    if (!previous) throw new Error("User not found");

    const assignment = await resolveAssignment(data.role, data.authority, data.departmentId);
    const user = await User.findByIdAndUpdate(
      data.id,
      { role: data.role, ...assignment },
      { new: true }
    )
      .select("name email role authority departmentId department")
      .populate("authority", "name")
      .populate("departmentId", "name");

    const wasOfficer = previous.role === "officer";
    const movedOrDemoted =
      wasOfficer &&
      (data.role !== "officer" ||
        String(previous.authority || "") !== String(assignment.authority || "") ||
        String(previous.departmentId || "") !== String(assignment.departmentId || ""));

    if (movedOrDemoted) {
      await Application.updateMany(
        {
          assignedOfficer: user._id,
          status: {
            $in: ["submitted", "assigned", "under_review", "additional_information_required", "draft_ready"],
          },
        },
        { $unset: { assignedOfficer: 1 } }
      );
    }

    await audit(admin.id, "user.role_updated", "User", user._id, {
      previousRole: previous.role,
      role: user.role,
      previousAuthority: previous.authority,
      authority: user.authority?._id || user.authority,
      previousDepartmentId: previous.departmentId,
      departmentId: user.departmentId?._id || user.departmentId,
    });

    return NextResponse.json({ user });
  } catch (error) {
    return errorResponse(error);
  }
}
