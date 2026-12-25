import { hashPassword } from "@server/auth/password";
import { checkNewUser } from "@server/auth/register";
import { db } from "@server/db";
import { fieldErrors, json, readBody } from "@server/http";

// POST /auth/users/  : sign up (make a new account).
export async function POST(request: Request) {
  const checked = checkNewUser(await readBody(request));
  if ("errors" in checked) return fieldErrors(checked.errors);
  const u = checked.user;

  // Email and username must be free (compared without caring about capital letters).
  const taken = await db.user.findFirst({ where: { OR: [{ email: u.email }, { username: u.username }] } });
  if (taken) {
    return fieldErrors(
      taken.email === u.email
        ? { email: ["user with this email address already exists."] }
        : { username: ["A user with that username already exists."] },
    );
  }

  const user = await db.user.create({
    data: {
      username: u.username,
      email: u.email,
      password: await hashPassword(u.password),
      firstName: u.firstName,
      middleName: u.middleName,
      lastName: u.lastName,
      gender: u.gender,
      profile: { create: {} }, // every account has a member profile from the start
    },
  });
  return json(
    { id: user.id, username: user.username, email: user.email, first_name: user.firstName, middle_name: user.middleName, last_name: user.lastName, gender: user.gender },
    201,
  );
}
