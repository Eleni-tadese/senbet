// Ethiopian calendar <-> the international (Gregorian) calendar.
// The database always keeps international dates as text "YYYY-MM-DD"; people see and type Ethiopian dates.
// Both calendars are turned into a plain day count (the "Julian day number"), which makes the change exact.

export type EthiopianDate = { year: number; month: number; day: number }; // month 1 = Meskerem ... 13 = Pagume

const EPOCH = 1723856; // day count of the day before 1 Meskerem, year 1

const MONTHS: Record<string, string[]> = {
  en: ["Meskerem", "Tikimt", "Hidar", "Tahsas", "Tir", "Yekatit", "Megabit", "Miyazia", "Ginbot", "Sene", "Hamle", "Nehase", "Pagume"],
  am: ["መስከረም", "ጥቅምት", "ኅዳር", "ታኅሣሥ", "ጥር", "የካቲት", "መጋቢት", "ሚያዝያ", "ግንቦት", "ሰኔ", "ሐምሌ", "ነሐሴ", "ጳጉሜን"],
  om: ["Fulbaana", "Onkololeessa", "Sadaasa", "Muddee", "Amajjii", "Guraandhala", "Bitootessa", "Eebla", "Caamsaa", "Waxabajjii", "Adoolessa", "Hagayya", "Qaammee"],
};

const lang2 = (lang?: string) => (lang && MONTHS[lang.slice(0, 2)] ? lang.slice(0, 2) : "en");

/** The 13 month names in a language (en, am, om). */
export const ethiopianMonths = (lang?: string) => MONTHS[lang2(lang)];

/** How many days a month has: 30, except Pagume (5, or 6 in the year before a leap year). */
export function daysInEthiopianMonth(year: number, month: number): number {
  if (month < 13) return 30;
  return year % 4 === 3 ? 6 : 5;
}

function gregorianToDayCount(y: number, m: number, d: number): number {
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
}

function dayCountToGregorian(n: number): [number, number, number] {
  const a = n + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  return [100 * b + d - 4800 + Math.floor(m / 10), m + 3 - 12 * Math.floor(m / 10), e - Math.floor((153 * m + 2) / 5) + 1];
}

/** "2026-12-25" -> { year: 2019, month: 4, day: 16 }. Null when the text is not a date. */
export function toEthiopian(iso: string): EthiopianDate | null {
  const parts = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  if (!parts) return null;
  const n = gregorianToDayCount(Number(parts[1]), Number(parts[2]), Number(parts[3]));
  const r = (n - EPOCH) % 1461;
  const dayOfYear = (r % 365) + 365 * Math.floor(r / 1460);
  return {
    year: 4 * Math.floor((n - EPOCH) / 1461) + Math.floor(r / 365) - Math.floor(r / 1460),
    month: Math.floor(dayOfYear / 30) + 1,
    day: (dayOfYear % 30) + 1,
  };
}

/** { year: 2019, month: 4, day: 16 } -> "2026-12-25". "" when the Ethiopian date does not exist. */
export function toGregorianIso(date: EthiopianDate): string {
  const { year, month, day } = date;
  if (!Number.isInteger(year) || year < 1 || month < 1 || month > 13 || day < 1 || day > daysInEthiopianMonth(year, month)) return "";
  const n = EPOCH + 365 + 365 * (year - 1) + Math.floor(year / 4) + 30 * month + day - 31;
  const [y, m, d] = dayCountToGregorian(n);
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** A date written the Ethiopian way, in the reader's language. "" when there is no date. */
export function formatEthiopian(iso: string | null | undefined, lang?: string): string {
  const date = toEthiopian(iso || "");
  if (!date) return "";
  const l = lang2(lang);
  const month = MONTHS[l][date.month - 1];
  if (l === "am") return `${month} ${date.day} ቀን ${date.year} ዓ.ም`;
  if (l === "om") return `${month} ${date.day}, ${date.year} (A.L.I)`;
  return `${month} ${date.day}, ${date.year} E.C.`;
}
