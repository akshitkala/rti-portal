import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDb } from "../lib/db.js";
import { Application, Authority, Department, Notification, User } from "../lib/models.js";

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

function getPassword(envKey, fallbackKey) {
  const value = process.env[envKey] || (fallbackKey && process.env[fallbackKey]) || process.env.SEED_PASSWORD;
  if (!value || value.length < 10) {
    throw new Error(`Missing or too-short (<10 chars) ${envKey} (or SEED_PASSWORD) environment variable.`);
  }
  return value;
}

const AUTHORITIES = [
  {
    code: "fin",
    name: "Ministry of Finance (Simulated)",
    address: "North Block, Central Secretariat, New Delhi 110001",
    subjectTags: ["income tax", "gst", "customs", "banking", "budget"],
    departments: [
      { code: "fin-tax", name: "Direct Taxes & CBDT", description: "Income tax assessments, PAN, and refunds" },
      { code: "fin-gst", name: "GST & Indirect Taxes", description: "GST filings, customs, and excise records" },
      { code: "fin-bank", name: "Banking & Financial Services", description: "Public sector banks and financial inclusion" },
    ],
  },
  {
    code: "edu",
    name: "Ministry of Education (Simulated)",
    address: "Shastri Bhawan, Dr. Rajendra Prasad Road, New Delhi 110001",
    subjectTags: ["universities", "ugc", "scholarships", "schools", "exams"],
    departments: [
      { code: "edu-high", name: "Higher Education & Universities", description: "Central universities, UGC grants, and technical institutes" },
      { code: "edu-school", name: "School Education & Literacy", description: "Kendriya Vidyalayas, CBSE, and mid-day meal records" },
    ],
  },
  {
    code: "hlth",
    name: "Ministry of Health & Family Welfare (Simulated)",
    address: "Nirman Bhawan, Maulana Azad Road, New Delhi 110011",
    subjectTags: ["hospitals", "aiims", "medicines", "public health", "vaccination"],
    departments: [
      { code: "hlth-pub", name: "Public Health & Hospitals", description: "Central government hospitals and public health missions" },
      { code: "hlth-med", name: "Medical Education & AIIMS", description: "Medical colleges, seats, and AIIMS administration" },
      { code: "hlth-drug", name: "Drug Regulation & CDSCO", description: "Drug approvals, clinical trials, and pharmacovigilance" },
    ],
  },
  {
    code: "rth",
    name: "Ministry of Road Transport & Highways (Simulated)",
    address: "Transport Bhawan, 1 Parliament Street, New Delhi 110001",
    subjectTags: ["highways", "nhai", "tolls", "driving license", "vehicles"],
    departments: [
      { code: "rth-nhai", name: "National Highways & Tolls", description: "Highway construction, tenders, and FASTag toll plazas" },
      { code: "rth-veh", name: "Vehicle Registration & Licensing", description: "VAHAN, Sarathi, and road safety standards" },
    ],
  },
  {
    code: "agri",
    name: "Ministry of Agriculture & Farmers Welfare (Simulated)",
    address: "Krishi Bhawan, Dr. Rajendra Prasad Road, New Delhi 110001",
    subjectTags: ["crop insurance", "pmfby", "msp", "fertilizers", "soil health"],
    departments: [
      { code: "agri-ins", name: "Crop Insurance & PMFBY", description: "Pradhan Mantri Fasal Bima Yojana claims and subsidies" },
      { code: "agri-soil", name: "Seeds, Fertilizers & Soil Health", description: "Soil testing labs, seed quality, and fertilizer allocation" },
    ],
  },
];

async function upsertUser({ name, email, mobile, role, authority, departmentId, department, passwordHash }) {
  return User.findOneAndUpdate(
    { email: email.toLowerCase() },
    { $set: { name, email: email.toLowerCase(), mobile, role, authority, departmentId, department, passwordHash } },
    { upsert: true, new: true, runValidators: true }
  );
}

