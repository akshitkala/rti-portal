import fs from "fs";
import path from "path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDb } from "../lib/db.js";
import { Appeal, Application, Authority, Department, Notification, User } from "../lib/models.js";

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

function getPassword(envKey, fallbackKey, localDefault) {
  const uri = process.env.MONGODB_URI || "";
  const isLocalDb = uri.includes("127.0.0.1") || uri.includes("localhost");
  const value =
    process.env[envKey] ||
    (fallbackKey && process.env[fallbackKey]) ||
    process.env.SEED_PASSWORD ||
    (isLocalDb ? localDefault : "");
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

  const citizenPass = getPassword("SEED_CITIZEN_PASSWORD", null, "DemoCitizen!2026");
  const officerPass = getPassword("SEED_OFFICER_PASSWORD", null, "DemoOfficer!2026");
  const faaPass = getPassword("SEED_FAA_PASSWORD", "SEED_OFFICER_PASSWORD", "DemoFaaUser!2026");
  const adminPass = getPassword("SEED_ADMIN_PASSWORD", null, "DemoAdmin!2026");

  const citizenHash = await bcrypt.hash(citizenPass, 12);
  const officerHash = await bcrypt.hash(officerPass, 12);
  const faaHash = await bcrypt.hash(faaPass, 12);
  const adminHash = await bcrypt.hash(adminPass, 12);

  await connectDb();

  const citizen = await upsertUser({
    name: "Demo Citizen",
    email: "citizen.demo@rtiportal.local",
    mobile: "9876543210",
    role: "citizen",
    passwordHash: citizenHash,
  });

  const citizen2 = await upsertUser({
    name: "Test Citizen 2",
    email: "citizen.test2@rtiportal.local",
    mobile: "9876543211",
    role: "citizen",
    passwordHash: citizenHash,
  });

  const citizen3 = await upsertUser({
    name: "Test Citizen 3",
    email: "citizen.test3@rtiportal.local",
    mobile: "9876543212",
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
  const targetsByDeptCode = new Map();
  const faasByAuthCode = new Map();

  for (const spec of AUTHORITIES) {
    const auth = await Authority.findOneAndUpdate(
      { name: spec.name },
      { $set: { name: spec.name, address: spec.address, subjectTags: spec.subjectTags, active: true } },
      { upsert: true, new: true }
    );

    const faa = await upsertUser({
      name: `FAA (${spec.code.toUpperCase()})`,
      email: `faa.${spec.code}@rtiportal.local`,
      role: "faa",
      authority: auth._id,
      passwordHash: faaHash,
    });
    faasByAuthCode.set(spec.code, { auth, faa });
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
      targetsByDeptCode.set(d.code, { auth, dept, pio });
    }
  }

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const agriIns = targetsByDeptCode.get("agri-ins");
  const agriSoil = targetsByDeptCode.get("agri-soil");
  const finTax = targetsByDeptCode.get("fin-tax");
  const finGst = targetsByDeptCode.get("fin-gst");
  const eduHigh = targetsByDeptCode.get("edu-high");
  const eduSchool = targetsByDeptCode.get("edu-school");
  const hlthPub = targetsByDeptCode.get("hlth-pub");
  const hlthMed = targetsByDeptCode.get("hlth-med");
  const hlthDrug = targetsByDeptCode.get("hlth-drug");
  const finBank = targetsByDeptCode.get("fin-bank");
  const rthNhai = targetsByDeptCode.get("rth-nhai");
  const rthVeh = targetsByDeptCode.get("rth-veh");
  const finFaa = faasByAuthCode.get("fin");
  const eduFaa = faasByAuthCode.get("edu");
  const hlthFaa = faasByAuthCode.get("hlth");
  const rthFaa = faasByAuthCode.get("rth");
  const agriFaa = faasByAuthCode.get("agri");

  let seededApps = 0;
  let seededAppeals = 0;

  if (agriIns && finTax && finGst && eduHigh && eduSchool && hlthPub && rthNhai && rthVeh && agriSoil) {
    const samples = [
      {
        reference: "RTI-2026-900001",
        applicantName: citizen.name,
        mobile: citizen.mobile,
        subject: "Details of district crop insurance disbursements for 2025",
        description: "Please provide ward-wise crop insurance claim counts and disbursement totals for 2025.",
        body: "Please provide ward-wise crop insurance claim counts and disbursement totals for 2025.",
        category: agriIns.dept.name,
        recommendedDepartment: `${agriIns.auth.name} — ${agriIns.dept.name}`,
        authority: agriIns.auth._id,
        departmentId: agriIns.dept._id,
        department: agriIns.dept.name,
        aiClassification: agriIns.dept.name,
        aiConfidence: 0.92,
        aiReason: "Request pertains to crop insurance disbursements.",
        manualDepartmentReview: false,
        status: "assigned",
        citizen: citizen._id,
        assignedOfficer: agriIns.pio._id,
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
        category: agriSoil.dept.name,
        recommendedDepartment: `${agriSoil.auth.name} — ${agriSoil.dept.name}`,
        authority: agriSoil.auth._id,
        departmentId: agriSoil.dept._id,
        department: agriSoil.dept.name,
        aiClassification: agriSoil.dept.name,
        aiConfidence: 0.89,
        aiReason: "Relates to agricultural soil testing labs.",
        manualDepartmentReview: false,
        status: "response_published",
        citizen: citizen._id,
        assignedOfficer: agriSoil.pio._id,
        ai: {
          summary: "Automatic department classification completed",
          draft: "Preliminary draft: District soil testing labs processed 4,120 samples in 2025 with an average turnaround of 9 working days.",
        },
        pioDecision: {
          outcome: "full_disclosure",
          supportingFacts: "District soil lab annual register 2025 confirms 4,120 samples processed.",
          reasons: "Information is non-exempt statistical record held by the public authority.",
          decidingOfficerName: agriSoil.pio.name,
          decidingOfficerDesignation: "PIO",
          appealParticulars: `First appeal lies with ${faasByAuthCode.get("agri").faa.name} within 30 days.`,
          decidedBy: agriSoil.pio._id,
          decidedAt: new Date(now - 2 * dayMs),
        },
        officialResponse: {
          body: "In response to your RTI application RTI-2026-900003, district soil testing laboratories processed 4,120 samples during 2025 with an average turnaround time of 9 working days.",
          approvedBy: agriSoil.pio._id,
          approvedAt: new Date(now - 2 * dayMs),
        },
        timeline: [
          { status: "submitted", message: "Application submitted", actor: citizen._id },
          { status: "response_published", message: "Official response approved and issued", actor: agriSoil.pio._id },
        ],
      },
      {
        reference: "RTI-2026-900004",
        applicantName: citizen.name,
        mobile: citizen.mobile,
        subject: "Emergency ICU bed availability and oxygen supply log for March",
        description: "Seeking urgent daily ICU bed availability and emergency oxygen stock records for central hospital.",
        body: "Seeking urgent daily ICU bed availability and emergency oxygen stock records for central hospital.",
        category: hlthPub.dept.name,
        authority: hlthPub.auth._id,
        departmentId: hlthPub.dept._id,
        department: hlthPub.dept.name,
        status: "under_review",
        citizen: citizen._id,
        assignedOfficer: hlthPub.pio._id,
        lifeOrLiberty: {
          requested: true,
          citizenReason: "Required immediately for ongoing emergency medical treatment.",
          decision: "pending",
        },
        timeline: [
          { status: "submitted", message: "Application submitted (Life or Liberty requested — pending PIO decision)", actor: citizen._id },
          { status: "under_review", message: "Application routed to an authorised department officer", actor: hlthPub.pio._id },
        ],
      },
      {
        reference: "RTI-2026-900005",
        applicantName: citizen.name,
        mobile: citizen.mobile,
        subject: "Central university scholarship disbursement status for 2025-26",
        description: "Requesting scheme-wise scholarship release dates and pending count for central universities.",
        body: "Requesting scheme-wise scholarship release dates and pending count for central universities.",
        category: eduHigh.dept.name,
        authority: eduHigh.auth._id,
        departmentId: eduHigh.dept._id,
        department: eduHigh.dept.name,
        status: "assigned",
        citizen: citizen._id,
        assignedOfficer: eduHigh.pio._id,
        bpl: {
          claimed: true,
          cardNumber: "BPL-DL-2025-88412",
          verified: false,
        },
        timeline: [
          { status: "submitted", message: "Application submitted", actor: citizen._id },
          { status: "assigned", message: "Application routed to an authorised department officer", actor: citizen._id },
        ],
      },
      {
        reference: "RTI-2026-900006",
        applicantName: citizen2.name,
        mobile: citizen2.mobile,
        subject: "Certified copies of income tax refund processing guidelines (APIO)",
        description: "Seeking certified copies of internal refund escalation circulars and processing timelines.",
        body: "Seeking certified copies of internal refund escalation circulars and processing timelines.",
        category: finTax.dept.name,
        authority: finTax.auth._id,
        departmentId: finTax.dept._id,
        department: finTax.dept.name,
        status: "additional_information_required",
        citizen: citizen2._id,
        assignedOfficer: finTax.pio._id,
        apioReceived: true,
        apioReceivedAt: new Date(now - 6 * dayMs),
        receivedAt: new Date(now - 6 * dayMs),
        feePauses: [
          {
            amount: 50,
            note: "Photocopying charges for 25 pages at Rs. 2 per page under RTI Rules.",
            noticeAt: new Date(now - 2 * dayMs),
            recordedBy: finTax.pio._id,
          },
        ],
        timeline: [
          { status: "submitted", message: "Application submitted", actor: citizen2._id },
          { status: "assigned", message: "Marked as received via APIO (+5 days added to deadline)", actor: finTax.pio._id },
          { status: "additional_information_required", message: "Additional-fee notice issued for Rs. 50", actor: finTax.pio._id },
        ],
      },
      {
        reference: "RTI-2026-900007",
        applicantName: citizen2.name,
        mobile: citizen2.mobile,
        subject: "GST audit compliance summary for contracted port logistics vendor",
        description: "Requesting non-confidential compliance audit dates and inspection outcomes for port logistics.",
        body: "Requesting non-confidential compliance audit dates and inspection outcomes for port logistics.",
        category: finGst.dept.name,
        authority: finGst.auth._id,
        departmentId: finGst.dept._id,
        department: finGst.dept.name,
        status: "under_review",
        citizen: citizen2._id,
        assignedOfficer: finGst.pio._id,
        receivedAt: new Date(now - 10 * dayMs),
        thirdParty: {
          partyName: "Harbor Logistics Pvt. Ltd. (Simulated)",
          reason: "Audit summary references third-party commercial submissions.",
          notifiedAt: new Date(now - 3 * dayMs),
          receivedByThirdPartyAt: new Date(now - 2 * dayMs),
          responseDueAt: new Date(now + 8 * dayMs),
        },
        timeline: [
          { status: "submitted", message: "Application submitted", actor: citizen2._id },
          { status: "under_review", message: "Section 11 third-party notice issued", actor: finGst.pio._id },
        ],
      },
      {
        reference: "RTI-2026-900008",
        applicantName: citizen2.name,
        mobile: citizen2.mobile,
        subject: "FASTag toll plaza concessionaire maintenance schedule on NH-44",
        description: "Seeking highway maintenance inspection dates and toll plaza lane uptime records for NH-44.",
        body: "Seeking highway maintenance inspection dates and toll plaza lane uptime records for NH-44.",
        category: rthNhai.dept.name,
        authority: rthNhai.auth._id,
        departmentId: rthNhai.dept._id,
        department: rthNhai.dept.name,
        status: "under_review",
        citizen: citizen2._id,
        assignedOfficer: rthNhai.pio._id,
        receivedAt: new Date(now - 5 * dayMs),
        transfer: {
          fromAuthority: finTax.auth._id,
          toAuthority: rthNhai.auth._id,
          toDepartmentId: rthNhai.dept._id,
          reason: "Subject matter pertains to National Highways & Tolls under Section 6(3).",
          transferredBy: finTax.pio._id,
          transferredAt: new Date(now - 4 * dayMs),
          recipientReceivedAt: new Date(now - 3 * dayMs),
        },
        timeline: [
          { status: "submitted", message: "Application submitted", actor: citizen2._id },
          { status: "under_review", message: `Transferred under Section 6(3) to ${rthNhai.auth.name}`, actor: finTax.pio._id },
        ],
      },
      {
        reference: "RTI-2026-900009",
        applicantName: citizen.name,
        mobile: citizen.mobile,
        subject: "Driving license smart-card printing backlog in regional centres",
        description: "Please provide month-wise pending smart-card printing counts and vendor SLA compliance.",
        body: "Please provide month-wise pending smart-card printing counts and vendor SLA compliance.",
        category: rthVeh.dept.name,
        authority: rthVeh.auth._id,
        departmentId: rthVeh.dept._id,
        department: rthVeh.dept.name,
        status: "under_review",
        citizen: citizen._id,
        assignedOfficer: rthVeh.pio._id,
        receivedAt: new Date(now - 35 * dayMs),
        timeline: [
          { status: "submitted", message: "Application submitted", actor: citizen._id, at: new Date(now - 35 * dayMs) },
          { status: "under_review", message: "Application routed to an authorised department officer", actor: rthVeh.pio._id, at: new Date(now - 34 * dayMs) },
        ],
      },
      {
        reference: "RTI-2026-900010",
        applicantName: citizen2.name,
        mobile: citizen2.mobile,
        subject: "CBDT inspection committee minutes with personal identifiers severed",
        description: "Requesting copies of committee review minutes from Q4 2025 with personal details redacted.",
        body: "Requesting copies of committee review minutes from Q4 2025 with personal details redacted.",
        category: finTax.dept.name,
        authority: finTax.auth._id,
        departmentId: finTax.dept._id,
        department: finTax.dept.name,
        status: "response_published",
        citizen: citizen2._id,
        assignedOfficer: finTax.pio._id,
        receivedAt: new Date(now - 18 * dayMs),
        pioDecision: {
          outcome: "partial_disclosure",
          exemptionClauses: ["8(1)(j)"],
          supportingFacts: "Committee minutes exist for Q4 2025; third-party officer names severed.",
          reasons: "Disclosing personal names serves no overriding public interest; policy findings are released.",
          publicInterestAnalysis: "Public interest in transparency is satisfied by releasing policy decisions while severing personal names.",
          severabilityNote: "Names and employee IDs redacted under Section 10; substantive minutes disclosed.",
          decidingOfficerName: finTax.pio.name,
          decidingOfficerDesignation: "PIO",
          appealParticulars: `First appeal lies with ${finFaa.faa.name} within 30 days.`,
          decidedBy: finTax.pio._id,
          decidedAt: new Date(now - 5 * dayMs),
        },
        officialResponse: {
          body: "Partial disclosure under Section 10: substantive Q4 2025 committee findings are provided; personal identifiers are severed under Section 8(1)(j).",
          approvedBy: finTax.pio._id,
          approvedAt: new Date(now - 5 * dayMs),
        },
        timeline: [
          { status: "submitted", message: "Application submitted", actor: citizen2._id, at: new Date(now - 18 * dayMs) },
          { status: "response_published", message: "Official decision (partial disclosure) approved and issued", actor: finTax.pio._id, at: new Date(now - 5 * dayMs) },
        ],
      },
      {
        reference: "RTI-2026-900011",
        applicantName: citizen2.name,
        mobile: citizen2.mobile,
        subject: "Mid-day meal inspection summary for Kendriya Vidyalayas in 2025",
        description: "Seeking annual inspection summary count and hygiene compliance percentages for 2025.",
        body: "Seeking annual inspection summary count and hygiene compliance percentages for 2025.",
        category: eduSchool.dept.name,
        authority: eduSchool.auth._id,
        departmentId: eduSchool.dept._id,
        department: eduSchool.dept.name,
        status: "closed",
        citizen: citizen2._id,
        assignedOfficer: eduSchool.pio._id,
        receivedAt: new Date(now - 25 * dayMs),
        officialResponse: {
          body: "All 48 scheduled inspections were completed in 2025 with 96% compliance recorded.",
          approvedBy: eduSchool.pio._id,
          approvedAt: new Date(now - 10 * dayMs),
        },
        timeline: [
          { status: "submitted", message: "Application submitted", actor: citizen2._id, at: new Date(now - 25 * dayMs) },
          { status: "response_published", message: "Official response approved and issued", actor: eduSchool.pio._id, at: new Date(now - 10 * dayMs) },
          { status: "closed", message: "Application closed", actor: eduSchool.pio._id, at: new Date(now - 8 * dayMs) },
        ],
      },
      {
        reference: "RTI-2026-900012",
        applicantName: citizen3.name,
        mobile: citizen3.mobile,
        subject: "AIIMS New Delhi emergency ward ventilator allocation log",
        description: "Seeking urgent ventilator allocation and availability records for emergency ward.",
        body: "Seeking urgent ventilator allocation and availability records for emergency ward.",
        category: hlthMed.dept.name,
        authority: hlthMed.auth._id,
        departmentId: hlthMed.dept._id,
        department: hlthMed.dept.name,
        status: "under_review",
        citizen: citizen3._id,
        assignedOfficer: hlthMed.pio._id,
        receivedAt: new Date(now - 20 * 60 * 60 * 1000),
        lifeOrLiberty: {
          requested: true,
          citizenReason: "Critical patient care dependency.",
          decision: "approved",
          decisionReason: "Approved 48-hour expedited track under Section 7(1) proviso.",
          decidedBy: hlthMed.pio._id,
          decidedAt: new Date(now - 18 * 60 * 60 * 1000),
        },
        timeline: [
          { status: "submitted", message: "Application submitted (Life or Liberty requested)", actor: citizen3._id, at: new Date(now - 20 * 60 * 60 * 1000) },
          { status: "under_review", message: "48-hour Life or Liberty track approved", actor: hlthMed.pio._id, at: new Date(now - 18 * 60 * 60 * 1000) },
        ],
      },
      {
        reference: "RTI-2026-900013",
        applicantName: citizen.name,
        mobile: citizen.mobile,
        subject: "Public sector bank branch rural ATM uptime report Q1 2026",
        description: "Requesting district-wise ATM uptime percentages and cash-out incident counts.",
        body: "Requesting district-wise ATM uptime percentages and cash-out incident counts.",
        category: finBank.dept.name,
        authority: finBank.auth._id,
        departmentId: finBank.dept._id,
        department: finBank.dept.name,
        status: "draft_ready",
        citizen: citizen._id,
        assignedOfficer: finBank.pio._id,
        receivedAt: new Date(now - 4 * dayMs),
        ai: {
          summary: "Request seeks rural ATM uptime statistics.",
          draft: "Preliminary draft: Rural ATM uptime averaged 94.2% across the reporting district in Q1 2026.",
        },
        timeline: [
          { status: "submitted", message: "Application submitted", actor: citizen._id, at: new Date(now - 4 * dayMs) },
          { status: "draft_ready", message: "AI preliminary draft generated for PIO review", actor: finBank.pio._id, at: new Date(now - 1 * dayMs) },
        ],
      },
      {
        reference: "RTI-2026-900014",
        applicantName: citizen3.name,
        mobile: citizen3.mobile,
        subject: "CDSCO clinical trial adverse event quarterly summary",
        description: "Requesting anonymized summary of clinical trial adverse events reported in 2025.",
        body: "Requesting anonymized summary of clinical trial adverse events reported in 2025.",
        category: hlthDrug.dept.name,
        authority: hlthDrug.auth._id,
        departmentId: hlthDrug.dept._id,
        department: hlthDrug.dept.name,
        status: "response_published",
        citizen: citizen3._id,
        assignedOfficer: hlthDrug.pio._id,
        receivedAt: new Date(now - 22 * dayMs),
        pioDecision: {
          outcome: "refusal",
          exemptionClauses: ["8(1)(d)"],
          supportingFacts: "Requested raw trial dossiers contain proprietary formulation data.",
          reasons: "Commercial confidence exemption under Section 8(1)(d) applies to unredacted trial dossiers.",
          publicInterestAnalysis: "No overriding public interest established beyond published safety bulletins.",
          decidingOfficerName: hlthDrug.pio.name,
          decidingOfficerDesignation: "PIO",
          appealParticulars: `First appeal lies with ${hlthFaa.faa.name} within 30 days.`,
          decidedBy: hlthDrug.pio._id,
          decidedAt: new Date(now - 6 * dayMs),
        },
        officialResponse: {
          body: "Your request is refused under Section 8(1)(d) of the RTI Act, 2005. You may file a first appeal within 30 days.",
          approvedBy: hlthDrug.pio._id,
          approvedAt: new Date(now - 6 * dayMs),
        },
        timeline: [
          { status: "submitted", message: "Application submitted", actor: citizen3._id, at: new Date(now - 22 * dayMs) },
          { status: "response_published", message: "Official decision (refusal under Sec 8(1)(d)) issued", actor: hlthDrug.pio._id, at: new Date(now - 6 * dayMs) },
        ],
      },
      {
        reference: "RTI-2026-900015",
        applicantName: citizen.name,
        mobile: citizen.mobile,
        subject: "UGC research grant utilization certificate status 2025",
        description: "Seeking list of central universities with pending UGC utilization certificates.",
        body: "Seeking list of central universities with pending UGC utilization certificates.",
        category: eduHigh.dept.name,
        authority: eduHigh.auth._id,
        departmentId: eduHigh.dept._id,
        department: eduHigh.dept.name,
        status: "approved",
        citizen: citizen._id,
        assignedOfficer: eduHigh.pio._id,
        receivedAt: new Date(now - 15 * dayMs),
        bpl: { claimed: true, cardNumber: "BPL-UP-2025-11092", verified: true, verifiedBy: eduHigh.pio._id, verifiedAt: new Date(now - 12 * dayMs) },
        officialResponse: {
          body: "Approved record release: 14 central universities submitted utilization certificates in Q4 2025.",
          approvedBy: eduHigh.pio._id,
          approvedAt: new Date(now - 3 * dayMs),
        },
        timeline: [
          { status: "submitted", message: "Application submitted", actor: citizen._id, at: new Date(now - 15 * dayMs) },
          { status: "approved", message: "Response approved for disclosure", actor: eduHigh.pio._id, at: new Date(now - 3 * dayMs) },
        ],
      },
    ];

    const extraSpecs = [
      { ref: "RTI-2026-900016", c: citizen, t: finTax, status: "submitted", daysAgo: 1, manual: true, subj: "Multi-agency GST and customs border checkpoint coordination", body: "Seeking coordination minutes between customs and state tax checkposts." },
      { ref: "RTI-2026-900017", c: citizen2, t: finGst, status: "assigned", daysAgo: 3, subj: "GST e-way bill server downtime log for January 2026", body: "Please provide scheduled and unscheduled e-way bill portal downtime hours." },
      { ref: "RTI-2026-900018", c: citizen3, t: finBank, status: "under_review", daysAgo: 7, subj: "PMJDY zero-balance account closure count in 2025", body: "Requesting state-wise count of dormant Jan Dhan accounts closed in 2025." },
      { ref: "RTI-2026-900019", c: citizen, t: eduSchool, status: "draft_ready", daysAgo: 9, subj: "CBSE board exam evaluation centre grievance count 2025", body: "Seeking total re-evaluation applications received and marks revised in 2025." },
      { ref: "RTI-2026-900020", c: citizen2, t: hlthPub, status: "under_review", daysAgo: 38, subj: "Overdue hospital sanitation contract inspection reports", body: "Requesting monthly sanitation audit scores for central government hospitals." },
      { ref: "RTI-2026-900021", c: citizen3, t: hlthMed, status: "assigned", daysAgo: 2, subj: "AIIMS PG seat allotment vacancy matrix round 3", body: "Seeking specialty-wise vacant PG seats after round 3 counselling." },
      { ref: "RTI-2026-900022", c: citizen, t: rthNhai, status: "under_review", daysAgo: 33, subj: "Overdue NH-48 highway pothole repair work orders", body: "Requesting contractor work orders and penalty notices issued on NH-48." },
      { ref: "RTI-2026-900023", c: citizen2, t: rthVeh, status: "closed", daysAgo: 28, subj: "VAHAN RC dispatch turnaround time summary 2025", body: "Seeking average days taken to dispatch printed RC smart cards in 2025." },
      { ref: "RTI-2026-900024", c: citizen3, t: agriIns, status: "response_published", daysAgo: 19, subj: "PMFBY kharif 2025 claim settlement ratio by district", body: "Requesting district-level PMFBY kharif 2025 claim settlement percentages." },
      { ref: "RTI-2026-900025", c: citizen, t: agriSoil, status: "under_review", daysAgo: 12, subj: "Subsidized urea allocation vs actual dispatch 2025", body: "Seeking state-wise monthly urea allocation and rail rake dispatch figures." },
      { ref: "RTI-2026-900026", c: citizen2, t: eduHigh, status: "additional_information_required", daysAgo: 11, subj: "Certified copies of university NAAC peer team reports", body: "Requesting certified copies of 2025 NAAC peer team assessment reports." },
      { ref: "RTI-2026-900027", c: citizen3, t: finTax, status: "closed", daysAgo: 40, subj: "Income tax appellate tribunal pending case count 2025", body: "Seeking year-end count of pending appeals before ITAT benches." },
      { ref: "RTI-2026-900028", c: citizen, t: hlthDrug, status: "assigned", daysAgo: 5, subj: "CDSCO spurious drug recall notices issued in 2025", body: "Requesting list of batch numbers and manufacturer recall notices in 2025." },
      { ref: "RTI-2026-900029", c: citizen2, t: rthNhai, status: "response_published", daysAgo: 16, subj: "NHAI electronic toll collection revenue summary Q4 2025", body: "Seeking plaza-wise FASTag toll revenue totals for Q4 2025." },
      { ref: "RTI-2026-900030", c: citizen3, t: agriIns, status: "submitted", daysAgo: 0, manual: true, subj: "Unclassified agricultural relief fund coordination query", body: "Seeking records of flood relief coordination across agriculture and revenue." },
      { ref: "RTI-2026-900031", c: citizen, t: finGst, status: "under_review", daysAgo: 14, subj: "GST anti-profiteering complaint disposal timeline 2025", body: "Requesting count of anti-profiteering complaints disposed within 6 months." },
      { ref: "RTI-2026-900032", c: citizen2, t: eduSchool, status: "response_published", daysAgo: 21, subj: "Kendriya Vidyalaya teacher vacancy count by region", body: "Seeking region-wise sanctioned and vacant teaching posts as of Jan 2026." },
      { ref: "RTI-2026-900033", c: citizen, t: finTax, status: "under_review", daysAgo: 4, subj: "CBDT e-filing portal scheduled maintenance windows Q1 2026", body: "Requesting dates and durations of scheduled CBDT e-filing portal maintenance in Q1 2026." },
      { ref: "RTI-2026-900034", c: citizen3, t: rthVeh, status: "assigned", daysAgo: 6, subj: "Sarathi driving license renewal backlog by RTO 2025", body: "Requesting state-wise count of driving license renewal applications pending over 30 days in 2025." },
    ];

    for (const e of extraSpecs) {
      const base = {
        reference: e.ref,
        applicantName: e.c.name,
        mobile: e.c.mobile,
        subject: e.subj,
        description: e.body,
        body: e.body,
        recommendedDepartment: e.manual ? "Other / Unclassified" : `${e.t.auth.name} — ${e.t.dept.name}`,
        aiClassification: e.manual ? "Other / Unclassified" : e.t.dept.name,
        aiConfidence: e.manual ? 0.38 : 0.88,
        aiReason: e.manual ? "Ambiguous multi-agency scope; manual review required." : `Matched ${e.t.dept.name}.`,
        manualDepartmentReview: Boolean(e.manual),
        status: e.status,
        citizen: e.c._id,
        receivedAt: new Date(now - e.daysAgo * dayMs),
        timeline: [{ status: "submitted", message: "Application submitted", actor: e.c._id, at: new Date(now - e.daysAgo * dayMs) }],
      };
      if (!e.manual) {
        base.category = e.t.dept.name;
        base.authority = e.t.auth._id;
        base.departmentId = e.t.dept._id;
        base.department = e.t.dept.name;
        base.assignedOfficer = e.t.pio._id;
      }
      if (e.status === "draft_ready") {
        base.ai = { summary: "AI summary generated", draft: `Preliminary draft for ${e.ref}: ${e.subj}` };
      }
      if (e.status === "response_published" || e.status === "closed") {
        base.officialResponse = {
          body: `Official response for ${e.ref}: Requested non-exempt records have been compiled and provided.`,
          approvedBy: e.t.pio._id,
          approvedAt: new Date(now - Math.max(1, e.daysAgo - 5) * dayMs),
        };
      }
      if (e.status === "additional_information_required") {
        base.feePauses = [{ amount: 30, note: "Copying fee for 15 pages.", noticeAt: new Date(now - 2 * dayMs), recordedBy: e.t.pio._id }];
      }
      samples.push(base);
    }

    for (const sample of samples) {
      let appDoc = await Application.findOne({ reference: sample.reference });
      if (!appDoc) {
        appDoc = await Application.create(sample);
        seededApps += 1;
        if (sample.status === "response_published") {
          await Notification.create({
            recipient: sample.citizen,
            application: appDoc._id,
            title: "Official RTI response available",
            message: `A response has been issued for ${appDoc.reference}.`,
          });
        }
      }

      if (sample.reference === "RTI-2026-900010" && finFaa) {
        const existingAppeal = await Appeal.findOne({ reference: "APP-2026-900001" });
        if (!existingAppeal) {
          await Appeal.create({
            reference: "APP-2026-900001",
            application: appDoc._id,
            citizen: citizen2._id,
            authority: finFaa.auth._id,
            assignedFaa: finFaa.faa._id,
            grounds: "Seeking review of Section 8(1)(j) redactions applied to committee designations.",
            status: "under_review",
            filedAt: new Date(now - 2 * dayMs),
            timeline: [
              { status: "filed", message: "First appeal filed under Section 19(1)", actor: citizen2._id, at: new Date(now - 2 * dayMs) },
              { status: "under_review", message: "Appeal routed to authority First Appellate Authority", actor: finFaa.faa._id, at: new Date(now - 1 * dayMs) },
            ],
          });
          seededAppeals += 1;
        }
      }
      if (sample.reference === "RTI-2026-900014" && hlthFaa) {
        const existing = await Appeal.findOne({ reference: "APP-2026-900002" });
        if (!existing) {
          await Appeal.create({
            reference: "APP-2026-900002",
            application: appDoc._id,
            citizen: citizen3._id,
            authority: hlthFaa.auth._id,
            assignedFaa: hlthFaa.faa._id,
            grounds: "Challenging Section 8(1)(d) refusal; anonymized safety statistics are severable under Section 10.",
            status: "filed",
            filedAt: new Date(now - 1 * dayMs),
            timeline: [{ status: "filed", message: "First appeal filed under Section 19(1)", actor: citizen3._id, at: new Date(now - 1 * dayMs) }],
          });
          seededAppeals += 1;
        }
      }
      if (sample.reference === "RTI-2026-900024" && agriFaa) {
        const existing = await Appeal.findOne({ reference: "APP-2026-900003" });
        if (!existing) {
          await Appeal.create({
            reference: "APP-2026-900003",
            application: appDoc._id,
            citizen: citizen3._id,
            authority: agriFaa.auth._id,
            assignedFaa: agriFaa.faa._id,
            grounds: "Delayed filing due to hospitalization; requesting condonation of delay.",
            status: "late_pending_admission",
            filedAt: new Date(now - 2 * dayMs),
            lateFiling: { isLate: true, citizenCause: "Medical emergency prevented timely filing within 30 days.", admitted: false },
            timeline: [{ status: "late_pending_admission", message: "Late appeal filed; pending FAA admission", actor: citizen3._id, at: new Date(now - 2 * dayMs) }],
          });
          seededAppeals += 1;
        }
      }
      if (sample.reference === "RTI-2026-900029" && rthFaa) {
        const existing = await Appeal.findOne({ reference: "APP-2026-900004" });
        if (!existing) {
          await Appeal.create({
            reference: "APP-2026-900004",
            application: appDoc._id,
            citizen: citizen2._id,
            authority: rthFaa.auth._id,
            assignedFaa: rthFaa.faa._id,
            grounds: "Toll plaza monthly split was omitted from summary.",
            status: "decided",
            filedAt: new Date(now - 12 * dayMs),
            decision: {
              outcome: "modified",
              orderText: "PIO directed to furnish plaza-wise monthly breakdown within 10 working days.",
              decidedBy: rthFaa.faa._id,
              decidedAt: new Date(now - 3 * dayMs),
            },
            timeline: [
              { status: "filed", message: "First appeal filed", actor: citizen2._id, at: new Date(now - 12 * dayMs) },
              { status: "decided", message: "FAA issued appellate order (modified)", actor: rthFaa.faa._id, at: new Date(now - 3 * dayMs) },
            ],
          });
          seededAppeals += 1;
        }
      }
      if (sample.reference === "RTI-2026-900032" && eduFaa) {
        const existing = await Appeal.findOne({ reference: "APP-2026-900005" });
        if (!existing) {
          await Appeal.create({
            reference: "APP-2026-900005",
            application: appDoc._id,
            citizen: citizen2._id,
            authority: eduFaa.auth._id,
            assignedFaa: eduFaa.faa._id,
            grounds: "Appeal filed after 60 days without supporting cause.",
            status: "rejected_late",
            filedAt: new Date(now - 8 * dayMs),
            lateFiling: { isLate: true, citizenCause: "Oversight", admitted: false, admissionReason: "No sufficient cause shown under Section 19(1).", admittedBy: eduFaa.faa._id, admittedAt: new Date(now - 5 * dayMs) },
            timeline: [
              { status: "late_pending_admission", message: "Late appeal filed", actor: citizen2._id, at: new Date(now - 8 * dayMs) },
              { status: "rejected_late", message: "Late appeal not admitted", actor: eduFaa.faa._id, at: new Date(now - 5 * dayMs) },
            ],
          });
          seededAppeals += 1;
        }
      }
    }
  }

  if (process.env.WRITE_TEST_ACCOUNTS !== "0") {
    const accountsDoc = [
      "# Synthetic Test Accounts (Local / Non-Production Only)",
      "",
      "Generated by `scripts/seed.mjs`. This file is gitignored. Never use these credentials in production.",
      "",
      "## Citizens",
      `- Demo Citizen: \`citizen.demo@rtiportal.local\` / \`${citizenPass}\``,
      `- Test Citizen 2: \`citizen.test2@rtiportal.local\` / \`${citizenPass}\``,
      `- Test Citizen 3: \`citizen.test3@rtiportal.local\` / \`${citizenPass}\``,
      "",
      "## Admin",
      `- Demo Admin: \`admin.demo@rtiportal.local\` / \`${adminPass}\``,
      "",
      "## PIO / Officers (sample across departments)",
      `- Finance (Direct Taxes & CBDT): \`pio.fin-tax@rtiportal.local\` / \`${officerPass}\``,
      `- Finance (GST & Indirect Taxes): \`pio.fin-gst@rtiportal.local\` / \`${officerPass}\``,
      `- Education (Higher Education): \`pio.edu-high@rtiportal.local\` / \`${officerPass}\``,
      `- Health (Public Health & Hospitals): \`pio.hlth-pub@rtiportal.local\` / \`${officerPass}\``,
      `- Road Transport (National Highways & Tolls): \`pio.rth-nhai@rtiportal.local\` / \`${officerPass}\``,
      `- Agriculture (Crop Insurance & PMFBY): \`pio.agri-ins@rtiportal.local\` / \`${officerPass}\``,
      "",
      "## First Appellate Authorities (FAA)",
      `- Finance FAA: \`faa.fin@rtiportal.local\` / \`${faaPass}\``,
      `- Education FAA: \`faa.edu@rtiportal.local\` / \`${faaPass}\``,
      `- Health FAA: \`faa.hlth@rtiportal.local\` / \`${faaPass}\``,
      `- Road Transport FAA: \`faa.rth@rtiportal.local\` / \`${faaPass}\``,
      `- Agriculture FAA: \`faa.agri@rtiportal.local\` / \`${faaPass}\``,
      "",
    ].join("\n");
    fs.writeFileSync(path.join(process.cwd(), "TEST_ACCOUNTS.md"), accountsDoc, "utf8");
  }

  const summary = {
    authorities: AUTHORITIES.length,
    departments: deptCount,
    pios: pioCount,
    faas: faaCount,
    citizens: [
      { id: String(citizen._id), email: citizen.email },
      { id: String(citizen2._id), email: citizen2.email },
      { id: String(citizen3._id), email: citizen3.email },
    ],
    admin: { id: String(admin._id), email: admin.email },
    seededApplications: seededApps,
    seededAppeals,
  };
  console.log("Seed complete:", JSON.stringify(summary));
  return summary;
}

const isCli =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isCli) {
  runSeed()
    .catch((err) => {
      console.error("Seed failed:", err.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      await mongoose.disconnect().catch(() => {});
      process.exit(process.exitCode || 0);
    });
}
