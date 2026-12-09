import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { assistCitizenRequest } from "@/lib/ai";
import { errorResponse } from "@/lib/http";

const input = z.object({
  subject: z.string().trim().min(10).max(180),
  body: z.string().trim().min(30).max(12000),
});

export async function POST(req) {
  try {
    await requireUser(["citizen"]);
    const data = input.parse(await req.json());
    try {
      const suggestion = await assistCitizenRequest(data.subject, data.body);
      return NextResponse.json({
        available: suggestion.available,
        advisory: suggestion.advisory,
        rewrite: suggestion.rewrite,
      });
    } catch {
      return NextResponse.json({
        available: false,
        message: "AI assistance is unavailable right now. You can edit and submit your application directly.",
      });
    }
  } catch (e) {
    return errorResponse(e);
  }
}
