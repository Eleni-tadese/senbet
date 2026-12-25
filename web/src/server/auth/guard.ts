import { detail } from "../http";
import { currentUser, type UserWithRoles } from "./users";

/**
 * The gate at the top of a protected route.
 * Gives the signed-in user, or the answer to send back (401 not signed in, 403 not allowed).
 * With role names, the user must hold at least one of them.
 */
export async function requireUser(request: Request, ...roles: string[]): Promise<{ user: UserWithRoles } | { response: Response }> {
  const user = await currentUser(request);
  if (!user) return { response: detail("Authentication credentials were not provided.", 401) };
  if (roles.length && !user.roles.some((r) => roles.includes(r.role.name))) {
    return { response: detail("You do not have permission to perform this action.", 403) };
  }
  return { user };
}

export const SUPER_ADMIN = "SuperAdmin";
