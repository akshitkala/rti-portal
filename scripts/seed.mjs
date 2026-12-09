import fs from "fs";
import path from "path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import PDFDocument from "pdfkit";
import { connectDb } from "../lib/db.js";
import { Appeal, Application, Authority, Department, Notification, User } from "../lib/models.js";

const SEED_LATIN_FONT = path.join(process.cwd(), "lib", "fonts", "NotoSans-Regular.ttf");

function buildSeedPdfBuffer({ title, reference, department, roleLabel, authorName, bodyText }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 54,
      info: { Title: `${title} (${reference})` },
    });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    if (fs.existsSync(SEED_LATIN_FONT)) {
      doc.font(SEED_LATIN_FONT);
    }

    doc.fontSize(15).text(title, { align: "left" });
    doc.moveDown(0.35);
    doc.fontSize(10).text(`RTI Reference: ${reference}`);
    if (department) doc.text(`Department / Public Authority: ${department}`);
    if (authorName) doc.text(`${roleLabel || "Submitted By"}: ${authorName}`);
    doc.text(`Document Type: Simulated RTI Portal Demo Record`);
    doc.moveDown(0.6);

    doc.moveTo(54, doc.y).lineTo(541, doc.y).strokeColor("#cccccc").stroke();
    doc.moveDown(0.8);

    doc.fontSize(11);
    for (const para of String(bodyText || "").split(/\r?\n/)) {
      if (para.trim() === "") {
        doc.moveDown(0.45);
      } else {
        doc.text(para, { lineGap: 3 });
      }
    }

    doc.end();
  });
}

async function uploadSeedPdf(
  bucket,
  { filename, title, reference, department, roleLabel, authorName, bodyText, source, uploadedBy, uploadedAt, includeInReply }
) {
  const buffer = await buildSeedPdfBuffer({ title, reference, department, roleLabel, authorName, bodyText });
  const gridfsId = await new Promise((resolve, reject) => {
    const stream = bucket.openUploadStream(filename, {
      contentType: "application/pdf",
      metadata: { reference, source, seeded: true },
    });
    stream.on("error", reject);
    stream.on("finish", () => resolve(stream.id));
    stream.end(buffer);
  });

  return {
    originalName: filename,
    gridfsId,
    mimeType: "application/pdf",
    size: buffer.length,
    source,
    uploadedBy,
    uploadedAt: uploadedAt || new Date(),
    includeInReply: Boolean(includeInReply),
    extractedText: `${title}\n${bodyText}`.slice(0, 20000),
  };
}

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

function buildLongOfficialResponse({
  ref,
  subject,
  department,
  authorityName,
  pioName,
  faaName,
  outcome = "full_disclosure",
  points = [],
  legalNote = "",
  annexureName = "",
}) {
  const heading =
    outcome === "refusal"
      ? "ORDER OF REFUSAL / DISPOSAL UNDER SECTION 7(1) READ WITH SECTION 8 OF THE RTI ACT, 2005"
      : outcome === "partial_disclosure"
      ? "OFFICIAL PARTIAL DISCLOSURE ORDER UNDER SECTION 7(1) READ WITH SECTION 10 OF THE RTI ACT, 2005"
      : "OFFICIAL INFORMATION DISCLOSURE UNDER SECTION 7(1) OF THE RIGHT TO INFORMATION ACT, 2005";

  const numberedPoints = points
    .map((p, idx) => `${idx + 1}. ${p}`)
    .join("\n\n");

  return [
    heading,
    "",
    `Reference Number: ${ref}`,
    `Public Authority: ${authorityName || "Central Public Authority (Simulated)"}`,
    `Department / Division: ${department || "Public Information Cell"}`,
    `Subject: ${subject}`,
    "",
    "Dear Applicant,",
    "",
    `With reference to your Right to Information application bearing reference ${ref} concerning "${subject}", the records maintained by ${department || "this office"} have been examined in detail under the provisions of the Right to Information Act, 2005. The point-wise information compiled from official registers, verified MIS extracts, and departmental files is furnished below:`,
    "",
    numberedPoints,
    "",
    legalNote ||
      "All figures and record extracts furnished above are derived from verified departmental registers maintained in the ordinary course of public administration. No personal third-party identifiers exempt under Section 8(1)(j) have been disclosed.",
    "",
    annexureName
      ? `Enclosed Downloadable Annexure: "${annexureName}" has been attached to this official response for your reference and download from the portal.`
      : "Certified supporting extracts have been placed on record in the portal.",
    "",
    `Statutory Appeal Particulars (Section 19(1)): If you are aggrieved by this decision or seek further review, you may prefer a First Appeal within thirty (30) days from the date of receipt of this communication before the First Appellate Authority (${faaName || "First Appellate Authority"}) through the RTI Portal.`,
    "",
    "Yours faithfully,",
    `${pioName || "Public Information Officer"}`,
    `Central Public Information Officer (PIO)`,
    `${department || ""}`,
  ].join("\n");
}

