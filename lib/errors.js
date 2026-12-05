function formatZodIssue(issue) {
  if (!issue) return "Invalid input";
  const field = Array.isArray(issue.path) && issue.path.length > 0 ? `${issue.path.join(".")}: ` : "";
  return `${field}${issue.message || "Invalid value"}`;
}

export function sanitizeError(error) {
  if (!error) {
    return { status: 500, error: "Unexpected error" };
  }

  if (error.name === "ZodError" && Array.isArray(error.issues)) {
    return { status: 400, error: formatZodIssue(error.issues[0]) };
  }

  if (error.name === "CastError") {
    return { status: 400, error: "Invalid record identifier" };
  }

  if (error.name === "ValidationError") {
    return { status: 400, error: "Invalid record data" };
  }

  if (error.code === 11000) {
    return { status: 409, error: "A record with that value already exists" };
  }

  if (
    error.name?.startsWith("Mongo") ||
    error.name?.startsWith("Mongoose") ||
    ["ECONNREFUSED", "ETIMEDOUT", "ECONNRESET"].includes(error.code)
  ) {
    return { status: 503, error: "Service temporarily unavailable. Please try again." };
  }

  if (
    error.name === "APIError" ||
    error.name === "BadRequestError" ||
    error.name === "AuthenticationError" ||
    error.name === "PermissionDeniedError" ||
    error.name === "RateLimitError" ||
    error.name === "InternalServerError" ||
    error.name === "APIConnectionError" ||
    error.name === "APITimeoutError" ||
    (typeof error.status === "number" && error.headers != null)
  ) {
    return { status: 500, error: "Something went wrong. Please try again." };
  }

  if (error.name === "SyntaxError" && String(error.message || "").includes("JSON")) {
    return { status: 400, error: "Invalid JSON request body" };
  }

  const message = error instanceof Error ? error.message : "Unexpected error";
  if (
    /JWT_SECRET|MONGODB_URI|OPENROUTER_API_KEY|RESEND_API_KEY|CRON_SECRET|is not configured/i.test(
      message
    )
  ) {
    return { status: 500, error: "Something went wrong. Please try again." };
  }

  // Application validation paths throw plain Errors with user-safe messages.
  // Unknown errors may contain driver/provider internals, so do not expose them.
  if (error.name !== "Error") {
    return { status: 500, error: "Something went wrong. Please try again." };
  }

  const status =
    message === "UNAUTHORIZED"
      ? 401
      : message === "FORBIDDEN"
        ? 403
        : message.includes("not found")
          ? 404
          : 400;

  return { status, error: message };
}
