export function fillDraftPlaceholders(draft, application, user, lang = "en") {
  if (!draft) return "";

  const values = {
    "Your Name": user?.name || "Public Information Officer",
    "Your Designation": "Public Information Officer",
    "Department Name": application?.department || application?.recommendedDepartment || user?.department || "Department not assigned",
    Date: new Date().toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN"),
    "Applicant's Name": application?.applicantName || application?.citizen?.name || "Applicant",
    "Applicant's Address": "Not provided in the application",
  };

  return Object.entries(values).reduce(
    (text, [placeholder, value]) => text.replaceAll(`[${placeholder}]`, value),
    draft
  );
}