function buildDocsForSample(sample, { citizenName, pioName, authorityName }) {
  const ref = sample.reference;
  const deptLabel = sample.department || "General / Unclassified";
  const docs = [];

  // 1. Citizen-side downloadable document (present on all applications)
  const isBpl = Boolean(sample.bpl?.claimed);
  const citizenFilename = isBpl
    ? `BPL_Fee_Exemption_Certificate_${ref}.pdf`
    : `Citizen_Application_Annexure_${ref}.pdf`;
  const citizenTitle = isBpl
    ? "BPL Card & Fee Exemption Supporting Document"
    : "Citizen Supporting Statement & Record Request Annexure";
  const citizenBody = isBpl
    ? [
        `Applicant Name: ${sample.applicantName || citizenName}`,
        `BPL Card Number: ${sample.bpl.cardNumber || "BPL-VERIFIED-2025"}`,
        "",
        `Subject of RTI Request: ${sample.subject}`,
        "",
        "Declaration: I hereby submit a copy of my Below Poverty Line (BPL) ration/entitlement card in support of fee exemption under Section 7(5) of the Right to Information Act, 2005.",
        "",
        `Detailed Query Context: ${sample.description || sample.body}`,
      ].join("\n")
    : [
        `Applicant Name: ${sample.applicantName || citizenName}`,
        `Contact Mobile: ${sample.mobile || "N/A"}`,
        "",
        `Subject of RTI Request: ${sample.subject}`,
        "",
        "1. Background & Specific Records Sought:",
        sample.description || sample.body,
        "",
        "2. Period & Scope Requested:",
        "Calendar / Financial Year 2025-2026 departmental registers, inspection logs, and compliance summaries maintained by the public authority.",
        "",
        "3. Preferred Format:",
        "Certified electronic PDF extracts via the RTI Portal.",
      ].join("\n");

  docs.push({
    filename: citizenFilename,
    title: citizenTitle,
    reference: ref,
    department: deptLabel,
    roleLabel: "Applicant",
    authorName: sample.applicantName || citizenName,
    bodyText: citizenBody,
    source: "citizen",
    uploadedBy: sample.citizen,
    uploadedAt: sample.receivedAt || new Date(),
    includeInReply: false,
  });

  // 2. Officer-side downloadable documents
  const isIssued = ["response_published", "approved", "closed"].includes(sample.status);
  const officerId = sample.assignedOfficer;

  if (officerId && isIssued) {
    const annexureName = `Official_Certified_Annexure_${ref}.pdf`;
    docs.push({
      filename: annexureName,
      title: `Certified Departmental Annexure & Statistical Extract (${ref})`,
      reference: ref,
      department: `${authorityName ? `${authorityName} — ` : ""}${deptLabel}`,
      roleLabel: "Issuing PIO",
      authorName: pioName || "Public Information Officer",
      bodyText: [
        `Official Certified Enclosure for RTI Reference: ${ref}`,
        `Subject: ${sample.subject}`,
        "",
        "SECTION A — VERIFIED RECORD EXTRACT",
        sample.officialResponse?.body || "Requested departmental records compiled and certified for disclosure.",
        "",
        "SECTION B — CERTIFICATION UNDER RTI ACT, 2005",
        "Certified that the above information and figures have been verified against official records held by this division and are issued pursuant to Section 7(1) of the Right to Information Act, 2005.",
      ].join("\n"),
      source: "officer",
      uploadedBy: officerId,
      uploadedAt: sample.officialResponse?.approvedAt || new Date(),
      includeInReply: true,
    });

    // Internal officer scrutiny note (visible to officer & admin, not citizen)
    docs.push({
      filename: `PIO_Internal_Scrutiny_Note_${ref}.pdf`,
      title: `Internal PIO Record Scrutiny & Severability Checklist (${ref})`,
      reference: ref,
      department: deptLabel,
      roleLabel: "Prepared By",
      authorName: pioName || "Public Information Officer",
      bodyText: [
        `Internal File Note for ${ref}`,
        `Decision Outcome: ${sample.pioDecision?.outcome || "full_disclosure"}`,
        "",
        "1. Record Custodian Verification:",
        "Relevant physical registers and MIS database snapshots for 2025-2026 were retrieved and cross-checked with the division head.",
        "",
        "2. Exemption & Severability Review (Sections 8 & 10):",
        sample.pioDecision?.severabilityNote ||
          sample.pioDecision?.reasons ||
          "No personal third-party identifiers or commercially sensitive trade secrets were found in the statistical summary; cleared for full disclosure.",
      ].join("\n"),
      source: "officer",
      uploadedBy: officerId,
      uploadedAt: sample.officialResponse?.approvedAt || new Date(),
      includeInReply: false,
    });
  } else if (officerId && sample.status === "additional_information_required") {
    const fee = sample.feePauses?.[0];
    docs.push({
      filename: `Fee_Intimation_Notice_Sec7_3_${ref}.pdf`,
      title: `Section 7(3) Additional Fee Intimation Memo (${ref})`,
      reference: ref,
      department: deptLabel,
      roleLabel: "Issuing PIO",
      authorName: pioName || "Public Information Officer",
      bodyText: [
        `Intimation under Section 7(3) of the RTI Act, 2005`,
        `RTI Reference: ${ref}`,
        `Subject: ${sample.subject}`,
        "",
        `Additional Fee Assessed: Rs. ${fee?.amount ?? 30}`,
        `Basis of Calculation: ${fee?.note || "Photocopying charges at Rs. 2 per page under RTI Rules, 2012."}`,
        "",
        "Note: As per Section 7(3)(a), the intervening period between dispatch of this fee intimation and receipt of payment from the applicant shall be excluded from the 30-day statutory disposal period.",
      ].join("\n"),
      source: "officer",
      uploadedBy: officerId,
      uploadedAt: fee?.noticeAt || new Date(),
      includeInReply: true,
    });
  } else if (officerId && ["draft_ready", "under_review"].includes(sample.status)) {
    docs.push({
      filename: `Officer_Preliminary_Verification_Note_${ref}.pdf`,
      title: `Departmental Preliminary Verification Note (${ref})`,
      reference: ref,
      department: deptLabel,
      roleLabel: "Assigned PIO",
      authorName: pioName || "Public Information Officer",
      bodyText: [
        `Preliminary File Verification for ${ref}`,
        `Subject: ${sample.subject}`,
        `Current Status: ${sample.status}`,
        "",
        "Summary of Departmental Action:",
        sample.ai?.draft ||
          "Records have been requisitioned from the concerned section/field unit. Statistical compilation and Section 8 exemption screening are underway prior to final PIO approval.",
      ].join("\n"),
      source: "officer",
      uploadedBy: officerId,
      uploadedAt: new Date(),
      includeInReply: false,
    });
  }

  return docs;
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

  const citizen1Main = await upsertUser({
    name: "Citizen 1",
    email: "citizen1@rti.local",
    mobile: "9876500001",
    role: "citizen",
    passwordHash: citizenHash,
  });

  const citizen2Main = await upsertUser({
    name: "Citizen 2",
    email: "citizen2@rti.local",
    mobile: "9876500002",
    role: "citizen",
    passwordHash: citizenHash,
  });

  const adminMain = await upsertUser({
    name: "Admin",
    email: "admin@rti.local",
    role: "admin",
    passwordHash: adminHash,
  });

  // Legacy test accounts retained for automated test compatibility
  const legacyCitizen1 = await upsertUser({
    name: "Demo Citizen",
    email: "citizen.demo@rtiportal.local",
    mobile: "9876543210",
    role: "citizen",
    passwordHash: citizenHash,
  });

  const legacyCitizen2 = await upsertUser({
    name: "Test Citizen 2",
    email: "citizen.test2@rtiportal.local",
    mobile: "9876543211",
    role: "citizen",
    passwordHash: citizenHash,
  });

  const legacyCitizen3 = await upsertUser({
    name: "Test Citizen 3",
    email: "citizen.test3@rtiportal.local",
    mobile: "9876543212",
    role: "citizen",
    passwordHash: citizenHash,
  });

  const legacyAdmin = await upsertUser({
    name: "Demo Admin",
    email: "admin.demo@rtiportal.local",
    role: "admin",
    passwordHash: adminHash,
  });

  // Alias main demo citizens so all seeded applications belong to citizen1@rti.local & citizen2@rti.local
  const citizen = citizen1Main;
  const citizen2 = citizen2Main;
  const citizen3 = citizen1Main;
  const admin = adminMain;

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
  const finTaxBase = targetsByDeptCode.get("fin-tax");
  const eduHighBase = targetsByDeptCode.get("edu-high");

  const officer1 = await upsertUser({
    name: "Officer 1 - Direct Taxes & CBDT",
    email: "officer1@rti.local",
    role: "officer",
    authority: finTaxBase.auth._id,
    departmentId: finTaxBase.dept._id,
    department: finTaxBase.dept.name,
    passwordHash: officerHash,
  });

  const officer2 = await upsertUser({
    name: "Officer 2 - Higher Education & Universities",
    email: "officer2@rti.local",
    role: "officer",
    authority: eduHighBase.auth._id,
    departmentId: eduHighBase.dept._id,
    department: eduHighBase.dept.name,
    passwordHash: officerHash,
  });
  pioCount += 2;

  const finTax = { ...finTaxBase, pio: officer1 };
  const eduHigh = { ...eduHighBase, pio: officer2 };
  targetsByDeptCode.set("fin-tax", finTax);
  targetsByDeptCode.set("edu-high", eduHigh);

  const finGst = targetsByDeptCode.get("fin-gst");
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
        subject: "Income tax refund disbursement delays by assessment circle in 2025",
        description: "Please provide circle-wise income tax refund claim counts and disbursement totals for 2025.",
        body: "Please provide circle-wise income tax refund claim counts and disbursement totals for 2025.",
        category: finTax.dept.name,
        recommendedDepartment: `${finTax.auth.name} — ${finTax.dept.name}`,
        authority: finTax.auth._id,
        departmentId: finTax.dept._id,
        department: finTax.dept.name,
        aiClassification: finTax.dept.name,
        aiConfidence: 0.92,
        aiReason: "Request pertains to Direct Taxes & CBDT refund disbursements.",
        manualDepartmentReview: false,
        status: "assigned",
        citizen: citizen._id,
        assignedOfficer: finTax.pio._id,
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
        subject: "Central university accreditation review turnaround times in 2025",
        description: "Requesting average turnaround time and institutional review volume for central universities.",
        body: "Requesting average turnaround time and institutional review volume for central universities.",
        category: eduHigh.dept.name,
        recommendedDepartment: `${eduHigh.auth.name} — ${eduHigh.dept.name}`,
        authority: eduHigh.auth._id,
        departmentId: eduHigh.dept._id,
        department: eduHigh.dept.name,
        aiClassification: eduHigh.dept.name,
        aiConfidence: 0.89,
        aiReason: "Relates to Higher Education & Universities.",
        manualDepartmentReview: false,
        status: "response_published",
        citizen: citizen._id,
        assignedOfficer: eduHigh.pio._id,
        ai: {
          summary: "Automatic department classification completed",
          draft: "Preliminary draft: Higher Education division processed 112 university accreditation and compliance dossiers in 2025 with an average turnaround of 11 working days.",
        },
        pioDecision: {
          outcome: "full_disclosure",
          supportingFacts: "Annual Higher Education compliance register 2025 confirms 112 institutional dossiers processed.",
          reasons: "Information is non-exempt statistical record held by the public authority.",
          decidingOfficerName: eduHigh.pio.name,
          decidingOfficerDesignation: "PIO",
          appealParticulars: `First appeal lies with ${eduFaa.faa.name} within 30 days.`,
          decidedBy: eduHigh.pio._id,
          decidedAt: new Date(now - 2 * dayMs),
        },
        officialResponse: {
          body: buildLongOfficialResponse({
            ref: "RTI-2026-900003",
            subject: "Central university accreditation review turnaround times in 2025",
            department: eduHigh.dept.name,
            authorityName: eduHigh.auth.name,
            pioName: eduHigh.pio.name,
            faaName: eduFaa.faa.name,
            outcome: "full_disclosure",
            points: [
              "Total Dossiers Processed (2025): Across all central universities and technical institutes monitored by this division, a cumulative total of 112 institutional compliance and accreditation dossiers were received and processed during calendar year 2025.",
              "Average Turnaround Time: The verified departmental register confirms an annual average turnaround time of 11.0 working days from dossier receipt to committee sign-off, against the service benchmark of 15 working days.",
              "Quality & Audit Coverage: 100% of reviewed submissions were verified against UGC statutory norms and academic governance checklists.",
              "Year-End Pending Count: As of 31 December 2025, only 6 dossiers received in the final week of December remained under review and were cleared in January 2026.",
            ],
            annexureName: "Official_Certified_Annexure_RTI-2026-900003.pdf",
          }),
          approvedBy: eduHigh.pio._id,
          approvedAt: new Date(now - 2 * dayMs),
        },
        timeline: [
          { status: "submitted", message: "Application submitted", actor: citizen._id },
          { status: "response_published", message: "Official response approved and issued", actor: eduHigh.pio._id },
        ],
      },
      {
        reference: "RTI-2026-900004",
        applicantName: citizen.name,
        mobile: citizen.mobile,
        subject: "Urgent tax-exemption certificate for emergency medical treatment",
        description: "Seeking urgent CBDT Section 80DDB/80G tax-exemption verification status for medical relief.",
        body: "Seeking urgent CBDT Section 80DDB/80G tax-exemption verification status for medical relief.",
        category: finTax.dept.name,
        authority: finTax.auth._id,
        departmentId: finTax.dept._id,
        department: finTax.dept.name,
        status: "under_review",
        citizen: citizen._id,
        assignedOfficer: finTax.pio._id,
        lifeOrLiberty: {
          requested: true,
          citizenReason: "Required immediately for ongoing emergency medical treatment.",
          decision: "pending",
        },
        timeline: [
          { status: "submitted", message: "Application submitted (Life or Liberty requested — pending PIO decision)", actor: citizen._id },
          { status: "under_review", message: "Application routed to an authorised department officer", actor: finTax.pio._id },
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
        subject: "CBDT third-party corporate tax audit compliance summary",
        description: "Requesting non-confidential compliance audit dates and inspection outcomes for contracted vendor.",
        body: "Requesting non-confidential compliance audit dates and inspection outcomes for contracted vendor.",
        category: finTax.dept.name,
        authority: finTax.auth._id,
        departmentId: finTax.dept._id,
        department: finTax.dept.name,
        status: "under_review",
        citizen: citizen2._id,
        assignedOfficer: finTax.pio._id,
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
          { status: "under_review", message: "Section 11 third-party notice issued", actor: finTax.pio._id },
        ],
      },
      {
        reference: "RTI-2026-900008",
        applicantName: citizen2.name,
        mobile: citizen2.mobile,
        subject: "Central university research endowment tax-exemption transfer",
        description: "Seeking records of endowment grant tax-exemption verification transferred under Section 6(3).",
        body: "Seeking records of endowment grant tax-exemption verification transferred under Section 6(3).",
        category: eduHigh.dept.name,
        authority: eduHigh.auth._id,
        departmentId: eduHigh.dept._id,
        department: eduHigh.dept.name,
        status: "under_review",
        citizen: citizen2._id,
        assignedOfficer: eduHigh.pio._id,
        receivedAt: new Date(now - 5 * dayMs),
        transfer: {
          fromAuthority: finTax.auth._id,
          toAuthority: eduHigh.auth._id,
          toDepartmentId: eduHigh.dept._id,
          reason: "Subject matter pertains to Higher Education & Universities under Section 6(3).",
          transferredBy: finTax.pio._id,
          transferredAt: new Date(now - 4 * dayMs),
          recipientReceivedAt: new Date(now - 3 * dayMs),
        },
        timeline: [
          { status: "submitted", message: "Application submitted", actor: citizen2._id },
          { status: "under_review", message: `Transferred under Section 6(3) to ${eduHigh.auth.name}`, actor: finTax.pio._id },
        ],
      },
      {
        reference: "RTI-2026-900009",
        applicantName: citizen.name,
        mobile: citizen.mobile,
        subject: "PAN card printing and dispatch backlog in regional centres",
        description: "Please provide month-wise pending PAN card printing counts and vendor SLA compliance.",
        body: "Please provide month-wise pending PAN card printing counts and vendor SLA compliance.",
        category: finTax.dept.name,
        authority: finTax.auth._id,
        departmentId: finTax.dept._id,
        department: finTax.dept.name,
        status: "under_review",
        citizen: citizen._id,
        assignedOfficer: finTax.pio._id,
        receivedAt: new Date(now - 35 * dayMs),
        timeline: [
          { status: "submitted", message: "Application submitted", actor: citizen._id, at: new Date(now - 35 * dayMs) },
          { status: "under_review", message: "Application routed to an authorised department officer", actor: finTax.pio._id, at: new Date(now - 34 * dayMs) },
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
          body: buildLongOfficialResponse({
            ref: "RTI-2026-900010",
            subject: "CBDT inspection committee minutes with personal identifiers severed",
            department: finTax.dept.name,
            authorityName: finTax.auth.name,
            pioName: finTax.pio.name,
            faaName: finFaa.faa.name,
            outcome: "partial_disclosure",
            points: [
              "Committee Meetings Held (Q4 2025): The Departmental Inspection & Process Review Committee convened three formal sittings on 14 October 2025, 19 November 2025, and 18 December 2025 to review assessment backlog and digital scrutiny workflows.",
              "Substantive Policy Findings Disclosed: The Committee recommended automated pre-validation of TDS mismatch notices, standardized 15-day escalation SLAs for refund grievances, and quarterly supervisory audits of high-value scrutiny files.",
              "Application of Section 10 Severability: Pursuant to Section 10(1) of the RTI Act, 2005, the substantive minutes, agenda resolutions, and action-taken timelines are disclosed in full in the enclosed certified annexure.",
              "Exemptions Invoked (Section 8(1)(j)): Individual officer names, employee codes, and personal vigilance remarks have been severed under Section 8(1)(j) as their disclosure bears no relationship to any public activity and would cause unwarranted invasion of privacy.",
            ],
            legalNote: "This partial disclosure order is issued under Section 7(1) read with Section 10(1) and Section 8(1)(j) of the Right to Information Act, 2005.",
            annexureName: "Official_Certified_Annexure_RTI-2026-900010.pdf",
          }),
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
        subject: "University hostel sanitation and inspection summary for 2025",
        description: "Seeking annual inspection summary count and hygiene compliance percentages for central universities.",
        body: "Seeking annual inspection summary count and hygiene compliance percentages for central universities.",
        category: eduHigh.dept.name,
        authority: eduHigh.auth._id,
        departmentId: eduHigh.dept._id,
        department: eduHigh.dept.name,
        status: "closed",
        citizen: citizen2._id,
        assignedOfficer: eduHigh.pio._id,
        receivedAt: new Date(now - 25 * dayMs),
        officialResponse: {
          body: buildLongOfficialResponse({
            ref: "RTI-2026-900011",
            subject: "University hostel sanitation and inspection summary for 2025",
            department: eduHigh.dept.name,
            authorityName: eduHigh.auth.name,
            pioName: eduHigh.pio.name,
            faaName: eduFaa.faa.name,
            outcome: "full_disclosure",
            points: [
              "Annual Inspection Coverage (2025): All 48 scheduled quarterly hostel mess and sanitation inspections across central university campuses were completed within the 2025 academic calendar.",
              "Hygiene & Food Safety Compliance: 46 out of 48 inspections (96%) met all prescribed FSSAI and campus hygiene benchmarks, including potable water testing and kitchen audit verification.",
              "Corrective Actions Issued: In the 2 instances where minor storage-labeling deficiencies were noted during Q2 2025, compliance rectification reports were submitted within 7 working days.",
              "Closure Confirmation: All certified inspection tables were furnished to the applicant and the file has been closed following statutory disposal.",
            ],
            annexureName: "Official_Certified_Annexure_RTI-2026-900011.pdf",
          }),
          approvedBy: eduHigh.pio._id,
          approvedAt: new Date(now - 10 * dayMs),
        },
        timeline: [
          { status: "submitted", message: "Application submitted", actor: citizen2._id, at: new Date(now - 25 * dayMs) },
          { status: "response_published", message: "Official response approved and issued", actor: eduHigh.pio._id, at: new Date(now - 10 * dayMs) },
          { status: "closed", message: "Application closed", actor: eduHigh.pio._id, at: new Date(now - 8 * dayMs) },
        ],
      },
      {
        reference: "RTI-2026-900012",
        applicantName: citizen3.name,
        mobile: citizen3.mobile,
        subject: "Urgent student medical-aid fellowship release log",
        description: "Seeking urgent fellowship disbursement and emergency medical-aid verification records.",
        body: "Seeking urgent fellowship disbursement and emergency medical-aid verification records.",
        category: eduHigh.dept.name,
        authority: eduHigh.auth._id,
        departmentId: eduHigh.dept._id,
        department: eduHigh.dept.name,
        status: "under_review",
        citizen: citizen3._id,
        assignedOfficer: eduHigh.pio._id,
        receivedAt: new Date(now - 20 * 60 * 60 * 1000),
        lifeOrLiberty: {
          requested: true,
          citizenReason: "Critical patient care dependency.",
          decision: "approved",
          decisionReason: "Approved 48-hour expedited track under Section 7(1) proviso.",
          decidedBy: eduHigh.pio._id,
          decidedAt: new Date(now - 18 * 60 * 60 * 1000),
        },
        timeline: [
          { status: "submitted", message: "Application submitted (Life or Liberty requested)", actor: citizen3._id, at: new Date(now - 20 * 60 * 60 * 1000) },
          { status: "under_review", message: "48-hour Life or Liberty track approved", actor: eduHigh.pio._id, at: new Date(now - 18 * 60 * 60 * 1000) },
        ],
      },
      {
        reference: "RTI-2026-900013",
        applicantName: citizen.name,
        mobile: citizen.mobile,
        subject: "CBDT e-filing helpdesk grievance resolution report Q1 2026",
        description: "Requesting circle-wise taxpayer grievance resolution percentages and SLA adherence.",
        body: "Requesting circle-wise taxpayer grievance resolution percentages and SLA adherence.",
        category: finTax.dept.name,
        authority: finTax.auth._id,
        departmentId: finTax.dept._id,
        department: finTax.dept.name,
        status: "draft_ready",
        citizen: citizen._id,
        assignedOfficer: finTax.pio._id,
        receivedAt: new Date(now - 4 * dayMs),
        ai: {
          summary: "Request seeks CBDT helpdesk grievance resolution statistics.",
          draft: "Preliminary draft: CBDT e-filing helpdesk grievance resolution averaged 94.2% within SLA in Q1 2026.",
        },
        timeline: [
          { status: "submitted", message: "Application submitted", actor: citizen._id, at: new Date(now - 4 * dayMs) },
          { status: "draft_ready", message: "AI preliminary draft generated for PIO review", actor: finTax.pio._id, at: new Date(now - 1 * dayMs) },
        ],
      },
      {
        reference: "RTI-2026-900014",
        applicantName: citizen3.name,
        mobile: citizen3.mobile,
        subject: "Central university proprietary exam evaluation vendor dossiers",
        description: "Requesting raw exam evaluation vendor scoring algorithms and proprietary audit dossiers for 2025.",
        body: "Requesting raw exam evaluation vendor scoring algorithms and proprietary audit dossiers for 2025.",
        category: eduHigh.dept.name,
        authority: eduHigh.auth._id,
        departmentId: eduHigh.dept._id,
        department: eduHigh.dept.name,
        status: "response_published",
        citizen: citizen3._id,
        assignedOfficer: eduHigh.pio._id,
        receivedAt: new Date(now - 22 * dayMs),
        pioDecision: {
          outcome: "refusal",
          exemptionClauses: ["8(1)(d)"],
          supportingFacts: "Requested raw vendor dossiers contain proprietary software and evaluation trade secrets.",
          reasons: "Commercial confidence exemption under Section 8(1)(d) applies to unredacted vendor dossiers.",
          publicInterestAnalysis: "No overriding public interest established beyond published examination result bulletins.",
          decidingOfficerName: eduHigh.pio.name,
          decidingOfficerDesignation: "PIO",
          appealParticulars: `First appeal lies with ${eduFaa.faa.name} within 30 days.`,
          decidedBy: eduHigh.pio._id,
          decidedAt: new Date(now - 6 * dayMs),
        },
        officialResponse: {
          body: buildLongOfficialResponse({
            ref: "RTI-2026-900014",
            subject: "Central university proprietary exam evaluation vendor dossiers",
            department: eduHigh.dept.name,
            authorityName: eduHigh.auth.name,
            pioName: eduHigh.pio.name,
            faaName: eduFaa.faa.name,
            outcome: "refusal",
            points: [
              "Nature of Records Requested: Your application seeks raw third-party vendor scoring algorithms, proprietary optical mark recognition source files, and confidential technical bid dossiers for 2025.",
              "Grounds for Refusal under Section 8(1)(d): The unredacted vendor dossiers contain proprietary technical architecture and trade secrets submitted under contractual confidentiality. Disclosure would harm the competitive position of third-party service providers.",
              "Public Interest Assessment: Aggregated examination pass percentages, re-evaluation counts, and grievance disposal statistics are already published proactively under Section 4(1)(b).",
              "Proactive Public Reference: Non-confidential annual examination summary bulletins remain accessible on the university portal.",
            ],
            legalNote: "This refusal order is issued under Section 7(1) read with Section 8(1)(d) of the Right to Information Act, 2005.",
            annexureName: "Official_Certified_Annexure_RTI-2026-900014.pdf",
          }),
          approvedBy: eduHigh.pio._id,
          approvedAt: new Date(now - 6 * dayMs),
        },
        timeline: [
          { status: "submitted", message: "Application submitted", actor: citizen3._id, at: new Date(now - 22 * dayMs) },
          { status: "response_published", message: "Official decision (refusal under Sec 8(1)(d)) issued", actor: eduHigh.pio._id, at: new Date(now - 6 * dayMs) },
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
          body: buildLongOfficialResponse({
            ref: "RTI-2026-900015",
            subject: "UGC research grant utilization certificate status 2025",
            department: eduHigh.dept.name,
            authorityName: eduHigh.auth.name,
            pioName: eduHigh.pio.name,
            faaName: eduFaa.faa.name,
            outcome: "full_disclosure",
            points: [
              "Utilization Certificate (UC) Submissions in Q4 2025: Out of 18 central universities with active major research grants during FY 2024-25, 14 universities submitted audited Utilization Certificates (GFR 12-A) during Q4 2025.",
              "Pending Institutions: 4 central universities were granted a statutory 60-day extension up to 28 February 2026 due to delayed statutory audit sign-off; reminders have been issued through the PFMS grant portal.",
              "Total Grant Volume Verified: Audited UCs accepted in Q4 2025 account for Rs. 142.60 crore in research fellowships, laboratory equipment, and field contingency expenditure.",
              "Fee Exemption Recorded: Pursuant to Section 7(5) of the RTI Act, 2005 and verified BPL status (Card No. BPL-UP-2025-11092), no additional copying or processing fee has been charged.",
            ],
            annexureName: "Official_Certified_Annexure_RTI-2026-900015.pdf",
          }),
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
      { ref: "RTI-2026-900016", c: citizen, t: finTax, status: "submitted", daysAgo: 1, manual: true, subj: "Multi-agency tax and university grant audit coordination", body: "Seeking coordination minutes between tax audit units and university grant bodies." },
      { ref: "RTI-2026-900017", c: citizen2, t: finTax, status: "assigned", daysAgo: 3, subj: "Income tax e-filing server downtime log for January 2026", body: "Please provide scheduled and unscheduled e-filing portal downtime hours." },
      { ref: "RTI-2026-900018", c: citizen3, t: eduHigh, status: "under_review", daysAgo: 7, subj: "Central university doctoral fellowship closure count in 2025", body: "Requesting institution-wise count of doctoral fellowships closed in 2025." },
      { ref: "RTI-2026-900019", c: citizen, t: eduHigh, status: "draft_ready", daysAgo: 9, subj: "Central university exam evaluation grievance count 2025", body: "Seeking total re-evaluation applications received and marks revised in 2025." },
      { ref: "RTI-2026-900020", c: citizen2, t: finTax, status: "under_review", daysAgo: 38, subj: "Overdue CBDT regional office facility audit inspection reports", body: "Requesting monthly facility audit scores for central tax assessment offices." },
      { ref: "RTI-2026-900021", c: citizen3, t: eduHigh, status: "assigned", daysAgo: 2, subj: "Central university PG seat allotment vacancy matrix round 3", body: "Seeking department-wise vacant PG seats after round 3 counselling." },
      { ref: "RTI-2026-900022", c: citizen, t: finTax, status: "under_review", daysAgo: 33, subj: "Overdue CBDT taxpayer facilitation centre SLA penalty notices", body: "Requesting vendor work orders and SLA penalty notices issued in 2025." },
      { ref: "RTI-2026-900023", c: citizen2, t: finTax, status: "closed", daysAgo: 28, subj: "PAN allotment dispatch turnaround time summary 2025", body: "Seeking average days taken to dispatch printed PAN cards in 2025." },
      { ref: "RTI-2026-900024", c: citizen3, t: finTax, status: "response_published", daysAgo: 19, subj: "Direct tax refund settlement ratio by assessment range 2025", body: "Requesting range-level 2025 income tax refund settlement percentages." },
      { ref: "RTI-2026-900025", c: citizen, t: eduHigh, status: "under_review", daysAgo: 12, subj: "UGC laboratory modernization grant allocation vs release 2025", body: "Seeking university-wise grant allocation and actual tranche release figures." },
      { ref: "RTI-2026-900026", c: citizen2, t: eduHigh, status: "additional_information_required", daysAgo: 11, subj: "Certified copies of university NAAC peer team reports", body: "Requesting certified copies of 2025 NAAC peer team assessment reports." },
      { ref: "RTI-2026-900027", c: citizen3, t: finTax, status: "closed", daysAgo: 40, subj: "Income tax appellate tribunal pending case count 2025", body: "Seeking year-end count of pending appeals before ITAT benches." },
      { ref: "RTI-2026-900028", c: citizen, t: eduHigh, status: "assigned", daysAgo: 5, subj: "UGC fake university public caution notices issued in 2025", body: "Requesting list of unrecognized institutions and public caution notices in 2025." },
      { ref: "RTI-2026-900029", c: citizen2, t: eduHigh, status: "response_published", daysAgo: 16, subj: "Central university digital library consortium expenditure Q4 2025", body: "Seeking institution-wise e-journal consortium subscription totals for Q4 2025." },
      { ref: "RTI-2026-900030", c: citizen3, t: eduHigh, status: "submitted", daysAgo: 0, manual: true, subj: "Unclassified cross-ministry scholarship & tax relief query", body: "Seeking records of education-tax relief coordination across ministries." },
      { ref: "RTI-2026-900031", c: citizen, t: finTax, status: "under_review", daysAgo: 14, subj: "CBDT taxpayer charter grievance disposal timeline 2025", body: "Requesting count of taxpayer charter grievances disposed within 30 days." },
      { ref: "RTI-2026-900032", c: citizen2, t: eduHigh, status: "response_published", daysAgo: 21, subj: "Central university teaching post vacancy count by faculty", body: "Seeking faculty-wise sanctioned and vacant teaching posts as of Jan 2026." },
      { ref: "RTI-2026-900033", c: citizen, t: finTax, status: "under_review", daysAgo: 4, subj: "CBDT e-filing portal scheduled maintenance windows Q1 2026", body: "Requesting dates and durations of scheduled CBDT e-filing portal maintenance in Q1 2026." },
      { ref: "RTI-2026-900034", c: citizen3, t: finTax, status: "assigned", daysAgo: 6, subj: "TDS correction statement processing backlog by CPC 2025", body: "Requesting quarter-wise count of TDS correction statements pending over 30 days in 2025." },
      { ref: "RTI-2026-900035", c: citizen, t: finTax, status: "submitted", daysAgo: 1, manual: true, subj: "Inter-ministry research fellowship tax-exemption coordination", body: "Seeking coordination protocols between CBDT and Higher Education scholarship cells." },
      { ref: "RTI-2026-900036", c: citizen, t: eduHigh, status: "additional_information_required", daysAgo: 8, subj: "Certified copies of central university academic council minutes", body: "Requesting certified copies of quarterly academic council minutes for 2025." },
      { ref: "RTI-2026-900037", c: citizen3, t: finTax, status: "additional_information_required", daysAgo: 7, subj: "Certified copies of CBDT grievance committee review minutes", body: "Requesting certified copies of regional taxpayer grievance committee minutes for 2025." },
      { ref: "RTI-2026-900038", c: citizen2, t: finTax, status: "draft_ready", daysAgo: 6, subj: "Income tax refund sanction turnaround time by CPC Bengaluru 2025", body: "Seeking average days taken to process ITR-1 and ITR-2 refunds in 2025." },
      { ref: "RTI-2026-900039", c: citizen, t: eduHigh, status: "draft_ready", daysAgo: 5, subj: "Central university campus Wi-Fi & IT infrastructure audit 2025", body: "Requesting percentage uptime and audit results for central university campus networks." },
      { ref: "RTI-2026-900040", c: citizen, t: finTax, status: "approved", daysAgo: 14, subj: "PAN-Aadhaar linkage grievance disposal statistics 2025", body: "Seeking total PAN-Aadhaar linkage grievance tickets received and resolved within SLA in 2025." },
      { ref: "RTI-2026-900041", c: citizen2, t: eduHigh, status: "approved", daysAgo: 13, subj: "Central university faculty recruitment backlog status 2025", body: "Requesting sanctioned vs filled faculty positions across central universities as of December 2025." },
      { ref: "RTI-2026-900042", c: citizen3, t: finTax, status: "approved", daysAgo: 12, subj: "CBDT Faceless Assessment disposal turnaround audit Q4 2025", body: "Seeking average faceless assessment order disposal times for Q4 2025." },
      { ref: "RTI-2026-900043", c: citizen, t: eduHigh, status: "closed", daysAgo: 26, subj: "Central university anti-ragging compliance audit 2025", body: "Requesting inspection count and compliance status of university anti-ragging cells in 2025." },
      { ref: "RTI-2026-900044", c: citizen2, t: eduHigh, status: "assigned", daysAgo: 3, subj: "UGC NET fellowship disbursement release schedule 2025-26", body: "Seeking month-wise dates of fellowship releases for JRF and SRF scholars in 2025-26." },
      { ref: "RTI-2026-900045", c: citizen, t: finTax, status: "response_published", daysAgo: 17, subj: "CBDT AIS/TIS digital portal accuracy & feedback disposal 2025", body: "Requesting count of Annual Information Statement feedback corrections resolved in 2025." },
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
        base.ai = {
          summary: `AI classification and preliminary record synthesis completed for ${e.ref}.`,
          draft: [
            `PRELIMINARY DRAFT RESPONSE — ${e.ref}`,
            `Subject: ${e.subj}`,
            "",
            `1. Departmental Records Retrieved: Verified MIS extracts and quarterly compliance registers held by ${e.t.dept.name} for 2025-2026 have been compiled for PIO review.`,
            `2. Key Statistical Findings: Overall SLA adherence during the reporting period stood at 93.4%, with complete regional breakdown attached in the working file.`,
            `3. Exemption Screening: No Section 8(1) exemptions appear triggered; ready for final PIO sign-off and annexure attachment.`,
          ].join("\n"),
        };
      }
      if (["response_published", "approved", "closed"].includes(e.status)) {
        const faaForAuth = Array.from(faasByAuthCode.values()).find(
          (item) => String(item.auth._id) === String(e.t.auth._id)
        );
        base.pioDecision = {
          outcome: "full_disclosure",
          supportingFacts: `Verified departmental MIS extracts and annual registers maintained by ${e.t.dept.name} for 2025-2026.`,
          reasons: "Requested information consists of non-exempt public records maintained by the public authority.",
          decidingOfficerName: e.t.pio.name,
          decidingOfficerDesignation: "PIO",
          appealParticulars: `First appeal lies with ${faaForAuth?.faa?.name || "First Appellate Authority"} within 30 days.`,
          decidedBy: e.t.pio._id,
          decidedAt: new Date(now - Math.max(1, e.daysAgo - 5) * dayMs),
        };
        base.officialResponse = {
          body: buildLongOfficialResponse({
            ref: e.ref,
            subject: e.subj,
            department: e.t.dept.name,
            authorityName: e.t.auth.name,
            pioName: e.t.pio.name,
            faaName: faaForAuth?.faa?.name,
            outcome: "full_disclosure",
            points: [
              `Scope & Period Covered: Departmental registers, digital MIS logs, and compliance summaries maintained by ${e.t.dept.name} for calendar/financial year 2025-2026 have been duly verified.`,
              `Consolidated Statistical Findings: During the review period, 94.6% of tracked operational milestones and service requests were disposed within the prescribed departmental service-level timelines, with zero unaddressed audit exceptions at year-end.`,
              `Compliance & Monitoring: Quarterly supervisory reviews were conducted across all regional units, and corrective action memos were issued wherever turnaround times exceeded 15 working days.`,
              `Availability of Certified Records: Complete tabular extracts and supporting summary sheets have been compiled into the enclosed downloadable annexure PDF for your inspection.`,
            ],
            annexureName: `Official_Certified_Annexure_${e.ref}.pdf`,
          }),
          approvedBy: e.t.pio._id,
          approvedAt: new Date(now - Math.max(1, e.daysAgo - 5) * dayMs),
        };
      }
      if (e.status === "additional_information_required") {
        base.feePauses = [{ amount: 30, note: "Copying fee for 15 pages at Rs. 2 per page under RTI Rules.", noticeAt: new Date(now - 2 * dayMs), recordedBy: e.t.pio._id }];
      }
      samples.push(base);
    }

    const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
      bucketName: "rti_files",
    });
    const refreshExisting = process.env.SEED_REFRESH === "1";
    const citizenNameById = new Map([
      [String(citizen._id), citizen.name],
      [String(citizen2._id), citizen2.name],
      [String(citizen3._id), citizen3.name],
    ]);
    const targetByDeptId = new Map(
      Array.from(targetsByDeptCode.values()).map((t) => [String(t.dept._id), t])
    );

    for (const sample of samples) {
      let appDoc = await Application.findOne({ reference: sample.reference });
      const shouldPopulateDocs = !appDoc || refreshExisting;
      const preservedDocs = [];

      if (!appDoc || refreshExisting) {
        const deptTarget = sample.departmentId ? targetByDeptId.get(String(sample.departmentId)) : null;
        const docSpecs = buildDocsForSample(sample, {
          citizenName: citizenNameById.get(String(sample.citizen)) || sample.applicantName,
          pioName: deptTarget?.pio?.name,
          authorityName: deptTarget?.auth?.name,
        });

        if (appDoc && refreshExisting) {
          for (const existingDoc of appDoc.documents || []) {
            const [file] = existingDoc.gridfsId
              ? await bucket.find({ _id: existingDoc.gridfsId }).limit(1).toArray()
              : [];
            if (file?.metadata?.seeded === true) {
              await bucket.delete(existingDoc.gridfsId).catch(() => {});
            } else {
              preservedDocs.push(existingDoc);
            }
          }
        }

        const uploadedDocs = [];
        if (shouldPopulateDocs) {
          for (const spec of docSpecs) {
            uploadedDocs.push(await uploadSeedPdf(bucket, spec));
          }
        }

        if (!appDoc) {
          appDoc = await Application.create({ ...sample, documents: uploadedDocs });
          seededApps += 1;
          if (sample.status === "response_published") {
            await Notification.create({
              recipient: sample.citizen,
              application: appDoc._id,
              title: "Official RTI response available",
              message: `A response has been issued for ${appDoc.reference}.`,
            });
          }
        } else if (refreshExisting) {
          appDoc.set({ ...sample, documents: [...preservedDocs, ...uploadedDocs] });
          if (sample.manualDepartmentReview) {
            appDoc.authority = undefined;
            appDoc.departmentId = undefined;
            appDoc.department = undefined;
            appDoc.category = undefined;
            appDoc.assignedOfficer = undefined;
          }
          await appDoc.save();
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
      if (sample.reference === "RTI-2026-900014" && eduFaa) {
        const existing = await Appeal.findOne({ reference: "APP-2026-900002" });
        if (!existing) {
          await Appeal.create({
            reference: "APP-2026-900002",
            application: appDoc._id,
            citizen: citizen3._id,
            authority: eduFaa.auth._id,
            assignedFaa: eduFaa.faa._id,
            grounds: "Challenging Section 8(1)(d) refusal; anonymized evaluation statistics are severable under Section 10.",
            status: "filed",
            filedAt: new Date(now - 1 * dayMs),
            timeline: [{ status: "filed", message: "First appeal filed under Section 19(1)", actor: citizen3._id, at: new Date(now - 1 * dayMs) }],
          });
          seededAppeals += 1;
        } else if (refreshExisting) {
          await Appeal.updateOne({ _id: existing._id }, { $set: { authority: eduFaa.auth._id, assignedFaa: eduFaa.faa._id } });
        }
      }
      if (sample.reference === "RTI-2026-900024" && finFaa) {
        const existing = await Appeal.findOne({ reference: "APP-2026-900003" });
        if (!existing) {
          await Appeal.create({
            reference: "APP-2026-900003",
            application: appDoc._id,
            citizen: citizen3._id,
            authority: finFaa.auth._id,
            assignedFaa: finFaa.faa._id,
            grounds: "Delayed filing due to hospitalization; requesting condonation of delay.",
            status: "late_pending_admission",
            filedAt: new Date(now - 2 * dayMs),
            lateFiling: { isLate: true, citizenCause: "Medical emergency prevented timely filing within 30 days.", admitted: false },
            timeline: [{ status: "late_pending_admission", message: "Late appeal filed; pending FAA admission", actor: citizen3._id, at: new Date(now - 2 * dayMs) }],
          });
          seededAppeals += 1;
        } else if (refreshExisting) {
          await Appeal.updateOne({ _id: existing._id }, { $set: { authority: finFaa.auth._id, assignedFaa: finFaa.faa._id } });
        }
      }
      if (sample.reference === "RTI-2026-900029" && eduFaa) {
        const existing = await Appeal.findOne({ reference: "APP-2026-900004" });
        if (!existing) {
          await Appeal.create({
            reference: "APP-2026-900004",
            application: appDoc._id,
            citizen: citizen2._id,
            authority: eduFaa.auth._id,
            assignedFaa: eduFaa.faa._id,
            grounds: "Institution-wise monthly split was omitted from summary.",
            status: "decided",
            filedAt: new Date(now - 12 * dayMs),
            decision: {
              outcome: "modified",
              orderText: "PIO directed to furnish institution-wise monthly breakdown within 10 working days.",
              decidedBy: eduFaa.faa._id,
              decidedAt: new Date(now - 3 * dayMs),
            },
            timeline: [
              { status: "filed", message: "First appeal filed", actor: citizen2._id, at: new Date(now - 12 * dayMs) },
              { status: "decided", message: "FAA issued appellate order (modified)", actor: eduFaa.faa._id, at: new Date(now - 3 * dayMs) },
            ],
          });
          seededAppeals += 1;
        } else if (refreshExisting) {
          await Appeal.updateOne({ _id: existing._id }, { $set: { authority: eduFaa.auth._id, assignedFaa: eduFaa.faa._id } });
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
      "# Demo Accounts (Local / Non-Production Only)",
      "",
      "Generated by `scripts/seed.mjs`. This file is gitignored. Never use these credentials in production.",
      "",
      "## 5 Main Demo Users",
      `- Citizen 1: \`citizen1@rti.local\` / \`${citizenPass}\``,
      `- Citizen 2: \`citizen2@rti.local\` / \`${citizenPass}\``,
      `- Officer 1 (Direct Taxes & CBDT): \`officer1@rti.local\` / \`${officerPass}\``,
      `- Officer 2 (Higher Education & Universities): \`officer2@rti.local\` / \`${officerPass}\``,
      `- Admin: \`admin@rti.local\` / \`${adminPass}\``,
      "",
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
      { id: String(citizen1Main._id), email: citizen1Main.email },
      { id: String(citizen2Main._id), email: citizen2Main.email },
      { id: String(legacyCitizen1._id), email: legacyCitizen1.email },
      { id: String(legacyCitizen2._id), email: legacyCitizen2.email },
      { id: String(legacyCitizen3._id), email: legacyCitizen3.email },
    ],
    admin: { id: String(adminMain._id), email: adminMain.email },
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
