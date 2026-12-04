export function departmentMatches(left, right) {
  if (!left || !right) return false;
  const normalize = (value) =>
    String(value).toLowerCase().replace(/\bdepartment\b/g, "").replace(/[^a-z]/g, "");
  const a = normalize(left);
  const b = normalize(right);
  return Boolean(a && b && a === b);
}

export function canManageApplication(user, application) {
  if (!user || !application) return false;
  if (user.role === "admin") return true;
  if (user.role !== "officer") return false;

  const assignedId = application.assignedOfficer?._id
    ? String(application.assignedOfficer._id)
    : application.assignedOfficer
      ? String(application.assignedOfficer)
      : "";

  if (assignedId) {
    return assignedId === String(user.id);
  }

  return departmentMatches(user.department, application.department);
}

export function applicationScopeQuery(user) {
  if (user.role === "citizen") return { citizen: user.id };
  if (user.role === "admin") return {};
  return {
    $or: [
      { assignedOfficer: user.id },
      { assignedOfficer: null },
      { assignedOfficer: { $exists: false } },
    ],
  };
}
