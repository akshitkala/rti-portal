import { connectDb } from "@/lib/db";
import { Appeal, Application, Authority, Department, Notification } from "@/lib/models";
import { applicationScopeQuery, canManageApplication } from "@/lib/permissions";
import { getDocumentSource, isIssuedReply, sanitizeApplicationForUser } from "@/lib/documents";
import { computeDeadlineState } from "@/lib/deadlines";
import { appealScopeQuery, computeAppealDeadlineState } from "@/lib/appeals";

function serialize(value) {
  return JSON.parse(JSON.stringify(value));
}

function relevantAppealDocuments(app) {
  if (!app) return [];
  return (app.documents || []).filter(
    (doc) => getDocumentSource(doc) === "citizen" || (Boolean(doc.includeInReply) && isIssuedReply(app))
  );
}

export async function getPortalInitialData(user) {
  await connectDb();
  const isOfficer = user.role !== "citizen";

  const [rawApps, rawAppeals, rawNotifs, rawAuthorities, rawDepartments] = await Promise.all([
    Application.find(applicationScopeQuery(user))
      .select("-ai.embedding -documents.embedding -documents.extractedText")
      .populate("citizen", "name email")
      .populate("assignedOfficer", "name")
      .populate("authority", "name")
      .populate("departmentId", "name")
      .sort({ updatedAt: -1 })
      .limit(100)
      .lean(),
    isOfficer
      ? Promise.resolve([])
      : Appeal.find(appealScopeQuery(user))
          .populate("application", "reference subject body status officialResponse documents department createdAt receivedAt")
          .populate("citizen", "name email")
          .populate("authority", "name")
          .populate("assignedFaa", "name")
          .sort({ updatedAt: -1 })
          .limit(100)
          .lean(),
    Notification.find({ recipient: user.id }).sort({ createdAt: -1 }).limit(20).lean(),
    isOfficer ? Authority.find({ active: true }).select("name address").sort({ name: 1 }).lean() : Promise.resolve([]),
    isOfficer ? Department.find({ active: true }).select("name authority description").sort({ name: 1 }).lean() : Promise.resolve([]),
  ]);

  const scopedApps = isOfficer ? rawApps.filter((app) => canManageApplication(user, app)) : rawApps;
  const applications = scopedApps.map((app) => ({
    ...sanitizeApplicationForUser(user, app),
    deadline: computeDeadlineState(app),
  }));

  const appeals = rawAppeals.map((appeal) => ({
    ...appeal,
    application: appeal.application
      ? { ...appeal.application, documents: relevantAppealDocuments(appeal.application) }
      : null,
    deadline: computeAppealDeadlineState(appeal),
  }));

  return serialize({
    applications,
    appeals,
    notifications: rawNotifs,
    authorities: rawAuthorities,
    departments: rawDepartments,
  });
}

export async function getFaaInitialData(user) {
  await connectDb();
  const [rawAppeals, authority] = await Promise.all([
    Appeal.find(appealScopeQuery(user))
      .populate("application", "reference subject body status officialResponse documents department createdAt receivedAt")
      .populate("citizen", "name email")
      .populate("authority", "name")
      .populate("assignedFaa", "name")
      .sort({ updatedAt: -1 })
      .limit(100)
      .lean(),
    user.authority ? Authority.findById(user.authority).select("name address").lean() : Promise.resolve(null),
  ]);

  const appeals = rawAppeals.map((appeal) => ({
    ...appeal,
    application: appeal.application
      ? { ...appeal.application, documents: relevantAppealDocuments(appeal.application) }
      : null,
    deadline: computeAppealDeadlineState(appeal),
  }));

  return serialize({ appeals, authority });
}
