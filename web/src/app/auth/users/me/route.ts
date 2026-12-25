import { currentUser, userJson } from "@server/auth/users";
import { detail, json } from "@server/http";

// GET /auth/users/me/  : who am I? (needs the access token)
export async function GET(request: Request) {
  const user = await currentUser(request);
  if (!user) return detail("Authentication credentials were not provided.", 401);
  return json(userJson(user));
}
