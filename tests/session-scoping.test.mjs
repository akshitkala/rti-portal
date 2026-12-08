import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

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

const BASE = process.env.TEST_BASE_URL || "http://localhost:3000";

function signUserToken(u) {
  return jwt.sign(
    {
      id: String(u._id),
      role: u.role,
      name: u.name,
      authority: u.authority ? String(u.authority) : undefined,
      departmentId: u.departmentId ? String(u.departmentId) : undefined,
      department: u.department,
    },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );
}

test("server-preloaded dashboard and sessionUser() are strictly scoped per request and per user", async (t) => {
  if (!process.env.TEST_BASE_URL) {
    t.skip("TEST_BASE_URL not set; skipping live-server session scoping check (covered in Playwright E2E)");
    return;
  }
  await mongoose.connect(process.env.MONGODB_URI, { bufferCommands: false });
  const usersCol = mongoose.connection.db.collection("users");
  const userA = await usersCol.findOne({ email: "citizen.demo@rtiportal.local" });
  const userB = await usersCol.findOne({ email: "citizen.test2@rtiportal.local" });
  assert.ok(userA, "Expected citizen.demo@rtiportal.local to exist");
  assert.ok(userB, "Expected citizen.test2@rtiportal.local to exist");

  const tokenA = signUserToken(userA);
  const tokenB = signUserToken(userB);
  await mongoose.disconnect();

  // Consecutive requests: A -> B -> A
  const checkUser = async (token, expectedName, expectedRef, forbiddenRef) => {
    const headers = { Cookie: `rti_session=${token}` };
    const [pageRes, apiRes] = await Promise.all([
      fetch(`${BASE}/dashboard/citizen`, { headers, redirect: "manual" }),
      fetch(`${BASE}/api/applications`, { headers }),
    ]);

    assert.equal(pageRes.status, 200, "Dashboard SSR should return 200");
    const html = await pageRes.text();
    assert.ok(html.includes(expectedName), `Dashboard SSR HTML should include ${expectedName}`);
    assert.ok(html.includes(expectedRef), `Dashboard SSR HTML should include ${expectedRef}`);
    assert.ok(!html.includes(forbiddenRef), `Dashboard SSR HTML must NOT include ${forbiddenRef}`);

    assert.equal(apiRes.status, 200, "/api/applications should return 200");
    const apiJson = await apiRes.json();
    const refs = (apiJson.applications || []).map((a) => a.reference);
    assert.ok(refs.includes(expectedRef), `API should include ${expectedRef}`);
    assert.ok(!refs.includes(forbiddenRef), `API must NOT include ${forbiddenRef}`);
  };

  await checkUser(tokenA, userA.name, "RTI-2026-900001", "RTI-2026-900006");
  await checkUser(tokenB, userB.name, "RTI-2026-900006", "RTI-2026-900001");
  await checkUser(tokenA, userA.name, "RTI-2026-900001", "RTI-2026-900006");
});
