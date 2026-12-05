export function departmentMatches(left, right) {
  if (!left || !right) return false;
  const normalize = (value) =>
    String(value).toLowerCase().replace(/\bdepartment\b/g, "").replace(/[^a-z]/g, "");
  const a = normalize(left);
  const b = normalize(right);
  return Boolean(a && b && a === b);
}

function refId(value) {
  if (!value) return "";
  return value._id ? String(value._id) : String(value);
}

export function canManageApplication(user, application) {
  if (!user || !application) return false;
  if (user.role === "admin") return true;
  if (user.role !== "officer") return false;

  const userAuth = refId(user.authority);
  const appAuth = refId(application.authority);
  const userDeptId = refId(user.departmentId);
  const appDeptId = refId(application.departmentId);

  const assignedId = refId(application.assignedOfficer);
  if (assignedId) {
    if (assignedId !== String(user.id)) return false;
    if (appAuth && userAuth !== appAuth) return false;
    if (appDeptId && userDeptId !== appDeptId) return false;
    return true;
  }

  if (!userAuth || !appAuth || userAuth !== appAuth) {
    return false;
  }

  if (userDeptId && appDeptId) {
    return userDeptId === appDeptId;
  }

  return departmentMatches(user.department, application.department);
}

export function applicationScopeQuery(user) {
  if (user.role === "citizen") return { citizen: user.id };
  if (user.role === "admin") return {};
  if (user.role !== "officer") return { _id: null };
  return {
    $or: [
      { assignedOfficer: user.id },
      { assignedOfficer: null },
      { assignedOfficer: { $exists: false } },
    ],
  };
}
