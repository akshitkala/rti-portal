/**
 * Lightweight performance & waterfall regression guard.
 * Usage:
 *   npm run build && npm run start
 *   node scripts/perf-guard.mjs
 *
 * Requires `playwright` (or runs the same checks via Playwright MCP) against BASE_URL (default http://localhost:3000).
 */
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const BUDGETS = {
  ttfbMs: 300,
  domInteractiveMs: 600,
  dashboardLoadMs: 1500,
};

function loadEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq === -1) continue;
    const k = t.slice(0, eq).trim();
    const v = t.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!(k in process.env)) process.env[k] = v;
  }
}

loadEnv(path.join(process.cwd(), ".env.local"));
loadEnv(path.join(process.cwd(), ".env"));

async function main() {
  const { chromium } = await import("playwright");
  await mongoose.connect(process.env.MONGODB_URI, { bufferCommands: false });
  const users = mongoose.connection.db.collection("users");
  const citizen = await users.findOne({ role: "citizen" });
  const officer = await users.findOne({ role: "officer" });
  const faa = await users.findOne({ role: "faa" });
  await mongoose.disconnect();

  const sign = (u) =>
    jwt.sign(
      { id: String(u._id), role: u.role, name: u.name, authority: u.authority ? String(u.authority) : undefined, departmentId: u.departmentId ? String(u.departmentId) : undefined, department: u.department },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // 1. Warm public routes
    for (const url of ["/", "/track"]) {
      await page.goto(BASE + url, { waitUntil: "load" });
      const t0 = Date.now();
      await page.goto(BASE + url, { waitUntil: "load" });
      const totalMs = Date.now() - t0;
      const nav = await page.evaluate(() => {
        const n = performance.getEntriesByType("navigation")[0];
        return { ttfb: Math.round(n.responseStart - n.requestStart), domInteractive: Math.round(n.domInteractive - n.startTime) };
      });
      assert.ok(nav.ttfb <= BUDGETS.ttfbMs, `${url} TTFB ${nav.ttfb}ms > ${BUDGETS.ttfbMs}ms`);
      assert.ok(nav.domInteractive <= BUDGETS.domInteractiveMs, `${url} domInteractive ${nav.domInteractive}ms > ${BUDGETS.domInteractiveMs}ms`);
      console.log(`PASS ${url}: TTFB=${nav.ttfb}ms domInteractive=${nav.domInteractive}ms load=${totalMs}ms`);
    }

    // 2. Zero client fetch-after-render waterfalls on preloaded dashboards
    const forbidden = ["/api/applications", "/api/appeals", "/api/notifications", "/api/authorities"];
    for (const [role, user, url] of [
      ["citizen", citizen, "/dashboard/citizen"],
      ["officer", officer, "/dashboard/officer"],
      ["faa", faa, "/dashboard/faa"],
    ]) {
      if (!user) continue;
      await context.clearCookies();
      await context.addCookies([{ name: "rti_session", value: sign(user), domain: "localhost", path: "/", httpOnly: true }]);
      const apiCalls = [];
      const onReq = (req) => {
        const p = req.url().replace(BASE, "").split("?")[0];
        if (forbidden.includes(p)) apiCalls.push(p);
      };
      page.on("request", onReq);
      const t0 = Date.now();
      await page.goto(BASE + url, { waitUntil: "networkidle" });
      const totalMs = Date.now() - t0;
      page.off("request", onReq);

      assert.equal(apiCalls.length, 0, `${role} (${url}) triggered forbidden client fetches: ${apiCalls.join(", ")}`);
      assert.ok(totalMs <= BUDGETS.dashboardLoadMs, `${role} (${url}) load ${totalMs}ms > ${BUDGETS.dashboardLoadMs}ms`);
      console.log(`PASS ${url}: 0 client waterfall fetches, total=${totalMs}ms`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
