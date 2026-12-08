import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDb } from "@/lib/db";
import { Application, Authority } from "@/lib/models";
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
  name: z.string().trim().min(2).max(160),
  address: z.string().trim().max(300).optional(),
  subjectTags: z.array(z.string().trim().min(1).max(60)).optional(),
});

const patchInput = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).max(160).optional(),
  address: z.string().trim().max(300).optional(),
  subjectTags: z.array(z.string().trim().min(1).max(60)).optional(),
  active: z.boolean().optional(),
});

export async function GET() {
  try {
    await requireUser(["admin"]);
    await connectDb();
    const authorities = await Authority.find().sort({ name: 1 }).limit(100).lean();
    return NextResponse.json({ authorities });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(req) {
  try {
    const admin = await requireUser(["admin"]);
    const data = createInput.parse(await req.json());
    await connectDb();
    const authority = await Authority.create(data);
    await audit(admin.id, "authority.created", "Authority", authority._id, {
      name: authority.name,
    });
    return NextResponse.json({ authority }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(req) {
  try {
    const admin = await requireUser(["admin"]);
    const data = patchInput.parse(await req.json());
    await connectDb();
    const existing = await Authority.findById(data.id);
    if (!existing) throw new Error("Authority not found");

    if (data.active === false && existing.active) {
      const hasOpen = await Application.exists({
        authority: existing._id,
        status: { $in: OPEN_STATUSES },
      });
      if (hasOpen) {
        throw new Error("Cannot deactivate authority while open cases remain");
      }
    }

    const updates = {};
    if (data.name !== undefined) updates.name = data.name;
    if (data.address !== undefined) updates.address = data.address;
    if (data.subjectTags !== undefined) updates.subjectTags = data.subjectTags;
    if (data.active !== undefined) updates.active = data.active;

    const authority = await Authority.findByIdAndUpdate(data.id, updates, { new: true });
    await audit(
      admin.id,
      data.active === false ? "authority.deactivated" : "authority.updated",
      "Authority",
      authority._id,
      updates
    );
    return NextResponse.json({ authority });
  } catch (error) {
    return errorResponse(error);
  }
}
