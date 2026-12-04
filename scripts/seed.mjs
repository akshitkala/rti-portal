import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDb } from "../lib/db.js";
import { Application, Notification, User } from "../lib/models.js";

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

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to run seed script in production (NODE_ENV=production).");
  process.exit(1);
}

function getPassword(envKey) {
  const value = process.env[envKey] || process.env.SEED_PASSWORD;
  if (!value || value.length < 10) {
    throw new Error(`Missing or too-short (<10 chars) ${envKey} (or SEED_PASSWORD) environment variable.`);
  }
  return value;
}

async function upsertUser({ name, email, mobile, role, department, password }) {
  const existing = await User.findOne({ email });
  if (existing) return existing;
  return User.create({
    name,
    email,
    mobile,
    role,
    department,
    passwordHash: await bcrypt.hash(password, 12),
  });
}

async function main() {
  const citizenPassword = getPassword("SEED_CITIZEN_PASSWORD");
  const officerPassword = getPassword("SEED_OFFICER_PASSWORD");
  const adminPassword = getPassword("SEED_ADMIN_PASSWORD");

  await connectDb();

  const citizen = await upsertUser({
    name: "Demo Citizen",
    email: "citizen.demo@rtiportal.local",
    mobile: "9876543210",
    role: "citizen",
    password: citizenPassword,
  });

  const agriOfficer = await upsertUser({
    name: "Demo Agriculture Officer",
    email: "officer.agri@rtiportal.local",
    role: "officer",
    department: "Agriculture Department",
    password: officerPassword,
  });

  await upsertUser({
    name: "Demo Revenue Officer",
    email: "officer.revenue@rtiportal.local",
    role: "officer",
    department: "Revenue Department",
    password: officerPassword,
  });

  const admin = await upsertUser({
    name: "Demo Admin",
    email: "admin.demo@rtiportal.local",
    role: "admin",
    password: adminPassword,
  });

  const samples = [
    {
      reference: "RTI-2026-900001",
      applicantName: citizen.name,
      mobile: citizen.mobile,
      subject: "Details of district crop insurance disbursements for 2025",
      description: "Please provide ward-wise crop insurance claim counts and disbursement totals for 2025.",
      body: "Please provide ward-wise crop insurance claim counts and disbursement totals for 2025.",
      category: "Agriculture Department",
      recommendedDepartment: "Agriculture Department",
      department: "Agriculture Department",
      aiClassification: "Agriculture Department",
      aiConfidence: 0.92,
      aiReason: "Request pertains to crop insurance disbursements.",
      manualDepartmentReview: false,
      status: "assigned",
      citizen: citizen._id,
      assignedOfficer: agriOfficer._id,
      timeline: [
        { status: "submitted", message: "Application submitted", actor: citizen._id },
        { status: "assigned", message: "Application routed to an authorised department officer", actor: citizen._id },
      ],
    },
    {
      reference: "RTI-2026-900002",
      applicantName: citizen.name,
      mobile: citizen.mobile,
      subject: "Clarification on multi-department urban drainage records",
      description: "Seeking records regarding storm-water drain maintenance coordination between agencies.",
      body: "Seeking records regarding storm-water drain maintenance coordination between agencies.",
      recommendedDepartment: "Other / Unclassified",
      aiClassification: "Other / Unclassified",
      aiConfidence: 0.45,
      aiReason: "Spans multiple agencies; requires manual department review.",
      manualDepartmentReview: true,
      status: "submitted",
      citizen: citizen._id,
      timeline: [{ status: "submitted", message: "Application submitted", actor: citizen._id }],
    },
    {
      reference: "RTI-2026-900003",
      applicantName: citizen.name,
      mobile: citizen.mobile,
      subject: "Soil testing laboratory report turnaround times in 2025",
      description: "Requesting average turnaround time and sample volume for district soil testing labs.",
      body: "Requesting average turnaround time and sample volume for district soil testing labs.",
      category: "Agriculture Department",
      recommendedDepartment: "Agriculture Department",
      department: "Agriculture Department",
      aiClassification: "Agriculture Department",
      aiConfidence: 0.89,
      aiReason: "Relates to agricultural soil testing labs.",
      manualDepartmentReview: false,
      status: "response_published",
      citizen: citizen._id,
      assignedOfficer: agriOfficer._id,
      ai: {
        summary: "Automatic department classification completed",
        draft: "Preliminary draft: District soil testing labs processed 4,120 samples in 2025 with an average turnaround of 9 working days.",
      },
      officialResponse: {
        body: "In response to your RTI application RTI-2026-900003, district soil testing laboratories processed 4,120 samples during 2025 with an average turnaround time of 9 working days.",
        approvedBy: agriOfficer._id,
        approvedAt: new Date(),
      },
      timeline: [
        { status: "submitted", message: "Application submitted", actor: citizen._id },
        { status: "response_published", message: "Official response approved and issued", actor: agriOfficer._id },
      ],
    },
  ];

  for (const sample of samples) {
    const existing = await Application.findOne({ reference: sample.reference });
    if (!existing) {
      const created = await Application.create(sample);
      if (sample.status === "response_published") {
        await Notification.create({
          recipient: citizen._id,
          application: created._id,
          title: "Official RTI response available",
          message: `A response has been issued for ${created.reference}.`,
        });
      }
    }
  }

  console.log(`Seed complete: citizen=${citizen.email}, officer=${agriOfficer.email}, admin=${admin.email}`);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => {});
  });
