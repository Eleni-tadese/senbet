import { db } from "../db";
import { readToken } from "./tokens";

/** A user together with the names of their roles. */
export async function findUser(id: number) {
  return db.user.findUnique({ where: { id }, include: { roles: { include: { role: true } } } });
}
export type UserWithRoles = NonNullable<Awaited<ReturnType<typeof findUser>>>;

/** The signed-in user of a request (header "Authorization: JWT <token>"), or null. */
export async function currentUser(request: Request): Promise<UserWithRoles | null> {
  const header = request.headers.get("authorization") ?? "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "JWT" || !token) return null;
  const id = await readToken(token, "access");
  if (id === null) return null;
  const user = await findUser(id);
  return user && user.isActive ? user : null;
}

/** What the screens receive about a user. Never the password. */
export function userJson(user: UserWithRoles) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    first_name: user.firstName,
    middle_name: user.middleName,
    last_name: user.lastName,
    gender: user.gender,
    roles: user.roles.map((r) => r.role.name),
    setup: null,
  };
}
