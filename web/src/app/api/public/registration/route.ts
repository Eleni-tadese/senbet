import { json } from "@server/http";

// GET /api/public/registration/  : may a visitor make an account by themselves?
// In a Sunday school a visitor applies online, so this is open.
export async function GET() {
  return json({ open: true });
}
