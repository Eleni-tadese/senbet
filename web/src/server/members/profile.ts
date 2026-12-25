// The rules for a member's own profile: what may be changed and what a value must look like.
// No database code here, so these rules can be tested on their own.
import { normalizePhone } from "./phone.ts";

/** The profile values a member may change, as stored. */
export type ProfileValues = {
  baptismalName: string | null;
  birthDate: Date | null;
  phone: string | null;
  telegram: string | null;
  address: string | null;
  occupation: string | null;
  smsOptIn: boolean;
  guardianName: string | null;
  guardianPhone: string | null;
  emergencyName: string | null;
  emergencyPhone: string | null;
  emergencyRelation: string | null;
  confessionFather: string | null;
  isDeacon: boolean;
  previousSundaySchool: string | null;
  serving: string | null;
};

// name the screens send  ->  [name in the database, longest length]
const TEXT_FIELDS: Record<string, [keyof ProfileValues, number]> = {
  baptismal_name: ["baptismalName", 100],
  telegram_username: ["telegram", 50],
  home_address: ["address", 255],
  occupation: ["occupation", 150],
  guardian_name: ["guardianName", 100],
  emergency_name: ["emergencyName", 100],
  emergency_relation: ["emergencyRelation", 50],
  confession_father: ["confessionFather", 100],
  previous_church: ["previousSundaySchool", 150],
  activity_serving: ["serving", 150],
};
const PHONE_FIELDS: Record<string, keyof ProfileValues> = {
  personal_phone: "phone",
  guardian_phone: "guardianPhone",
  emergency_phone: "emergencyPhone",
};
const BOOLEAN_FIELDS: Record<string, keyof ProfileValues> = { sms_opt_in: "smsOptIn", is_deacon: "isDeacon" };

const BAD_PHONE = "Enter a valid phone number (for example 0911223344).";

/** Full years between a birth date and today. */
export function ageOn(birth: Date, today: Date): number {
  let age = today.getUTCFullYear() - birth.getUTCFullYear();
  const beforeBirthday =
    today.getUTCMonth() < birth.getUTCMonth() || (today.getUTCMonth() === birth.getUTCMonth() && today.getUTCDate() < birth.getUTCDate());
  if (beforeBirthday) age -= 1;
  return age;
}

function readDate(value: string, today: Date): Date | "bad" {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return "bad";
  const date = new Date(value + "T00:00:00Z");
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return "bad";
  if (date > today || ageOn(date, today) > 120) return "bad";
  return date;
}

/**
 * Check the fields a member sent. Only fields that were sent are changed; "" empties a field.
 * Gives the values to save, or the problems per field.
 */
export function checkProfileUpdate(
  sent: Record<string, unknown>,
  current: ProfileValues,
  today: Date = new Date(),
): { changes: Partial<ProfileValues> } | { errors: Record<string, string[]> } {
  const changes: Partial<ProfileValues> = {};
  const errors: Record<string, string[]> = {};
  const set = <K extends keyof ProfileValues>(key: K, value: ProfileValues[K]) => { changes[key] = value; };
  const asText = (value: unknown) => (typeof value === "string" ? value.trim() : value == null ? "" : String(value).trim());

  for (const [name, [key, max]] of Object.entries(TEXT_FIELDS)) {
    if (!(name in sent)) continue;
    const value = asText(sent[name]);
    if (value.length > max) errors[name] = [`Ensure this field has no more than ${max} characters.`];
    else set(key as "address", value || null);
  }
  for (const [name, key] of Object.entries(PHONE_FIELDS)) {
    if (!(name in sent)) continue;
    const value = asText(sent[name]);
    if (!value) set(key as "phone", null);
    else {
      const phone = normalizePhone(value);
      if (phone) set(key as "phone", phone);
      else errors[name] = [BAD_PHONE];
    }
  }
  for (const [name, key] of Object.entries(BOOLEAN_FIELDS)) {
    if (!(name in sent)) continue;
    const value = sent[name];
    if (value === true || value === "true") set(key as "smsOptIn", true);
    else if (value === false || value === "false" || value === "") set(key as "smsOptIn", false);
    else errors[name] = ["Must be a valid boolean."];
  }
  if ("birth_date" in sent) {
    const value = asText(sent.birth_date);
    if (!value) set("birthDate", null);
    else {
      const date = readDate(value, today);
      if (date === "bad") errors.birth_date = ["Enter a real date of birth, like 2010-09-11."];
      else set("birthDate", date);
    }
  }

  // Rules that look at the profile as it will be after the change.
  const after = { ...current, ...changes };
  if (after.smsOptIn && !after.phone && !errors.personal_phone) errors.sms_opt_in = ["Enter a valid phone number (for example 0911223344) to receive SMS."];
  if (after.birthDate && ageOn(after.birthDate, today) < 18) {
    if (!after.guardianName && !errors.guardian_name) errors.guardian_name = ["A parent or guardian is required for a member younger than 18."];
    if (!after.guardianPhone && !errors.guardian_phone) errors.guardian_phone = ["A parent or guardian's phone is required for a member younger than 18."];
  }

  return Object.keys(errors).length ? { errors } : { changes };
}
