import { NextResponse } from "next/server.js";
import { sanitizeError } from "./errors.js";

export function errorResponse(error) {
  const { status, error: message } = sanitizeError(error);
  return NextResponse.json({ error: message }, { status });
}

export const reference = () =>
  `RTI-${new Date().getFullYear()}-${String(Math.floor(100000 + Math.random() * 900000))}`;
