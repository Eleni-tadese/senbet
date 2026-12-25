// Tests for the role rules. Run with:  npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { roleChangeProblem, switchOffProblem, wantedRoles } from "./role-rules.ts";

const VALID = ["Student", "SuperAdmin", "EventManager", "QACounselor"];

test("roles can be replaced, or changed one at a time", () => {
  assert.deepEqual(wantedRoles(["EventManager"], { roles: ["QACounselor", "Student", "Student"] }, VALID), { roles: ["QACounselor", "Student"] });
  assert.deepEqual(wantedRoles(["EventManager"], { add_role: "QACounselor" }, VALID), { roles: ["EventManager", "QACounselor"] });
  assert.deepEqual(wantedRoles(["EventManager", "QACounselor"], { remove_role: "EventManager" }, VALID), { roles: ["QACounselor"] });
  assert.deepEqual(wantedRoles(["EventManager"], { first_name: "Abel" }, VALID), { roles: null });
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
  assert.equal(roleChangeProblem({ isSelf: true, current: ["SuperAdmin"], next: ["SuperAdmin", "EventManager"], otherSuperAdmins: 0 }), null);
});

test("nobody switches off their own account or the last active Super Admin", () => {
  assert.ok(switchOffProblem({ isSelf: true, isSuperAdmin: false, otherActiveSuperAdmins: 5 }));
  assert.ok(switchOffProblem({ isSelf: false, isSuperAdmin: true, otherActiveSuperAdmins: 0 }));
  assert.equal(switchOffProblem({ isSelf: false, isSuperAdmin: true, otherActiveSuperAdmins: 1 }), null);
  assert.equal(switchOffProblem({ isSelf: false, isSuperAdmin: false, otherActiveSuperAdmins: 0 }), null);
});
