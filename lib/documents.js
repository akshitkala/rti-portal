import { canManageApplication } from "./permissions.js";

const ISSUED_STATUSES = new Set(["response_published", "approved", "closed"]);

export function getDocumentSource(doc) {
  if (doc?.source === "officer") return "officer";
  if (doc?.source === "admin") return "admin";
  return "citizen";
}

export function isIssuedReply(application) {
  return Boolean(application?.officialResponse?.body) || ISSUED_STATUSES.has(application?.status);
}

export function canViewDocument(user, application, doc) {
  if (!user || !application || !doc) return false;

  if (user.role === "citizen") {
    const citizenId = application.citizen?._id ? String(application.citizen._id) : String(application.citizen || "");
    if (!citizenId || citizenId !== String(user.id)) return false;
    if (getDocumentSource(doc) === "citizen") return true;
    return Boolean(doc.includeInReply) && isIssuedReply(application);
  }

  return canManageApplication(user, application);
}

export function filterVisibleDocuments(user, application) {
  if (!user || !application) return [];
  return (application.documents || []).filter((doc) => canViewDocument(user, application, doc));
}

export function sanitizeApplicationForUser(user, application) {
  if (!user || !application) return application;
  const base = { ...application, documents: filterVisibleDocuments(user, application) };
  if (user.role === "citizen" && base.ai) {
    const { draft, sources, ...publicAi } = base.ai;
    base.ai = publicAi;
  }
  return base;
}

export function selectEvidenceDocuments(application) {
  return (application?.documents || []).filter(
    (doc) => getDocumentSource(doc) === "officer" && Boolean(doc.extractedText)
  );
}

export function findApplicationDocument(application, docId) {
  if (!application || !docId) return null;
  const target = String(docId);
  return (
    (application.documents || []).find(
      (doc) =>
        (doc._id && String(doc._id) === target) ||
        (doc.gridfsId && String(doc.gridfsId) === target)
    ) || null
  );
}
