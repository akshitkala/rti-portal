import test from "node:test";
import assert from "node:assert/strict";
import {
  canViewDocument,
  filterVisibleDocuments,
  findApplicationDocument,
  getDocumentSource,
  sanitizeApplicationForUser,
  selectEvidenceDocuments,
} from "../lib/documents.js";

const citizenA = { id: "cit-1", role: "citizen" };
const citizenB = { id: "cit-2", role: "citizen" };
const managingOfficer = {
  id: "off-1",
  role: "officer",
  authority: "auth-1",
  departmentId: "dept-1",
};
const otherOfficer = {
  id: "off-2",
  role: "officer",
  authority: "auth-1",
  departmentId: "dept-2",
};
const faaUser = { id: "faa-1", role: "faa", authority: "auth-1" };
const adminUser = { id: "adm-1", role: "admin" };

const legacyCitizenDoc = {
  path: "legacy-1.pdf",
  originalName: "legacy-request.pdf",
  extractedText: "Legacy citizen attachment text",
};
const citizenDoc = {
  _id: "doc-cit",
  gridfsId: "grid-cit",
  originalName: "citizen-id.pdf",
  source: "citizen",
  extractedText: "Citizen uploaded text",
};
const privateOfficerDoc = {
  _id: "doc-off-priv",
  gridfsId: "grid-off-priv",
  originalName: "internal-note.pdf",
  source: "officer",
  includeInReply: false,
  extractedText: "Internal officer note",
};
const includedOfficerDoc = {
  _id: "doc-off-inc",
  gridfsId: "grid-off-inc",
  originalName: "reply-annex.pdf",
  source: "officer",
  includeInReply: true,
  extractedText: "Official annex text",
};

const openApp = {
  _id: "app-1",
  citizen: "cit-1",
  authority: "auth-1",
  departmentId: "dept-1",
  status: "under_review",
  documents: [legacyCitizenDoc, citizenDoc, privateOfficerDoc, includedOfficerDoc],
};

const issuedApp = {
  ...openApp,
  status: "response_published",
  officialResponse: { body: "Official response body with sufficient length." },
};

test("missing source defaults to citizen", () => {
  assert.equal(getDocumentSource(legacyCitizenDoc), "citizen");
  assert.equal(getDocumentSource(citizenDoc), "citizen");
  assert.equal(getDocumentSource(privateOfficerDoc), "officer");
});

test("citizen can view own citizen files and only included officer records after reply is issued", () => {
  assert.equal(canViewDocument(citizenA, openApp, legacyCitizenDoc), true);
  assert.equal(canViewDocument(citizenA, openApp, citizenDoc), true);
  assert.equal(canViewDocument(citizenA, openApp, privateOfficerDoc), false);
  // Even if includeInReply is true, it stays private until reply is issued
  assert.equal(canViewDocument(citizenA, openApp, includedOfficerDoc), false);

  const visibleOpen = filterVisibleDocuments(citizenA, openApp);
  assert.deepEqual(
    visibleOpen.map((d) => d.originalName),
    ["legacy-request.pdf", "citizen-id.pdf"]
  );

  // After reply is issued, included officer record becomes visible, private stays hidden
  assert.equal(canViewDocument(citizenA, issuedApp, privateOfficerDoc), false);
  assert.equal(canViewDocument(citizenA, issuedApp, includedOfficerDoc), true);
  const visibleIssued = filterVisibleDocuments(citizenA, issuedApp);
  assert.deepEqual(
    visibleIssued.map((d) => d.originalName),
    ["legacy-request.pdf", "citizen-id.pdf", "reply-annex.pdf"]
  );

  // Another citizen cannot view any document
  assert.equal(canViewDocument(citizenB, issuedApp, citizenDoc), false);
  assert.equal(canViewDocument(citizenB, issuedApp, includedOfficerDoc), false);
});

test("managing officer and admin can access all case files; other officers and FAA are blocked", () => {
  assert.equal(canViewDocument(managingOfficer, openApp, citizenDoc), true);
  assert.equal(canViewDocument(managingOfficer, openApp, privateOfficerDoc), true);
  assert.equal(canViewDocument(adminUser, openApp, privateOfficerDoc), true);

  assert.equal(canViewDocument(otherOfficer, openApp, citizenDoc), false);
  assert.equal(canViewDocument(otherOfficer, openApp, privateOfficerDoc), false);
  assert.equal(canViewDocument(faaUser, openApp, citizenDoc), false);
  assert.equal(canViewDocument(faaUser, openApp, privateOfficerDoc), false);
});

test("findApplicationDocument ensures requested download belongs to the application", () => {
  assert.equal(findApplicationDocument(openApp, "doc-cit"), citizenDoc);
  assert.equal(findApplicationDocument(openApp, "grid-off-priv"), privateOfficerDoc);
  assert.equal(findApplicationDocument(openApp, "doc-from-other-app"), null);
});

test("AI drafting evidence selection includes only officer-supplied records with extractedText", () => {
  const evidence = selectEvidenceDocuments({
    documents: [
      legacyCitizenDoc,
      citizenDoc,
      privateOfficerDoc,
      includedOfficerDoc,
      { _id: "doc-adm", source: "admin", originalName: "admin-upload.pdf", extractedText: "Admin uploaded text" },
      { _id: "doc-off-img", source: "officer", originalName: "scan.png", extractedText: "" },
    ],
  });

  assert.deepEqual(
    evidence.map((d) => d.originalName),
    ["internal-note.pdf", "reply-annex.pdf"]
  );
  assert.equal(getDocumentSource({ source: "admin" }), "admin");
});

test("sanitizeApplicationForUser hides private officer ai.draft, ai.sources, and un-included docs from citizens", () => {
  const sanitized = sanitizeApplicationForUser(citizenA, {
    ...issuedApp,
    ai: {
      summary: "Citizen summary",
      draft: "Private internal draft",
      sources: ["internal-note.pdf"],
    },
  });

  assert.equal(sanitized.ai.summary, "Citizen summary");
  assert.equal(sanitized.ai.draft, undefined);
  assert.equal(sanitized.ai.sources, undefined);
  assert.deepEqual(
    sanitized.documents.map((d) => d.originalName),
    ["legacy-request.pdf", "citizen-id.pdf", "reply-annex.pdf"]
  );
});
