import test from "node:test";
import assert from "node:assert/strict";
import { fillDraftPlaceholders } from "../lib/draft-placeholders.js";

test("fills known officer and applicant fields without inventing a missing address", () => {
  const result = fillDraftPlaceholders(
    "[Your Name]\n[Your Designation]\n[Department Name]\n[Date]\n[Applicant's Name]\n[Applicant's Address]",
    { department: "Public Works", applicantName: "Asha Rao" },
    { name: "Priya Shah" }
  );

  assert.match(result, /Priya Shah/);
  assert.match(result, /Public Information Officer/);
  assert.match(result, /Public Works/);
  assert.match(result, /Asha Rao/);
  assert.match(result, /Not provided in the application/);
  assert.doesNotMatch(result, /\[(?:Your|Department|Date|Applicant)/);
});
