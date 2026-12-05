export const SUPPORTED_LANGS = ["en", "hi"];

export function normalizeLang(value) {
  return value === "hi" ? "hi" : "en";
}

export const STATUS_LABELS = {
  en: {
    submitted: "Submitted",
    assigned: "Assigned",
    under_review: "Under review",
    additional_information_required: "Additional info / fee required",
    draft_ready: "Draft ready",
    response_published: "Response published",
    approved: "Approved",
    closed: "Closed",
    filed: "Filed",
    late_pending_admission: "Late — pending admission",
    rejected_late: "Rejected (time-barred)",
    decided: "Decided",
  },
  hi: {
    submitted: "प्रस्तुत",
    assigned: "आवंटित",
    under_review: "समीक्षाधीन",
    additional_information_required: "अतिरिक्त जानकारी / शुल्क आवश्यक",
    draft_ready: "प्रारूप तैयार",
    response_published: "उत्तर प्रकाशित",
    approved: "स्वीकृत",
    closed: "बंद",
    filed: "दायर",
    late_pending_admission: "विलंबित — स्वीकृति लंबित",
    rejected_late: "अस्वीकृत (समय-बाधित)",
    decided: "निर्णित",
  },
};

export const OUTCOME_LABELS = {
  en: {
    full_disclosure: "Full disclosure",
    partial_disclosure: "Partial disclosure (Section 10)",
    refusal: "Refusal (Section 8 / 9)",
    upheld: "Upheld",
    modified: "Modified",
    remanded: "Remanded to PIO",
    dismissed: "Dismissed",
  },
  hi: {
    full_disclosure: "पूर्ण प्रकटीकरण",
    partial_disclosure: "आंशिक प्रकटीकरण (धारा 10)",
    refusal: "अस्वीकृति (धारा 8 / 9)",
    upheld: "पुष्ट (बरकरार)",
    modified: "संशोधित",
    remanded: "PIO को पुनर्विचार हेतु प्रेषित",
    dismissed: "खारिज",
  },
};

export function statusLabel(status, lang = "en") {
  const l = normalizeLang(lang);
  return STATUS_LABELS[l][status] || STATUS_LABELS.en[status] || String(status || "").replaceAll("_", " ");
}

export function outcomeLabel(outcome, lang = "en") {
  const l = normalizeLang(lang);
  return OUTCOME_LABELS[l][outcome] || OUTCOME_LABELS.en[outcome] || String(outcome || "").replaceAll("_", " ");
}

export function slaLabelLocale(dl, lang = "en") {
  if (!dl) return "";
  const l = normalizeLang(lang);
  if (l !== "hi") return dl.slaLabel || "";
  if (dl.lifeOrLibertyApproved) {
    return dl.apioApplied ? "48 घंटे + 5 दिन APIO" : "48 घंटे (जीवन या स्वतंत्रता)";
  }
  if (dl.hasThirdParty) {
    return dl.apioApplied ? "45 दिन (40 तृतीय-पक्ष + 5 APIO)" : "40 दिन (धारा 11 तृतीय-पक्ष)";
  }
  return dl.apioApplied ? "35 दिन (30 + 5 APIO)" : "30 दिन";
}

export function formatDateLocale(value, lang = "en", withTime = false) {
  if (!value) return "";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const locale = normalizeLang(lang) === "hi" ? "hi-IN" : "en-IN";
  return withTime ? d.toLocaleString(locale) : d.toLocaleDateString(locale);
}

const API_ERROR_HI = new Map([
  ["UNAUTHORIZED", "कृपया जारी रखने के लिए साइन इन करें।"],
  ["FORBIDDEN", "आपको इस कार्रवाई की अनुमति नहीं है।"],
  ["Application not found", "आवेदन नहीं मिला।"],
  ["Appeal not found", "प्रथम अपील नहीं मिली।"],
  ["A file is required", "फ़ाइल आवश्यक है।"],
  ["File cannot be empty", "फ़ाइल खाली नहीं हो सकती।"],
  ["Use a PDF, PNG, or JPEG smaller than 8 MB", "8 MB से छोटी PDF, PNG या JPEG फ़ाइल अपलोड करें।"],
  ["An unpaid additional-fee notice is already active", "एक अवैतनिक अतिरिक्त-शुल्क नोटिस पहले से सक्रिय है।"],
  ["No active unpaid additional-fee notice found", "कोई सक्रिय अवैतनिक शुल्क नोटिस नहीं मिला।"],
  ["A structured PIO decision record is required when issuing an official response", "आधिकारिक उत्तर जारी करते समय संरचित PIO निर्णय रिकॉर्ड आवश्यक है।"],
  ["The 30-day appeal window has expired; provide a sufficient cause for late filing", "30 दिन की अपील अवधि समाप्त हो चुकी है; विलंब के लिए पर्याप्त कारण दर्ज करें।"],
  ["A first appeal has already been filed for this application", "इस आवेदन के लिए प्रथम अपील पहले ही दायर की जा चुकी है।"],
  ["Administrator access is required.", "प्रशासक पहुंच आवश्यक है।"],
  ["Could not load authorities and departments.", "प्राधिकरण और विभाग लोड नहीं हो सके।"],
  ["Action failed", "कार्रवाई विफल रही।"],
  ["Could not file appeal", "प्रथम अपील दायर नहीं की जा सकी।"],
  ["AI assistance is unavailable right now. You can submit your application directly.", "AI सहायता अभी उपलब्ध नहीं है। आप अपना आवेदन सीधे जमा कर सकते हैं।"],
]);

