// Tests for the profile rules. Run with:  npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizePhone } from "./phone.ts";
import { ageOn, checkProfileUpdate, type ProfileValues } from "./profile.ts";

const today = new Date("2026-12-25T00:00:00Z");
const empty: ProfileValues = {
  baptismalName: null, birthDate: null, phone: null, telegram: null, address: null, occupation: null, smsOptIn: false,
  guardianName: null, guardianPhone: null, emergencyName: null, emergencyPhone: null, emergencyRelation: null,
  confessionFather: null, isDeacon: false, previousSundaySchool: null, serving: null,
};
const check = (sent: Record<string, unknown>, current: ProfileValues = empty) => checkProfileUpdate(sent, current, today);

test("phone numbers are brought to one form", () => {
  for (const raw of ["0911223344", "911223344", "+251 91 122 33 44", "00251911223344", "251911223344"]) assert.equal(normalizePhone(raw), "+251911223344");
  assert.equal(normalizePhone("0711223344"), "+251711223344");
  for (const raw of ["", "12345", "0811223344", "abc", "+15551234567"]) assert.equal(normalizePhone(raw), null);
});

test("age counts full years only", () => {
  assert.equal(ageOn(new Date("2008-12-25T00:00:00Z"), today), 18);
  assert.equal(ageOn(new Date("2008-12-26T00:00:00Z"), today), 17);
});

test("only the fields that were sent change, and an empty box clears the value", () => {
  const result = check({ baptismal_name: "  Gebre Mariam ", home_address: "" }, { ...empty, address: "Bole", occupation: "Student" });
  assert.ok("changes" in result);
  assert.deepEqual(result.changes, { baptismalName: "Gebre Mariam", address: null });
});

test("fields from the campus screens are ignored", () => {
  const result = check({ batch_year: "3", department: "Software", dorm_block: "5", status: "MEMBER" });
  assert.ok("changes" in result);
  assert.deepEqual(result.changes, {});
});

test("a bad phone or a too long text is refused", () => {
  const result = check({ personal_phone: "12345", baptismal_name: "x".repeat(101) });
  assert.ok("errors" in result);
  assert.deepEqual(Object.keys(result.errors).sort(), ["baptismal_name", "personal_phone"]);
});

test("the date of birth must be a real past date", () => {
  for (const bad of ["2027-01-01", "2010-02-30", "11/09/2010", "1800-01-01"]) assert.ok("errors" in check({ birth_date: bad }), bad);
  const good = check({ birth_date: "2000-09-11" });
  assert.ok("changes" in good);
  assert.equal(good.changes.birthDate?.toISOString().slice(0, 10), "2000-09-11");
});

test("a member younger than 18 needs a guardian with a phone", () => {
  const alone = check({ birth_date: "2015-05-01" });
  assert.ok("errors" in alone);
  assert.deepEqual(Object.keys(alone.errors).sort(), ["guardian_name", "guardian_phone"]);
  const withGuardian = check({ birth_date: "2015-05-01", guardian_name: "Tesfaye Kebede", guardian_phone: "0911223344" });
  assert.ok("changes" in withGuardian);
  assert.equal(withGuardian.changes.guardianPhone, "+251911223344");
  // an adult needs none
  assert.ok("changes" in check({ birth_date: "2000-05-01" }));
});

test("a child's guardian cannot be removed later", () => {
  const child = { ...empty, birthDate: new Date("2015-05-01T00:00:00Z"), guardianName: "Tesfaye", guardianPhone: "+251911223344" };
  assert.ok("errors" in check({ guardian_name: "" }, child));
});

test("SMS needs a phone number", () => {
  assert.ok("errors" in check({ sms_opt_in: "true" }));
  assert.ok("changes" in check({ sms_opt_in: "true", personal_phone: "0911223344" }));
  assert.ok("changes" in check({ sms_opt_in: "true" }, { ...empty, phone: "+251911223344" }));
});
