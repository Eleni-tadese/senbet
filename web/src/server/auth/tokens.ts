import { randomUUID } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";

// After sign-in the browser holds two signed tokens:
//  - access: sent with every request, lives 1 day
//  - refresh: only used to get a new access token, lives 7 days
// They are signed with AUTH_SECRET, so nobody can make or change one without it.
export type TokenType = "access" | "refresh";
const LIFETIME: Record<TokenType, string> = { access: "1d", refresh: "7d" };

function secret(): Uint8Array {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) throw new Error("AUTH_SECRET is missing or shorter than 32 characters (see web/README.md).");
  return new TextEncoder().encode(value);
}

export async function makeToken(userId: number, type: TokenType): Promise<string> {
  return new SignJWT({ token_type: type, user_id: userId })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt()
    .setJti(randomUUID())
    .setExpirationTime(LIFETIME[type])
    .sign(secret());
}

/** The user id inside a valid token of the wanted type, or null when it is wrong, changed or expired. */
export async function readToken(token: string, type: TokenType): Promise<number | null> {
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (payload.token_type !== type || typeof payload.user_id !== "number") return null;
    return payload.user_id;
  } catch {
    return null;
  }
}
