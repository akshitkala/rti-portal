import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { connectDb } from "../lib/db.js";
import { Appeal, Application, AuditLog, Authority, Department, Notification, User } from "../lib/models.js";
import { canManageApplication, applicationScopeQuery } from "../lib/permissions.js";
import { canViewAppeal } from "../lib/appeals.js";
import { runSeed } from "../scripts/seed.mjs";

const uri = process.env.MONGODB_URI || "";
const isLocalTestDb = uri.includes("127.0.0.1") || uri.includes("localhost");

test("DB-backed integration: idempotent seed, 30+ applications, roles, and scoping", async (t) => {
  if (!isLocalTestDb) {
    t.skip("Skipping DB integration test without local test MONGODB_URI (use `npm run test:db`)");
    return;
  }

  await connectDb();

  // Verify idempotency: running seed twice must not duplicate records
  const first = await runSeed();
  const second = await runSeed();
  assert.equal(second.seededApplications, 0, "Second seed run should be idempotent");
  assert.equal(second.seededAppeals, 0, "Second seed run should not duplicate appeals");
  assert.ok(first.citizens.length >= 3, "Expected at least 3 citizens");
  assert.ok(first.pios >= 3, "Expected at least 3 PIOs");
  assert.ok(first.faas >= 1, "Expected at least 1 FAA");

  const [userCount, appCount, appealCount, authCount, deptCount] = await Promise.all([
    User.countDocuments(),
    Application.countDocuments(),
    Appeal.countDocuments(),
    Authority.countDocuments(),
    Department.countDocuments(),
  ]);

  assert.ok(appCount >= 30, `Expected >= 30 seeded applications, got ${appCount}`);
  assert.ok(appealCount >= 5, `Expected >= 5 seeded appeals, got ${appealCount}`);
  assert.ok(authCount >= 5, `Expected >= 5 authorities, got ${authCount}`);
  assert.ok(deptCount >= 10, `Expected >= 10 departments, got ${deptCount}`);
  assert.ok(userCount >= 10, `Expected >= 10 users, got ${userCount}`);

  // Verify every status is represented
  const statuses = await Application.distinct("status");
  for (const s of [
    "submitted",
    "assigned",
    "under_review",
    "additional_information_required",
    "draft_ready",
    "response_published",
    "approved",
    "closed",
  ]) {
    assert.ok(statuses.includes(s), `Expected status ${s} in seeded applications`);
  }

  // Verify life-or-liberty and BPL cases exist
  const lolApp = await Application.findOne({ "lifeOrLiberty.requested": true, "lifeOrLiberty.decision": "approved" }).lean();
  assert.ok(lolApp, "Expected an approved 48-hour life-or-liberty application");
  const bplApp = await Application.findOne({ "bpl.claimed": true }).lean();
  assert.ok(bplApp, "Expected a BPL fee-exempt application");

  // Verify citizen and officer scoping
  const citizen1 = await User.findOne({ email: "citizen1@rti.local" }).lean();
  const citizen2 = await User.findOne({ email: "citizen2@rti.local" }).lean();
  const finPio = await User.findOne({ email: "officer1@rti.local" }).lean();
  const eduPio = await User.findOne({ email: "officer2@rti.local" }).lean();
  const finFaa = await User.findOne({ email: "faa.fin@rtiportal.local" }).lean();

  const c1Query = applicationScopeQuery({ id: String(citizen1._id), role: "citizen" });
  const c1Apps = await Application.find(c1Query).lean();
  assert.ok(c1Apps.length > 0 && c1Apps.every((a) => String(a.citizen) === String(citizen1._id)));

  const finApp = await Application.findOne({ reference: "RTI-2026-900010" }).lean();
  assert.ok(
    canManageApplication(
      { id: String(finPio._id), role: "officer", authority: String(finPio.authority), departmentId: String(finPio.departmentId) },
      finApp
    ),
    "Finance PIO should manage Finance application"
  );
  assert.equal(
    canManageApplication(
      { id: String(eduPio._id), role: "officer", authority: String(eduPio.authority), departmentId: String(eduPio.departmentId) },
      finApp
    ),
    false,
    "Education PIO must NOT manage Finance application"
  );

  const finAppeal = await Appeal.findOne({ reference: "APP-2026-900001" }).lean();
  assert.ok(
    canViewAppeal({ id: String(finFaa._id), role: "faa", authority: String(finFaa.authority) }, finAppeal),
    "Finance FAA should view Finance appeal"
  );
  assert.equal(
    canViewAppeal({ id: String(citizen1._id), role: "citizen" }, finAppeal),
    false,
    "Citizen 1 must NOT view Citizen 2's appeal"
  );

  // Verify AuditLog and Notification writes work cleanly
  const log = await AuditLog.create({
    actor: citizen1._id,
    action: "test.db_integration",
    entityType: "Application",
    entityId: lolApp._id,
  });
  assert.ok(log._id);
  const notifCount = await Notification.countDocuments();
  assert.ok(notifCount >= 1);

  const refreshApp = await Application.findOne({ reference: "RTI-2026-900001" });
  const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: "rti_files" });
  const uploadedFileId = await new Promise((resolve, reject) => {
    const stream = bucket.openUploadStream("citizen-upload.pdf", { metadata: { seeded: false } });
    stream.once("error", reject);
    stream.once("finish", () => resolve(stream.id));
    stream.end(Buffer.from("citizen upload"));
  });
  refreshApp.documents.push({
    originalName: "citizen-upload.pdf",
    gridfsId: uploadedFileId,
    source: "citizen",
    uploadedBy: refreshApp.citizen,
  });
  await refreshApp.save();

  const previousSeedRefresh = process.env.SEED_REFRESH;
  process.env.SEED_REFRESH = "1";
  try {
    await runSeed();
  } finally {
    if (previousSeedRefresh === undefined) delete process.env.SEED_REFRESH;
    else process.env.SEED_REFRESH = previousSeedRefresh;
  }

  const refreshedApp = await Application.findOne({ reference: "RTI-2026-900001" }).lean();
  assert.ok(
    refreshedApp.documents.some((doc) => String(doc.gridfsId) === String(uploadedFileId)),
    "Seed refresh must preserve citizen-uploaded documents"
  );
  const [preservedFile] = await bucket.find({ _id: uploadedFileId }).limit(1).toArray();
  assert.ok(preservedFile, "Seed refresh must preserve the citizen file in GridFS");

  await mongoose.disconnect().catch(() => {});
  await mongoose.connection.close().catch(() => {});
  if (global.mongooseCache) {
    global.mongooseCache.conn = null;
    global.mongooseCache.promise = null;
  }
});

test.after(() => {
  setTimeout(() => process.exit(0), 50).unref();
});
