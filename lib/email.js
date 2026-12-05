const RESEND_API_URL = "https://api.resend.com/emails";

export function getEmailConfig(env = process.env) {
  const apiKey = String(env?.RESEND_API_KEY || "").trim();
  const from = String(env?.EMAIL_FROM || "").trim();
  const appUrl = String(env?.NEXT_PUBLIC_APP_URL || env?.APP_URL || "").trim();
  if (!apiKey || !from || !appUrl) return null;
  const parsed = new URL(appUrl);
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("APP_URL must use http or https");
  }
  return { apiKey, from, appUrl: parsed.origin };
}

export function isEmailConfigured(env = process.env) {
  return Boolean(getEmailConfig(env));
}

export function buildSignInUrl(appUrl) {
  return new URL("/login", appUrl).toString();
}

export function normalizeRecipientRecords(recipients) {
  const seen = new Set();
  const result = [];
  for (const candidate of recipients || []) {
    const raw = typeof candidate === "string" ? candidate : candidate?.email;
    const email = String(raw || "").trim().toLowerCase();
    if (!email || !email.includes("@") || seen.has(email)) continue;
    seen.add(email);
    result.push({
      email,
      id: String(typeof candidate === "string" ? email : candidate?.id || email),
    });
  }
  return result;
}

export function normalizeRecipients(recipients) {
  return normalizeRecipientRecords(recipients).map((recipient) => recipient.email);
}

export function buildDeadlineEmailPayload({ app, state, title, recipients, from, appUrl }) {
  const dueDate = state?.dueAt ? new Date(state.dueAt).toISOString() : "Date unavailable";
  const stage = state?.alertStage || title || "Deadline reminder";
  const signInUrl = buildSignInUrl(appUrl);

  const lines = [
    `RTI reference: ${app.reference}`,
    `Deadline stage: ${stage}`,
    `Deadline date (UTC): ${dueDate}`,
    `Sign in to view your application: ${signInUrl}`,
  ];

  return {
    from: String(from || "").trim(),
    to: normalizeRecipients(recipients),
    subject: `[${app.reference}] ${title}`,
    text: lines.join("\n"),
  };
}

export async function sendResendEmail(payload, { apiKey, fetchImpl = fetch, idempotencyKey } = {}) {
  const key = String(apiKey || "").trim();
  if (!key) {
    throw new Error("RESEND_API_KEY is not configured");
  }
  if (!payload?.from?.trim()) {
    throw new Error("EMAIL_FROM is not configured");
  }
  if (!Array.isArray(payload.to) || payload.to.length === 0) {
    return { skipped: true, reason: "no_recipients" };
  }

  const res = await fetchImpl(RESEND_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: JSON.stringify({
      from: payload.from,
      to: payload.to,
      subject: payload.subject,
      text: payload.text,
    }),
  });

  if (!res.ok) {
    throw new Error(`Resend API error (${res.status})`);
  }

  return res.json().catch(() => ({ ok: true }));
}

export function createDeadlineEmailSender({ env = process.env, fetchImpl = fetch, resolveRecipients } = {}) {
  const config = getEmailConfig(env);
  if (!config) return null;

  return async ({ app, state, title }) => {
    const recipients = normalizeRecipientRecords(
      resolveRecipients ? await resolveRecipients({ app, state }) : []
    );
    if (recipients.length === 0) {
      return { sent: false, skipped: true, reason: "no_recipients" };
    }
    for (const recipient of recipients) {
      const payload = buildDeadlineEmailPayload({ app, state, title, recipients: [recipient], from: config.from, appUrl: config.appUrl });
      const dueDate = state?.dueAt ? new Date(state.dueAt).toISOString() : "none";
      const idempotencyKey = ["deadline-alert", app._id, state?.alertStage || "reminder", dueDate, recipient.id].join("/");
      await sendResendEmail(payload, { apiKey: config.apiKey, fetchImpl, idempotencyKey });
    }
    return { sent: recipients.length };
  };
}