const ROLE_PORTAL_LABELS = {
  en: {
    citizen: "CITIZEN PORTAL",
    officer: "OFFICER PORTAL",
    faa: "FAA PORTAL",
    admin: "ADMIN PORTAL",
  },
  hi: {
    citizen: "नागरिक पोर्टल",
    officer: "अधिकारी पोर्टल",
    faa: "FAA पोर्टल",
    admin: "प्रशासन पोर्टल",
  },
};

export function rolePortalLabel(role, lang = "en") {
  const l = normalizeLang(lang);
  return ROLE_PORTAL_LABELS[l][role] || ROLE_PORTAL_LABELS.en[role] || `${String(role || "").toUpperCase()} PORTAL`;
}

const DECISION_STATUS_LABELS = {
  en: {
    pending: "Pending",
    approved: "Approved",
    rejected: "Rejected",
  },
  hi: {
    pending: "लंबित",
    approved: "स्वीकृत",
    rejected: "अस्वीकृत",
  },
};

export function decisionStatusLabel(status, lang = "en") {
  const l = normalizeLang(lang);
  return DECISION_STATUS_LABELS[l][status] || DECISION_STATUS_LABELS.en[status] || String(status || "");
}

export function translateApiMessage(message, lang = "en") {
  if (!message) return "";
  if (normalizeLang(lang) !== "hi") return message;
  if (API_ERROR_HI.has(message)) return API_ERROR_HI.get(message);
  if (message.includes("exemption clause")) return "आंशिक प्रकटीकरण या अस्वीकृति के लिए कम से कम एक धारा 8(1) या 9 छूट खंड आवश्यक है।";
  if (message.includes("severability")) return "आंशिक प्रकटीकरण के लिए धारा 10 पृथक्करणीयता नोट आवश्यक है।";
  if (message.includes("10-day Section 11")) return "तृतीय-पक्ष के उत्तर या 10-दिन की धारा 11(2) अवधि समाप्त होने से पहले निर्णय जारी नहीं किया जा सकता।";
  if (message.includes("public-interest")) return "आंशिक प्रकटीकरण या अस्वीकृति के लिए धारा 8(2) जनहित विश्लेषण आवश्यक है।";
  return message;
}

const TIMELINE_PREFIX_HI = [
  ["Application submitted (Life or Liberty requested", "आवेदन प्रस्तुत (जीवन या स्वतंत्रता अनुरोधित — PIO निर्णय लंबित)"],
  ["Application submitted", "आवेदन प्रस्तुत"],
  ["Application routed to an authorised department officer", "आवेदन अधिकृत विभाग अधिकारी को आवंटित"],
  ["Marked as received via APIO", "APIO के माध्यम से प्राप्त चिह्नित (+5 दिन समय-सीमा में जोड़े गए)"],
  ["APIO receipt flag cleared", "APIO रसीद चिह्न हटाया गया"],
  ["Additional-fee payment recorded", "अतिरिक्त-शुल्क भुगतान दर्ज; उत्तर समय-सीमा पुनः शुरू"],
  ["Official response approved and issued", "आधिकारिक उत्तर स्वीकृत व जारी"],
  ["First appeal filed under Section 19(1)", "धारा 19(1) के अंतर्गत प्रथम अपील दायर"],
  ["Late first appeal filed", "विलंबित प्रथम अपील दायर — FAA स्वीकृति लंबित"],
  ["Appeal routed to authority First Appellate Authority", "अपील प्राधिकारी के प्रथम अपीलीय प्राधिकारी (FAA) को भेजी गई"],
];