export async function runSeed() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to run seed script in production (NODE_ENV=production).");
  }

  const citizenHash = await bcrypt.hash(getPassword("SEED_CITIZEN_PASSWORD"), 12);
  const officerHash = await bcrypt.hash(getPassword("SEED_OFFICER_PASSWORD"), 12);
  const faaHash = await bcrypt.hash(getPassword("SEED_FAA_PASSWORD", "SEED_OFFICER_PASSWORD"), 12);
  const adminHash = await bcrypt.hash(getPassword("SEED_ADMIN_PASSWORD"), 12);

  await connectDb();

  const citizen = await upsertUser({
    name: "Demo Citizen",
    email: "citizen.demo@rtiportal.local",
    mobile: "9876543210",
    role: "citizen",
    passwordHash: citizenHash,
  });

  const admin = await upsertUser({
    name: "Demo Admin",
    email: "admin.demo@rtiportal.local",
    role: "admin",
    passwordHash: adminHash,
  });

  let deptCount = 0;
  let pioCount = 0;
  let faaCount = 0;
  let sampleTarget = null;

  for (const spec of AUTHORITIES) {
    const auth = await Authority.findOneAndUpdate(
      { name: spec.name },
      { $set: { name: spec.name, address: spec.address, subjectTags: spec.subjectTags, active: true } },
      { upsert: true, new: true }
    );

    await upsertUser({
      name: `FAA (${spec.code.toUpperCase()})`,
      email: `faa.${spec.code}@rtiportal.local`,
      role: "faa",
      authority: auth._id,
      passwordHash: faaHash,
    });
    faaCount += 1;

    for (const d of spec.departments) {
      const dept = await Department.findOneAndUpdate(
        { authority: auth._id, name: d.name },
        { $set: { authority: auth._id, name: d.name, description: d.description, active: true } },
        { upsert: true, new: true }
      );
      deptCount += 1;

      const pio = await upsertUser({
        name: `PIO - ${d.name}`,
        email: `pio.${d.code}@rtiportal.local`,
        role: "officer",
        authority: auth._id,
        departmentId: dept._id,
        department: dept.name,
        passwordHash: officerHash,
      });
      pioCount += 1;

      if (!sampleTarget && spec.code === "agri") {
        sampleTarget = { auth, dept, pio };
      }
    }
  }

  if (sampleTarget) {
    const samples = [
      {
        reference: "RTI-2026-900001",
        applicantName: citizen.name,
        mobile: citizen.mobile,
        subject: "Details of district crop insurance disbursements for 2025",
        description: "Please provide ward-wise crop insurance claim counts and disbursement totals for 2025.",
        body: "Please provide ward-wise crop insurance claim counts and disbursement totals for 2025.",
        category: sampleTarget.dept.name,
        recommendedDepartment: `${sampleTarget.auth.name} — ${sampleTarget.dept.name}`,
        authority: sampleTarget.auth._id,
        departmentId: sampleTarget.dept._id,
        department: sampleTarget.dept.name,
        aiClassification: sampleTarget.dept.name,
        aiConfidence: 0.92,
        aiReason: "Request pertains to crop insurance disbursements.",
        manualDepartmentReview: false,
        status: "assigned",
        citizen: citizen._id,
        assignedOfficer: sampleTarget.pio._id,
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
        category: sampleTarget.dept.name,
        recommendedDepartment: `${sampleTarget.auth.name} — ${sampleTarget.dept.name}`,
        authority: sampleTarget.auth._id,
        departmentId: sampleTarget.dept._id,
        department: sampleTarget.dept.name,
        aiClassification: sampleTarget.dept.name,
        aiConfidence: 0.89,
        aiReason: "Relates to agricultural soil testing labs.",
        manualDepartmentReview: false,
        status: "response_published",
        citizen: citizen._id,
        assignedOfficer: sampleTarget.pio._id,
        ai: {
          summary: "Automatic department classification completed",
          draft: "Preliminary draft: District soil testing labs processed 4,120 samples in 2025 with an average turnaround of 9 working days.",
        },
        officialResponse: {
          body: "In response to your RTI application RTI-2026-900003, district soil testing laboratories processed 4,120 samples during 2025 with an average turnaround time of 9 working days.",
          approvedBy: sampleTarget.pio._id,
          approvedAt: new Date(),
        },
        timeline: [
          { status: "submitted", message: "Application submitted", actor: citizen._id },
          { status: "response_published", message: "Official response approved and issued", actor: sampleTarget.pio._id },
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
  }

  const summary = {
    authorities: AUTHORITIES.length,
    departments: deptCount,
    pios: pioCount,
    faas: faaCount,
    citizen: citizen.email,
    admin: admin.email,
  };
  console.log("Seed complete:", JSON.stringify(summary));
  return summary;
}

const isCli =
  process.argv[1] &&
  path.resolve(process.argv[1]) ===
    path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));

if (isCli) {
  runSeed()
    .catch((err) => {
      console.error("Seed failed:", err.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      await mongoose.disconnect().catch(() => {});
    });
}
