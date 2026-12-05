import test from "node:test";
import assert from "node:assert/strict";
import { canManageApplication } from "../lib/permissions.js";

test("assigned legacy officer with missing IDs is denied when application has authority or departmentId", () => {
  const legacyOfficer = {
    id: "officer-1",
    role: "officer",
    authority: null,
    departmentId: null,
    department: "Sanitation",
  };

  assert.equal(
    canManageApplication(legacyOfficer, {
      assignedOfficer: "officer-1",
      authority: "auth-1",
      departmentId: "dept-1",
      department: "Sanitation",
    }),
    false
  );

  assert.equal(
    canManageApplication(legacyOfficer, {
      assignedOfficer: "officer-1",
      authority: "auth-1",
    }),
    false
  );

  assert.equal(
    canManageApplication(legacyOfficer, {
      assignedOfficer: "officer-1",
      departmentId: "dept-1",
    }),
    false
  );
});

test("assigned officer missing only one ID is denied if application has that ID", () => {
  const officerMissingDept = {
    id: "officer-1",
    role: "officer",
    authority: "auth-1",
    departmentId: null,
  };

  assert.equal(
    canManageApplication(officerMissingDept, {
      assignedOfficer: "officer-1",
      authority: "auth-1",
      departmentId: "dept-1",
    }),
    false
  );
});

test("assigned legacy officer preserves legacy access when application itself lacks IDs", () => {
  const legacyOfficer = {
    id: "officer-1",
    role: "officer",
    authority: null,
    departmentId: null,
    department: "Sanitation",
  };

  assert.equal(
    canManageApplication(legacyOfficer, {
      assignedOfficer: "officer-1",
      department: "Sanitation",
    }),
    true
  );

  const officerWithIds = {
    id: "officer-1",
    role: "officer",
    authority: "auth-1",
    departmentId: "dept-1",
  };

  assert.equal(
    canManageApplication(officerWithIds, {
      assignedOfficer: "officer-1",
    }),
    true
  );
});

test("assigned officer with matching IDs is allowed and mismatched IDs is denied", () => {
  const officer = {
    id: "officer-1",
    role: "officer",
    authority: "auth-1",
    departmentId: "dept-1",
  };

  assert.equal(
    canManageApplication(officer, {
      assignedOfficer: "officer-1",
      authority: { _id: "auth-1" },
      departmentId: { _id: "dept-1" },
    }),
    true
  );

  assert.equal(
    canManageApplication(officer, {
      assignedOfficer: "officer-1",
      authority: "auth-2",
      departmentId: "dept-1",
    }),
    false
  );

  assert.equal(
    canManageApplication(officer, {
      assignedOfficer: "officer-1",
      authority: "auth-1",
      departmentId: "dept-2",
    }),
    false
  );
});