export function translateTimelineMessage(message, lang = "en") {
  if (!message || normalizeLang(lang) !== "hi") return message;
  for (const [prefix, hiText] of TIMELINE_PREFIX_HI) {
    if (message.startsWith(prefix)) return hiText;
  }
  if (message.startsWith("Life-or-liberty request approved")) return message.replace("Life-or-liberty request approved", "जीवन या स्वतंत्रता अनुरोध स्वीकृत");
  if (message.startsWith("Life-or-liberty request rejected")) return message.replace("Life-or-liberty request rejected", "जीवन या स्वतंत्रता अनुरोध अस्वीकृत");
  if (message.startsWith("Transferred under Section 6(3)")) return message.replace("Transferred under Section 6(3) to", "धारा 6(3) के अंतर्गत स्थानांतरित:");
  if (message.startsWith("Additional-fee notice issued")) return message.replace("Additional-fee notice issued", "अतिरिक्त-शुल्क नोटिस जारी");
  if (message.startsWith("Official decision")) return "आधिकारिक निर्णय स्वीकृत व जारी";
  if (message.startsWith("FAA issued reasoned order")) return "FAA द्वारा सकारण आदेश जारी";
  if (message.startsWith("Decision period extended to 45 days")) return message.replace("Decision period extended to 45 days", "निर्णय अवधि 45 दिन तक बढ़ाई गई");
  if (message.startsWith("Late appeal admitted")) return message.replace("Late appeal admitted", "विलंबित अपील स्वीकृत");
  if (message.startsWith("Late appeal rejected")) return message.replace("Late appeal rejected", "विलंबित अपील अस्वीकृत");
  return message;
}

export function translateCitizenNotification(message, lang = "en") {
  if (!message || normalizeLang(lang) !== "hi") return message;
  const response = message.match(/^A response has been issued for (.+)\.$/);
  if (response) return `आपके आवेदन ${response[1]} के लिए उत्तर जारी किया गया है।`;
  const admitted = message.match(/^Your first appeal (.+) has been admitted for review\.$/);
  if (admitted) return `आपकी प्रथम अपील ${admitted[1]} समीक्षा के लिए स्वीकार की गई है।`;
  const rejectedLate = message.match(/^Your late first appeal (.+) was not admitted: (.+)$/);
  if (rejectedLate) return `आपकी विलंबित प्रथम अपील ${rejectedLate[1]} स्वीकार नहीं की गई: ${rejectedLate[2]}`;
  const extended = message.match(/^FAA extended the decision period for (.+) to 45 days: (.+)$/);
  if (extended) return `FAA ने ${extended[1]} के निर्णय की अवधि 45 दिन तक बढ़ाई: ${extended[2]}`;
  const decided = message.match(/^FAA issued a decision \((.+)\) on your first appeal (.+)\.$/);
  if (decided) return `FAA ने आपकी प्रथम अपील ${decided[2]} पर निर्णय जारी किया: ${outcomeLabel(decided[1], lang)}।`;
  const overdue = message.match(/^(.+) has exceeded its statutory deadline \((.+)\) and is marked as deemed refusal under Section 7\(2\)\.$/);
  if (overdue) return `आवेदन ${overdue[1]} की वैधानिक समय-सीमा (${overdue[2]}) समाप्त हो गई है और इसे धारा 7(2) के अंतर्गत मानी गई अस्वीकृति के रूप में चिह्नित किया गया है।`;
  return message;
}

