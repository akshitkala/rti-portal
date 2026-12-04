import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { connectDb } from "../lib/db.js";
import { Application, Authority, Department } from "../lib/models.js";

function loadEnvFile(filename) {
  const filePath = path.join(process.cwd(), filename);
  if (!fs.existsSync(filePath)) return;
  for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!(key in process.env)) process.env[key] = val;
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

const normalize = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/\bdepartment\b/g, "")
    .replace(/[^a-z0-9]/g, "");

export async function runMigration({ dryRun = false } = {}) {
  await connectDb();
  await Authority.init();
  const departments = await Department.find().select("name authority active").lean();
  const byNormalizedName = new Map();
  for (const dept of departments) {
    const key = normalize(dept.name);
    if (!key) continue;
    const list = byNormalizedName.get(key) || [];
    list.push(dept);
    byNormalizedName.set(key, list);
  }

  const candidates = await Application.find({
    $or: [
      { authority: { $exists: false } },
      { authority: null },
      { departmentId: { $exists: false } },
      { departmentId: null },
    ],
  }).select("reference department status manualDepartmentReview authority departmentId assignedOfficer");

  let matched = 0;
  let unmatched = 0;

  for (const app of candidates) {
    const key = normalize(app.department);
    const hits = key ? byNormalizedName.get(key) || [] : [];

    if (hits.length === 1) {
      const dept = hits[0];
      matched += 1;
      if (!dryRun) {
        app.authority = dept.authority;
        app.departmentId = dept._id;
        app.department = dept.name;
        await app.save();
      }
      console.log(`[MATCH] ${app.reference}: "${app.department}" -> dept=${dept.name} (dryRun=${dryRun})`);
    } else {
      unmatched += 1;
      if (!dryRun) {
        app.authority = undefined;
        app.departmentId = undefined;
        app.department = undefined;
        app.assignedOfficer = undefined;
        app.manualDepartmentReview = true;
        if (app.status === "assigned") app.status = "submitted";
        await app.save();
      }
      console.log(`[UNMATCHED->MANUAL] ${app.reference}: "${app.department || "(none)"}" (dryRun=${dryRun})`);
    }
  }

  const summary = { dryRun, scanned: candidates.length, matched, unmatched };
  console.log("Migration summary:", JSON.stringify(summary));
  return summary;
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
if (isCli) {
  const dryRun = process.argv.includes("--dry-run");
  runMigration({ dryRun })
    .catch((err) => {
      console.error("Migration failed:", err.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      await mongoose.disconnect().catch(() => {});
    });
}
