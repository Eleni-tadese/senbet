import { RESET_MINUTES } from "../auth/reset-link.ts";

// The words of the "forgot password" email, in the three languages of the site.
// {name} = the person's first name, {link} = the link, {minutes} = how long the link works, {school} = the school's name.
type Words = { subject: string; hello: string; open: string; button: string; limits: string; ignore: string };

const WORDS: Record<string, Words> = {
  en: {
    subject: "{school}: choose a new password",
    hello: "Hello {name},",
    open: "Open this link to choose a new password:",
    button: "Choose a new password",
    limits: "The link works for {minutes} minutes and only once.",
    ignore: "If you did not ask for this, leave this email. Your password stays as it is.",
  },
  am: {
    subject: "{school}፦ አዲስ የይለፍ ቃል ይምረጡ",
    hello: "ሰላም {name}፣",
    open: "አዲስ የይለፍ ቃል ለመምረጥ ይህን ማስፈንጠሪያ ይክፈቱ፦",
    button: "አዲስ የይለፍ ቃል ይምረጡ",
    limits: "ማስፈንጠሪያው ለ{minutes} ደቂቃ ብቻ ይሠራል፤ አንድ ጊዜ ብቻም ያገለግላል።",
    ignore: "ይህን ካልጠየቁ መልእክቱን ይተዉት። የይለፍ ቃልዎ አይቀየርም።",
  },
  om: {
    subject: "{school}: jecha icciitii haaraa filadhaa",
    hello: "Akkam {name},",
    open: "Jecha icciitii haaraa filachuuf hidhaa kana banaa:",
    button: "Jecha icciitii haaraa filadhaa",
    limits: "Hidhaan kun daqiiqaa {minutes} qofaaf hojjeta, al tokko qofas ni tajaajila.",
    ignore: "Yoo isin hin gaafanne ta'e, ergaa kana dhiisaa. Jecha icciitii keessan hin jijjiiramu.",
  },
};

/** Letters that mean something in a web page, made harmless (a name is typed by a person). */
function safe(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

/** The email that carries the reset link: a subject, a plain text form and a web form. */
export function resetMail(input: { name: string; link: string; language: string; school: string }): { subject: string; text: string; html: string } {
  const words = WORDS[input.language] ?? WORDS.en;
  const fill = (line: string, name: string, school: string) =>
    line.replace("{name}", name).replace("{school}", school).replace("{minutes}", String(RESET_MINUTES));
  // a subject is one line: a name with a line break must not add mail headers
  const oneLine = (value: string) => value.replace(/[\r\n]+/g, " ").trim();
  const name = oneLine(input.name) || "";
  const school = oneLine(input.school);
  const line = (key: keyof Words) => fill(words[key], name, school);
  const lineHtml = (key: keyof Words) => fill(words[key], safe(name), safe(school));

  const text = [line("hello"), "", line("open"), input.link, "", line("limits"), line("ignore"), "", school].join("\n");
  const html = [
    `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#0f172a;line-height:1.6">`,
    `<p>${lineHtml("hello")}</p>`,
    `<p>${lineHtml("open")}</p>`,
    `<p><a href="${safe(input.link)}" style="display:inline-block;background:#142850;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px">${lineHtml("button")}</a></p>`,
    `<p style="font-size:13px;color:#475569;word-break:break-all">${safe(input.link)}</p>`,
    `<p>${lineHtml("limits")}<br>${lineHtml("ignore")}</p>`,
    `<p style="color:#475569">${safe(school)}</p>`,
    `</div>`,
  ].join("\n");
  return { subject: oneLine(line("subject")), text, html };
}
