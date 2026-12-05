import { pathToFileURL } from "node:url";

export async function triggerDeadlineCheck({ env = process.env, fetchImpl = fetch } = {}) {
  const rawUrl = String(env.APP_URL || env.NEXT_PUBLIC_APP_URL || "").trim().replace(/\/+$/, "");
  const cronSecret = String(env.CRON_SECRET || "").trim();

  if (!rawUrl) {
    throw new Error("APP_URL (or NEXT_PUBLIC_APP_URL) is required");
  }
  if (!cronSecret) {
    throw new Error("CRON_SECRET is required");
  }

  const parsedUrl = new URL(rawUrl);
  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    throw new Error("APP_URL must use http or https");
  }
  const endpoint = new URL("/api/admin/deadlines/check", parsedUrl);
  const res = await fetchImpl(endpoint.toString(), {
    method: "POST",
    headers: {
      "x-cron-secret": cronSecret,
    },
  });

  if (!res.ok) {
    throw new Error(`Deadline check failed (${res.status})`);
  }

  return res.json();
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  triggerDeadlineCheck()
    .then((summary) => {
      console.log(
        JSON.stringify({
          ok: true,
          checked: summary.checked ?? 0,
          sent: summary.sent ?? 0,
          skippedDuplicate: summary.skippedDuplicate ?? 0,
          failed: summary.failed ?? 0,
          emailStatus: summary.emailStatus ?? "unknown",
        })
      );
    })
    .catch((err) => {
      console.error(err?.message || "Deadline check failed");
      process.exitCode = 1;
    });
}
