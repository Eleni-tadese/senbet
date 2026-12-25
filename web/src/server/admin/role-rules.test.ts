// Tests for the role rules. Run with:  npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { roleChangeProblem, switchOffProblem, wantedRoles } from "./role-rules.ts";

const VALID = ["Student", "SuperAdmin", "EventOrganizer", "Counselor"];

test("roles can be replaced, or changed one at a time", () => {
  assert.deepEqual(wantedRoles(["EventOrganizer"], { roles: ["Counselor", "Student", "Student"] }, VALID), { roles: ["Counselor", "Student"] });
  assert.deepEqual(wantedRoles(["EventOrganizer"], { add_role: "Counselor" }, VALID), { roles: ["Counselor", "EventOrganizer"] });
  assert.deepEqual(wantedRoles(["EventOrganizer", "Counselor"], { remove_role: "EventOrganizer" }, VALID), { roles: ["Counselor"] });
  assert.deepEqual(wantedRoles(["EventOrganizer"], { first_name: "Abel" }, VALID), { roles: null });
});

test("unknown role names are refused", () => {
  assert.ok("error" in wantedRoles([], { roles: ["King"] }, VALID));
  assert.ok("error" in wantedRoles([], { add_role: "King" }, VALID));
  assert.ok("error" in wantedRoles([], { roles: "SuperAdmin" }, VALID));
});

test("a Super Admin cannot remove their own role", () => {
  assert.ok(roleChangeProblem({ isSelf: true, current: ["SuperAdmin"], next: [], otherSuperAdmins: 3 }));
});

test("the last Super Admin cannot be removed", () => {
  assert.ok(roleChangeProblem({ isSelf: false, current: ["SuperAdmin"], next: [], otherSuperAdmins: 0 }));
  assert.equal(roleChangeProblem({ isSelf: false, current: ["SuperAdmin"], next: [], otherSuperAdmins: 1 }), null);
  assert.equal(roleChangeProblem({ isSelf: true, current: ["SuperAdmin"], next: ["SuperAdmin", "EventOrganizer"], otherSuperAdmins: 0 }), null);
});

test("nobody switches off their own account or the last active Super Admin", () => {
  assert.ok(switchOffProblem({ isSelf: true, isSuperAdmin: false, otherActiveSuperAdmins: 5 }));
  assert.ok(switchOffProblem({ isSelf: false, isSuperAdmin: true, otherActiveSuperAdmins: 0 }));
  assert.equal(switchOffProblem({ isSelf: false, isSuperAdmin: true, otherActiveSuperAdmins: 1 }), null);
  assert.equal(switchOffProblem({ isSelf: false, isSuperAdmin: false, otherActiveSuperAdmins: 0 }), null);
});
