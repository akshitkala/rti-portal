import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { RateLimit } from "@/lib/models";

export function clientIp(req) {
  const vercelIp = req.headers.get("x-vercel-forwarded-for");
  if (vercelIp) return vercelIp.split(",").at(-1).trim();
  const realIp = req.headers.get("x-real-ip") || req.headers.get("cf-connecting-ip");
  if (realIp) return realIp.trim();
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",").at(-1).trim();
  return "unknown";
}

export async function checkRateLimit(req, scope, { limit, windowMs }) {
  await connectDb();
  const key = `${scope}:${clientIp(req)}`;
  const now = new Date();
  await RateLimit.deleteOne({ key, resetAt: { $lte: now } });

  let doc;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      doc = await RateLimit.findOneAndUpdate(
        { key },
        {
          $inc: { count: 1 },
          $setOnInsert: { resetAt: new Date(now.getTime() + windowMs) },
        },
        { upsert: true, new: true }
      );
      break;
    } catch (error) {
      if (error?.code !== 11000 || attempt === 1) throw error;
    }
  }

  if (doc.count > limit) {
    const retryAfter = Math.max(1, Math.ceil((doc.resetAt.getTime() - now.getTime()) / 1000));
    return NextResponse.json(
      { error: "Too many attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
    );
  }

  return null;
}