export const MESSAGES = {
  en: {
    navTrack: "Track a request",
    navHow: "How it works",
    navSignIn: "Sign in",
    navGetStarted: "Get started",
    footerNote: "Simulated public information workspace aligned with RTI Act, 2005. AI assists officers; it never makes final decisions.",
    heroBadge: "Simulated RTI Portal · Aligned with RTI Act, 2005",
    heroTitle1: "Ask with confidence.",
    heroTitle2: "Stay in the know.",
    heroSub: "Submit and track simulated RTI applications, statutory deadlines, BPL fee exemptions, and Section 19 first appeals in one workspace. This is a demonstration environment, not an official government portal.",
    heroStart: "Start an application",
    heroTrack: "Track a request",
    signOut: "Sign out",
    hello: "Hello",
    applications: "Applications",
    newApplication: "New application",
    administration: "Administration",
    responseNotifications: "Response notifications",
    noAppsYet: "No applications yet.",
    deptPending: "Department pending",
    liveWorkspace: "LIVE WORKSPACE",
    submitRtiTitle: "Submit an RTI application",
    submitRtiSub: "Be specific about the records or information you seek.",
    subject: "Subject",
    requestDetails: "Request details",
    mobileNumber: "Mobile number",
    submitBtn: "Submit application",
    aiAssistTitle: "Optional AI check & routing suggestion",
    aiAssistSub: "AI suggestions are advisory only. You can edit, ignore, or submit without AI.",
    getAiSuggestions: "Get AI suggestions",
    checking: "Checking...",
    advisoryRewrite: "Advisory rewrite suggestion",
    advisoryDept: "Advisory department suggestion",
    useRewrite: "Use suggested rewrite",
    keepOriginal: "Keep my original text",
    acceptDept: "Accept suggested department",
    ignoreDept: "Ignore (manual review)",
    lifeLibertyLabel: "Request 48-hour processing (Life or Liberty — Section 7(1))",
    lifeLibertySub: "Subject to PIO review and approval.",
    bplLabel: "Claim Below Poverty Line (BPL) fee exemption (Section 7(5))",
    backToApps: "← Back to applications",
    statutoryDeadline: "Statutory deadline",
    deemedRefusal: "Deemed refusal (overdue)",
    feePaused: "Paused (awaiting fee)",
    completed: "Completed",
    duePrefix: "Due",
    officialResponse: "Official response",
    downloadPdf: "Download response PDF",
    caseDocuments: "Case documents",
    supportingDocuments: "Supporting documents",
    officerRecord: "Officer record",
    citizenFile: "Citizen file",
    includedInReply: "Included in reply",
    legacyRecord: "Legacy record",
    uploadOfficerRecord: "Upload officer record",
    addSupportingDoc: "Add supporting document",
    download: "Download",
    timeline: "Application timeline",
    pioControlsTitle: "Statutory workflow controls (PIO)",
    markApio: "Mark received via APIO (+5d)",
    clearApio: "Clear APIO receipt",
    verifyBpl: "Verify BPL (Fee Exempt)",
    rejectBpl: "Reject BPL",
    thirdPartyTitle: "Third-party consultation (Section 11)",
    send5DayNotice: "Send 5-day notice",
    recordActualReceipt: "Record actual notice receipt today",
    recordTpResponse: "Record third-party response",
    feeNoticeTitle: "Additional-fee notice & pause",
    issueFeeNotice: "Issue fee notice",
    recordFeePayment: "Record fee payment & resume clock",
    transferTitle: "Transfer under Section 6(3)",
    transferBtn: "Transfer application",
    confirmRecipientReceipt: "Confirm recipient receipt",
    aiOfficerTitle: "AI officer workspace",
    aiOfficerSub: "AI output is advisory and uses only officer-supplied records as evidence. Review, edit, and approve before issue.",
    generateDraft: "Generate evidence-based draft",
    pioDecisionTitle: "PIO Decision Record (Sections 7–11)",
    approveIssue: "Approve & issue decision",
    regenerate: "Regenerate",
    firstAppealTitle: "First Appeal (Section 19)",
    fileFirstAppeal: "File First Appeal (Section 19)",
    fileAppealSub: "You may appeal within 30 days of the decision or deemed refusal, or provide a sufficient cause if filing late.",
    submitAppeal: "Submit first appeal",
    faaTitle: "FIRST APPELLATE AUTHORITY",
    appealsQueue: "First Appeals Queue",
    noAppealsYet: "No first appeals assigned to your authority yet.",
    backToAppeals: "← Back to appeals queue",
    appealWindow: "Appeal decision window",
    appellantGrounds: "Appellant grounds",
    originalRequest: "Original RTI request",
    pioResponseLabel: "PIO response",
    noPioResponse: "No response issued by PIO (deemed refusal / pending).",
    relevantFiles: "Relevant reply & citizen files",
    faaControls: "FAA Review & Decision Controls",
    assignToMe: "Assign to me & mark under review",
    lateAdmissionTitle: "Late appeal admission decision (Section 19(1) proviso)",
    admitLate: "Admit late appeal",
    rejectLate: "Reject as time-barred",
    extendTitle: "Extend decision period from 30 to 45 days (Section 19(6))",
    extendBtn: "Extend to 45 days",
    issueOrderTitle: "Issue reasoned FAA order",
    issueOrderBtn: "Issue FAA order",
    issuedOrderTitle: "Issued FAA Order",
    appealTimeline: "Appeal timeline",
    appealDays: "days",
    extendedWithReasons: "(extended with reasons)",
    overdueSuffix: "— OVERDUE",
    lateFilingCause: "Late filing cause:",
    admitted: "Admitted",
    rejected: "Rejected",
    lateAdmissionReasonPlaceholder: "Reason for admitting or rejecting late appeal (min 5 chars)",
    extensionReasonPlaceholder: "Written reason for extension (min 5 chars)",
    faaOrderPlaceholder: "Write reasoned First Appellate Authority order (min 20 chars)",
    adminTitle: "Administration",
    adminSub: "Manage access, authorities, departments, case reassignment, and operational visibility.",
    backPortal: "← Portal",
    manageAuthorities: "Manage Authorities & Departments",
    runDeadlineCheck: "Run deadline & alert check",
    usersPiosFaas: "Users, PIOs & FAAs",
    caseReassignTitle: "Case assignment & reassignment",
    needsAssignment: "Needs assignment",
    allOpenCases: "All open cases",
    firstAppealsOverview: "First Appeals Overview",
    authoritiesTitle: "Public Authorities & Departments",
    authoritiesSub: "Create and manage active public authorities and their departments for RTI routing and staff assignment.",
    backAdmin: "← Administration",
    addAuthority: "Add Public Authority",
    createAuthority: "Create Authority",
    addDepartment: "Add Department",
    createDepartment: "Create Department",
    aiUnavailable: "AI assistance is unavailable right now. You can submit your application directly.",
    docUploaded: "Document uploaded securely.",
    officerRecordUploaded: "Officer record uploaded securely.",
    aiDraftGenerated: "AI draft generated for officer review.",
    caseWorkflowUpdated: "Case workflow updated.",
    officialResponseIssued: "Official response approved and issued.",
    statTotal: "Total",
    statAwaitingResponse: "Awaiting response",
    statPublished: "Published",
    mobilePlaceholder: "10-digit mobile number",
    lifeLibertyReasonPlaceholder: "Briefly explain why the information concerns life or liberty",
    bplCardPlaceholder: "BPL card / certificate number (you may also upload proof)",
    noActiveDeptMatched: "No active department matched; your application will go to manual review.",
    firstAppealFiled: "First appeal filed.",
    firstAppealUpdated: "First appeal updated.",
    noAuthorityAssigned: "No authority assigned",
    overdue: "Overdue",
    daysShort: "d",
    apioReceiptRecorded: "APIO receipt recorded (+5 days).",
    lifeLibertyStatus: "Life or Liberty:",
    transferredOn: "Transferred under Section 6(3) on",
    recipientReceivedOn: "recipient received",
    additionalFeeNotices: "Additional-fee notices:",
    feeWaived: "waived",
    feePaid: "paid",
    feeUnpaid: "unpaid",
    bplStatusLabel: "BPL status:",
    bplVerified: "Verified — Fee Exempt (Section 7(5))",
    bplClaimedPending: "Claimed — pending PIO verification",
    tpConsultation: "Section 11 third-party consultation",
    tpNoticed: "noticed",
    tpResponded: "responded",
    tpConsented: "consented",
    tpObjected: "objected",
    tpResponseDue: "response due",
    decisionOutcome: "Decision outcome:",
    exemptionsInvoked: "Exemptions invoked:",
    supportingFacts: "Supporting facts:",
    decisionReasons: "Reasons:",
    publicInterestAnalysis: "Public-interest analysis (Section 8(2)):",
    severabilityNote: "Severability (Section 10):",
    decidingOfficer: "Deciding officer:",
    appealRights: "Appeal rights:",
    publishedPrefix: "Published",
    appealGroundsPlaceholder: "State grounds for first appeal (min 15 chars)",
    appealLateCausePlaceholder: "Sufficient cause if filing after 30 days (optional)",
    trackingEyebrow: "APPLICATION TRACKING",
    trackingTitle: "Track an RTI application",
    trackBtn: "Track",
    trackSignIn: "Sign in to track this application.",
    trackForbidden: "This reference belongs to another citizen.",
    trackNotFound: "Application not found.",
    referenceLabel: "Reference",
    departmentLabel: "Department",
    statusLabelText: "Status",
    submittedAtLabel: "Submitted",
    lastUpdatedLabel: "Last updated",
  },
  hi: {
    navTrack: "आवेदन ट्रैक करें",
    navHow: "प्रक्रिया",
    navSignIn: "साइन इन",
    navGetStarted: "शुरू करें",
    footerNote: "आरटीआई अधिनियम, 2005 के अनुरूप सिम्युलेटेड सार्वजनिक सूचना कार्यक्षेत्र। AI अधिकारियों की सहायता करता है; अंतिम निर्णय नहीं लेता।",
    heroBadge: "सिम्युलेटेड आरटीआई पोर्टल · आरटीआई अधिनियम, 2005 के अनुरूप",
    heroTitle1: "विश्वास के साथ पूछें।",
    heroTitle2: "हर अपडेट से जुड़े रहें।",
    heroSub: "एक ही कार्यक्षेत्र में सिम्युलेटेड आरटीआई आवेदन, वैधानिक समय-सीमा, BPL शुल्क छूट और धारा 19 प्रथम अपील दर्ज व ट्रैक करें। यह एक डेमो/सिमुलेशन वातावरण है, आधिकारिक सरकारी पोर्टल नहीं।",
    heroStart: "नया आवेदन शुरू करें",
    heroTrack: "आवेदन ट्रैक करें",
    signOut: "साइन आउट",
    hello: "नमस्ते",
    applications: "आवेदन",
    newApplication: "नया आवेदन",
    administration: "प्रशासन",
    responseNotifications: "उत्तर सूचनाएं",
    noAppsYet: "अभी कोई आवेदन नहीं है।",
    deptPending: "विभाग लंबित",
    liveWorkspace: "सक्रिय कार्यक्षेत्र",
    submitRtiTitle: "आरटीआई आवेदन जमा करें",
    submitRtiSub: "आप जिस अभिलेख या जानकारी को चाहते हैं, उसका स्पष्ट विवरण दें।",
    subject: "विषय",
    requestDetails: "अनुरोध का विवरण",
    mobileNumber: "मोबाइल नंबर",
    submitBtn: "आवेदन जमा करें",
    aiAssistTitle: "वैकल्पिक AI जांच व विभाग सुझाव",
    aiAssistSub: "AI सुझाव केवल सलाहकारी हैं। आप संपादित, अनदेखा या AI के बिना जमा कर सकते हैं।",
    getAiSuggestions: "AI सुझाव प्राप्त करें",
    checking: "जांच हो रही है...",
    advisoryRewrite: "सलाहकारी पुनर्लेखन सुझाव",
    advisoryDept: "सलाहकारी विभाग सुझाव",
    useRewrite: "सुझाया गया पाठ उपयोग करें",
    keepOriginal: "मेरा मूल पाठ रखें",
    acceptDept: "सुझाया गया विभाग स्वीकार करें",
    ignoreDept: "अनदेखा करें (मैनुअल समीक्षा)",
    lifeLibertyLabel: "48-घंटे की प्रक्रिया का अनुरोध (जीवन या स्वतंत्रता — धारा 7(1))",
    lifeLibertySub: "PIO की समीक्षा और स्वीकृति के अधीन।",
    bplLabel: "गरीबी रेखा से नीचे (BPL) शुल्क छूट का दावा करें (धारा 7(5))",
    backToApps: "← आवेदनों पर वापस जाएं",
    statutoryDeadline: "वैधानिक समय-सीमा",
    deemedRefusal: "मानी गई अस्वीकृति (अवधि समाप्त)",
    feePaused: "विराम (शुल्क प्रतीक्षारत)",
    completed: "पूर्ण",
    duePrefix: "अंतिम तिथि",
    officialResponse: "आधिकारिक उत्तर",
    downloadPdf: "उत्तर PDF डाउनलोड करें",
    caseDocuments: "प्रकरण दस्तावेज़",
    supportingDocuments: "सहायक दस्तावेज़",
    officerRecord: "अधिकारी अभिलेख",
    citizenFile: "नागरिक फ़ाइल",
    includedInReply: "उत्तर में संलग्न",
    legacyRecord: "पुराना अभिलेख",
    uploadOfficerRecord: "अधिकारी अभिलेख अपलोड करें",
    addSupportingDoc: "सहायक दस्तावेज़ जोड़ें",
    download: "डाउनलोड",
    timeline: "आवेदन समयरेखा",
    pioControlsTitle: "वैधानिक कार्यप्रवाह नियंत्रण (PIO)",
    markApio: "APIO रसीद चिह्नित करें (+5 दिन)",
    clearApio: "APIO रसीद हटाएं",
    verifyBpl: "BPL सत्यापित करें (शुल्क मुक्त)",
    rejectBpl: "BPL अस्वीकार करें",
    thirdPartyTitle: "तृतीय-पक्ष परामर्श (धारा 11)",
    send5DayNotice: "5-दिवसीय नोटिस भेजें",
    recordActualReceipt: "नोटिस प्राप्ति तिथि आज दर्ज करें",
    recordTpResponse: "तृतीय-पक्ष उत्तर दर्ज करें",
    feeNoticeTitle: "अतिरिक्त-शुल्क नोटिस व विराम",
    issueFeeNotice: "शुल्क नोटिस जारी करें",
    recordFeePayment: "शुल्क भुगतान दर्ज करें व समय शुरू करें",
    transferTitle: "धारा 6(3) के अंतर्गत स्थानांतरण",
    transferBtn: "आवेदन स्थानांतरित करें",
    confirmRecipientReceipt: "प्राप्तकर्ता रसीद पुष्टि करें",
    aiOfficerTitle: "AI अधिकारी कार्यक्षेत्र",
    aiOfficerSub: "AI आउटपुट सलाहकारी है और साक्ष्य के रूप में केवल अधिकारी-प्रदत्त अभिलेखों का उपयोग करता है।",
    generateDraft: "साक्ष्य-आधारित प्रारूप बनाएं",
    pioDecisionTitle: "PIO निर्णय रिकॉर्ड (धारा 7–11)",
    approveIssue: "निर्णय स्वीकृत व जारी करें",
    regenerate: "पुनः बनाएं",
    firstAppealTitle: "प्रथम अपील (धारा 19)",
    fileFirstAppeal: "प्रथम अपील दायर करें (धारा 19)",
    fileAppealSub: "निर्णय या मानी गई अस्वीकृति के 30 दिनों के भीतर अपील दायर करें, या विलंब का पर्याप्त कारण लिखें।",
    submitAppeal: "प्रथम अपील जमा करें",
    faaTitle: "प्रथम अपीलीय प्राधिकारी (FAA)",
    appealsQueue: "प्रथम अपील सूची",
    noAppealsYet: "आपके प्राधिकरण को अभी कोई प्रथम अपील आवंटित नहीं हुई है।",
    backToAppeals: "← अपील सूची पर वापस जाएं",
    appealWindow: "अपील निर्णय अवधि",
    appellantGrounds: "अपीलकर्ता के आधार",
    originalRequest: "मूल आरटीआई अनुरोध",
    pioResponseLabel: "PIO का उत्तर",
    noPioResponse: "PIO द्वारा कोई उत्तर जारी नहीं (मानी गई अस्वीकृति / लंबित)।",
    relevantFiles: "संबंधित उत्तर व नागरिक फ़ाइलें",
    faaControls: "FAA समीक्षा व निर्णय नियंत्रण",
    assignToMe: "स्वयं को आवंटित करें व समीक्षा शुरू करें",
    lateAdmissionTitle: "विलंबित अपील स्वीकृति निर्णय (धारा 19(1) परंतुक)",
    admitLate: "विलंबित अपील स्वीकार करें",
    rejectLate: "समय-बाधित मानकर अस्वीकार करें",
    extendTitle: "निर्णय अवधि 30 से 45 दिन बढ़ाएं (धारा 19(6))",
    extendBtn: "45 दिन तक बढ़ाएं",
    issueOrderTitle: "सकारण FAA आदेश जारी करें",
    issueOrderBtn: "FAA आदेश जारी करें",
    issuedOrderTitle: "जारी किया गया FAA आदेश",
    appealTimeline: "अपील समयरेखा",
    appealDays: "दिन",
    extendedWithReasons: "(सकारण विस्तारित)",
    overdueSuffix: "— अवधि समाप्त",
    lateFilingCause: "विलंब का कारण:",
    admitted: "स्वीकृत",
    rejected: "अस्वीकृत",
    lateAdmissionReasonPlaceholder: "विलंबित अपील स्वीकार या अस्वीकार करने का कारण (न्यूनतम 5 अक्षर)",
    extensionReasonPlaceholder: "विस्तार का लिखित कारण (न्यूनतम 5 अक्षर)",
    faaOrderPlaceholder: "प्रथम अपीलीय प्राधिकारी का सकारण आदेश लिखें (न्यूनतम 20 अक्षर)",
    adminTitle: "प्रशासन",
    adminSub: "पहुंच, प्राधिकरण, विभाग, प्रकरण पुनः आवंटन और परिचालन स्थिति प्रबंधित करें।",
    backPortal: "← पोर्टल",
    manageAuthorities: "प्राधिकरण व विभाग प्रबंधित करें",
    runDeadlineCheck: "समय-सीमा व अलर्ट जांच चलाएं",
    usersPiosFaas: "उपयोगकर्ता, PIO व FAA",
    caseReassignTitle: "प्रकरण आवंटन व पुनः आवंटन",
    needsAssignment: "आवंटन आवश्यक",
    allOpenCases: "सभी खुले प्रकरण",
    firstAppealsOverview: "प्रथम अपील अवलोकन",
    authoritiesTitle: "सार्वजनिक प्राधिकरण व विभाग",
    authoritiesSub: "आरटीआई रूटिंग और कर्मचारी आवंटन के लिए सक्रिय प्राधिकरण व विभाग प्रबंधित करें।",
    backAdmin: "← प्रशासन",
    addAuthority: "सार्वजनिक प्राधिकरण जोड़ें",
    createAuthority: "प्राधिकरण बनाएं",
    addDepartment: "विभाग जोड़ें",
    createDepartment: "विभाग बनाएं",
    aiUnavailable: "AI सहायता अभी उपलब्ध नहीं है। आप अपना आवेदन सीधे जमा कर सकते हैं।",
    docUploaded: "दस्तावेज़ सुरक्षित रूप से अपलोड हो गया।",
    officerRecordUploaded: "अधिकारी अभिलेख सुरक्षित रूप से अपलोड हो गया।",
    aiDraftGenerated: "अधिकारी समीक्षा के लिए AI प्रारूप तैयार किया गया।",
    caseWorkflowUpdated: "प्रकरण कार्यप्रवाह अपडेट किया गया।",
    officialResponseIssued: "आधिकारिक उत्तर स्वीकृत व जारी किया गया।",
    statTotal: "कुल",
    statAwaitingResponse: "उत्तर प्रतीक्षारत",
    statPublished: "प्रकाशित",
    mobilePlaceholder: "10 अंकों का मोबाइल नंबर",
    lifeLibertyReasonPlaceholder: "संक्षेप में बताएं कि जानकारी जीवन या स्वतंत्रता से क्यों संबंधित है",
    bplCardPlaceholder: "BPL कार्ड / प्रमाण-पत्र संख्या (आप प्रमाण भी अपलोड कर सकते हैं)",
    noActiveDeptMatched: "कोई सक्रिय विभाग मेल नहीं खाया; आपका आवेदन मैनुअल समीक्षा के लिए जाएगा।",
    firstAppealFiled: "प्रथम अपील दायर की गई।",
    firstAppealUpdated: "प्रथम अपील अपडेट की गई।",
    noAuthorityAssigned: "कोई प्राधिकरण आवंटित नहीं",
    overdue: "अवधि समाप्त",
    daysShort: "दिन",
    apioReceiptRecorded: "APIO रसीद दर्ज (+5 दिन)।",
    lifeLibertyStatus: "जीवन या स्वतंत्रता:",
    transferredOn: "धारा 6(3) के अंतर्गत स्थानांतरित:",
    recipientReceivedOn: "प्राप्तकर्ता द्वारा प्राप्त",
    additionalFeeNotices: "अतिरिक्त-शुल्क नोटिस:",
    feeWaived: "माफ़",
    feePaid: "भुगतान पूर्ण",
    feeUnpaid: "अवैतनिक",
    bplStatusLabel: "BPL स्थिति:",
    bplVerified: "सत्यापित — शुल्क मुक्त (धारा 7(5))",
    bplClaimedPending: "दावा किया गया — PIO सत्यापन लंबित",
    tpConsultation: "धारा 11 तृतीय-पक्ष परामर्श",
    tpNoticed: "नोटिस तिथि",
    tpResponded: "उत्तर प्राप्त",
    tpConsented: "सहमति दी",
    tpObjected: "आपत्ति की",
    tpResponseDue: "उत्तर देय तिथि",
    decisionOutcome: "निर्णय परिणाम:",
    exemptionsInvoked: "लागू छूट खंड:",
    supportingFacts: "सहायक तथ्य:",
    decisionReasons: "कारण:",
    publicInterestAnalysis: "जनहित विश्लेषण (धारा 8(2)):",
    severabilityNote: "पृथक्करणीयता (धारा 10):",
    decidingOfficer: "निर्णायक अधिकारी:",
    appealRights: "अपील अधिकार:",
    publishedPrefix: "प्रकाशित",
    appealGroundsPlaceholder: "प्रथम अपील के आधार लिखें (न्यूनतम 15 अक्षर)",
    appealLateCausePlaceholder: "यदि 30 दिन बाद दायर कर रहे हैं तो पर्याप्त कारण लिखें (वैकल्पिक)",
    trackingEyebrow: "आवेदन ट्रैकिंग",
    trackingTitle: "आरटीआई आवेदन ट्रैक करें",
    trackBtn: "ट्रैक करें",
    trackSignIn: "इस आवेदन को ट्रैक करने के लिए साइन इन करें।",
    trackForbidden: "यह संदर्भ संख्या किसी अन्य नागरिक की है।",
    trackNotFound: "आवेदन नहीं मिला।",
    referenceLabel: "संदर्भ संख्या",
    departmentLabel: "विभाग",
    statusLabelText: "स्थिति",
    submittedAtLabel: "प्रस्तुत तिथि",
    lastUpdatedLabel: "अंतिम अपडेट",
  },
};

export function t(lang, key) {
  const l = normalizeLang(lang);
  return MESSAGES[l]?.[key] || MESSAGES.en[key] || key;
}
