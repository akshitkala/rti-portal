export const ALLOWED_TRANSITIONS = {
  submitted: ["assigned"],
  assigned: ["submitted", "under_review", "draft_ready"],
  under_review: ["assigned", "additional_information_required", "draft_ready", "response_published"],
  additional_information_required: ["under_review"],
  draft_ready: ["under_review", "additional_information_required", "response_published"],
  response_published: ["closed"],
  approved: ["closed"],
  closed: [],
};

export const DRAFT_ALLOWED_STATUSES = ["assigned", "under_review", "draft_ready"];

export function canTransition(fromStatus, toStatus) {
  const allowed = ALLOWED_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}
