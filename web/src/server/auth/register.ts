import { passwordProblems } from "./password.ts";

export type NewUser = {
  username: string;
  email: string;
  password: string;
  firstName: string;
  middleName: string;
  lastName: string;
  gender: "M" | "F";
};

const REQUIRED = "This field is required.";

/** Check a sign-up form. Returns the clean values, or the problems per field. */
export function checkNewUser(body: Record<string, unknown>): { user: NewUser } | { errors: Record<string, string[]> } {
  const get = (key: string) => (typeof body[key] === "string" ? (body[key] as string).trim() : "");
  const errors: Record<string, string[]> = {};
  const email = get("email").toLowerCase();
  const username = get("username").toLowerCase() || email;
  const password = typeof body.password === "string" ? body.password : "";
  const gender = get("gender");

  // First name and last name (father's name) are needed; a middle name is optional.
  for (const key of ["first_name", "last_name"]) if (!get(key)) errors[key] = [REQUIRED];
  for (const key of ["first_name", "middle_name", "last_name"]) if (get(key).length > 150) errors[key] = ["Ensure this field has no more than 150 characters."];
  if (!email) errors.email = [REQUIRED];
  else if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = ["Enter a valid email address."];
  if (username.length > 150) errors.username = ["Ensure this field has no more than 150 characters."];
  if (!gender) errors.gender = [REQUIRED];
  else if (gender !== "M" && gender !== "F") errors.gender = [`"${gender}" is not a valid choice.`];
  if (!password) errors.password = [REQUIRED];
  else if (passwordProblems(password).length) errors.password = passwordProblems(password);

  if (Object.keys(errors).length) return { errors };
  return {
    user: { username, email, password, firstName: get("first_name"), middleName: get("middle_name"), lastName: get("last_name"), gender: gender as "M" | "F" },
  };
}
