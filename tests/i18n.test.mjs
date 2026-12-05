import test from "node:test";
import assert from "node:assert/strict";
import {
  MESSAGES,
  decisionStatusLabel,
  formatDateLocale,
  outcomeLabel,
  rolePortalLabel,
  slaLabelLocale,
  statusLabel,
  t,
  translateApiMessage,
  translateCitizenNotification,
  translateTimelineMessage,
} from "../lib/i18n.js";

test("Hindi and English translations cover statuses, outcomes, SLAs, dates, timeline, and API validation messages", () => {
  assert.equal(statusLabel("under_review", "en"), "Under review");
  assert.equal(statusLabel("under_review", "hi"), "समीक्षाधीन");
  assert.equal(statusLabel("late_pending_admission", "hi"), "विलंबित — स्वीकृति लंबित");

  assert.equal(outcomeLabel("partial_disclosure", "hi"), "आंशिक प्रकटीकरण (धारा 10)");
  assert.equal(outcomeLabel("remanded", "hi"), "PIO को पुनर्विचार हेतु प्रेषित");

  assert.equal(slaLabelLocale({ lifeOrLibertyApproved: true, apioApplied: true }, "hi"), "48 घंटे + 5 दिन APIO");
  assert.equal(slaLabelLocale({ hasThirdParty: true, apioApplied: false }, "hi"), "40 दिन (धारा 11 तृतीय-पक्ष)");

  assert.equal(t("hi", "downloadPdf"), "उत्तर PDF डाउनलोड करें");
  assert.match(translateApiMessage("FORBIDDEN", "hi"), /अनुमति नहीं/);
  assert.equal(translateTimelineMessage("Application submitted", "hi"), "आवेदन प्रस्तुत");
  assert.match(formatDateLocale("2026-01-15T10:00:00.000Z", "hi"), /2026/);
});

test("Citizen, FAA, and tracking Hindi translations cover all message keys and role/decision helpers", () => {
  assert.deepEqual(Object.keys(MESSAGES.hi).sort(), Object.keys(MESSAGES.en).sort());

  for (const key of Object.keys(MESSAGES.en)) {
    assert.ok(typeof MESSAGES.hi[key] === "string" && MESSAGES.hi[key].trim().length > 0, `Missing hi translation for ${key}`);
  }

  assert.equal(rolePortalLabel("citizen", "en"), "CITIZEN PORTAL");
  assert.equal(rolePortalLabel("citizen", "hi"), "नागरिक पोर्टल");
  assert.equal(decisionStatusLabel("pending", "hi"), "लंबित");
  assert.equal(decisionStatusLabel("approved", "hi"), "स्वीकृत");
  assert.equal(decisionStatusLabel("rejected", "hi"), "अस्वीकृत");

  assert.equal(t("hi", "statTotal"), "कुल");
  assert.equal(t("hi", "firstAppealFiled"), "प्रथम अपील दायर की गई।");
  assert.equal(t("hi", "firstAppealUpdated"), "प्रथम अपील अपडेट की गई।");
  assert.equal(t("hi", "lateAdmissionReasonPlaceholder"), "विलंबित अपील स्वीकार या अस्वीकार करने का कारण (न्यूनतम 5 अक्षर)");
  assert.equal(t("hi", "noAuthorityAssigned"), "कोई प्राधिकरण आवंटित नहीं");
  assert.equal(t("hi", "overdue"), "अवधि समाप्त");
  assert.equal(t("hi", "trackingTitle"), "आरटीआई आवेदन ट्रैक करें");

  assert.equal(translateApiMessage("Action failed", "hi"), "कार्रवाई विफल रही।");
  assert.equal(translateApiMessage("Could not file appeal", "hi"), "प्रथम अपील दायर नहीं की जा सकी।");
  assert.equal(translateCitizenNotification("A response has been issued for RTI-123.", "hi"), "आपके आवेदन RTI-123 के लिए उत्तर जारी किया गया है।");
  assert.equal(translateCitizenNotification("Your first appeal FAA-123 has been admitted for review.", "hi"), "आपकी प्रथम अपील FAA-123 समीक्षा के लिए स्वीकार की गई है।");
  assert.equal(translateCitizenNotification("FAA issued a decision (upheld) on your first appeal FAA-123.", "hi"), "FAA ने आपकी प्रथम अपील FAA-123 पर निर्णय जारी किया: पुष्ट (बरकरार)।");
  assert.equal(translateCitizenNotification("Unknown notification", "hi"), "Unknown notification");
});
