/**
 * An Ethiopian phone number in one standard form (+2519XXXXXXXX), or null when it cannot be used.
 *   0911223344, 911223344, +251 91 122 33 44, 00251911223344  ->  +251911223344
 */
export function normalizePhone(raw: string): string | null {
  let digits = raw.replace(/[\s\-().]/g, "");
  if (!digits) return null;
  if (digits.startsWith("00")) digits = "+" + digits.slice(2);
  if (!digits.startsWith("+")) {
    if (digits.startsWith("0")) digits = "+251" + digits.slice(1);
    else if (digits.length === 9) digits = "+251" + digits;
    else if (digits.startsWith("251")) digits = "+" + digits;
    else return null;
  }
  return /^\+251[79]\d{8}$/.test(digits) ? digits : null;
}
