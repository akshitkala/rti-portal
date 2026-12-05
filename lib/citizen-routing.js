/**
 * Resolves server-validated routing for a citizen RTI submission.
 * - "ignore": skips AI routing and queues for manual department review.
 * - "accept": verifies selectedDepartmentId (and optional selectedAuthorityId) against active DB records;
 *   if invalid, inactive, or mismatched, falls back to manual department review without trusting client IDs.
 * - omitted: preserves existing analyzeRequest routing behavior.
 */
export async function resolveCitizenRouting(
  { subject, body, routingDecision, selectedDepartmentId, selectedAuthorityId },
  { findActiveDepartmentById, findActiveAuthorityById, analyzeRequest }
) {
  if (routingDecision === "ignore") {
    return {
      manualReview: true,
      assignedAuthority: undefined,
      assignedDepartmentId: undefined,
      assignedDepartmentName: undefined,
      ai: {
        summary: "Citizen opted for manual department review",
        keywords: [],
        classification: {
          department: "Other / Unclassified",
          manualDepartmentReview: true,
          reason: "Citizen ignored advisory routing suggestion",
        },
        manualDepartmentReview: true,
      },
      routing: {
        department: "Other / Unclassified",
        reason: "Citizen ignored advisory routing suggestion",
      },
    };
  }

  if (routingDecision === "accept") {
    const dept = selectedDepartmentId ? await findActiveDepartmentById(selectedDepartmentId) : null;
    const auth = dept && dept.authority ? await findActiveAuthorityById(String(dept.authority)) : null;
    const authorityMatchesClient =
      !selectedAuthorityId || (auth && String(auth._id) === String(selectedAuthorityId));

    if (!dept || !auth || !authorityMatchesClient) {
      return {
        manualReview: true,
        assignedAuthority: undefined,
        assignedDepartmentId: undefined,
        assignedDepartmentName: undefined,
        ai: {
          summary: "Selected department is unavailable; queued for manual review",
          keywords: [],
          classification: {
            department: "Other / Unclassified",
            manualDepartmentReview: true,
            reason: "Selected routing option is inactive or invalid",
          },
          manualDepartmentReview: true,
        },
        routing: {
          department: "Other / Unclassified",
          reason: "Selected routing option is inactive or invalid",
        },
      };
    }

    const combinedName = `${auth.name} — ${dept.name}`;
    return {
      manualReview: false,
      assignedAuthority: String(auth._id),
      assignedDepartmentId: String(dept._id),
      assignedDepartmentName: dept.name,
      ai: {
        summary: "Citizen accepted advisory department routing",
        keywords: [],
        classification: {
          department: combinedName,
          authorityId: String(auth._id),
          departmentId: String(dept._id),
          reason: "Citizen accepted advisory routing suggestion",
        },
        manualDepartmentReview: false,
      },
      routing: {
        department: combinedName,
        authorityId: String(auth._id),
        departmentId: String(dept._id),
        reason: "Citizen accepted advisory routing suggestion",
      },
    };
  }

  let ai;
  let routing;
  try {
    const result = await analyzeRequest(subject, body);
    routing = result;
    ai = {
      summary: "Automatic department classification completed",
      keywords: [],
      classification: {
        department: result.department,
        authorityId: result.authorityId,
        departmentId: result.departmentId,
        confidence: result.confidence,
        reason: result.reason,
      },
      manualDepartmentReview: result.manualDepartmentReview,
    };
  } catch {
    ai = undefined;
  }

  const manualReview =
    !ai || Boolean(routing?.manualDepartmentReview) || !routing?.departmentId || !routing?.authorityId;

  return {
    manualReview,
    assignedAuthority: manualReview ? undefined : routing.authorityId,
    assignedDepartmentId: manualReview ? undefined : routing.departmentId,
    assignedDepartmentName: manualReview ? undefined : routing.departmentName,
    ai,
    routing,
  };
}
