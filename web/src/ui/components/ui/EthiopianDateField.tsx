import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { daysInEthiopianMonth, ethiopianMonths, toEthiopian, toGregorianIso } from "../../lib/ethiopianDate";

type Props = {
  id?: string;
  /** The date as kept by the server: "YYYY-MM-DD" (international calendar), or "" for none. */
  value: string;
  onChange: (iso: string) => void;
};

/**
 * A date box in the Ethiopian calendar: day, month, year.
 * It gives the server an international date, so nothing else has to know about calendars.
 */
export default function EthiopianDateField({ id, value, onChange }: Props) {
  const { t, i18n } = useTranslation();
  const start = toEthiopian(value);
  const [day, setDay] = useState(start ? String(start.day) : "");
  const [month, setMonth] = useState(start ? String(start.month) : "");
  const [year, setYear] = useState(start ? String(start.year) : "");

  // When the value comes from outside later (the profile finished loading), show it.
  useEffect(() => {
    const d = toEthiopian(value);
    if (d) { setDay(String(d.day)); setMonth(String(d.month)); setYear(String(d.year)); }
  }, [value]);

  const tell = (d: string, m: string, y: string) => {
    if (!d && !m && !y) return onChange("");
    // Only a complete, real date is passed on; while it is half typed the server value stays empty.
    onChange(d && m && y.length === 4 ? toGregorianIso({ day: Number(d), month: Number(m), year: Number(y) }) : "");
  };

  const months = ethiopianMonths(i18n.language);
  const lastDay = month && year.length === 4 ? daysInEthiopianMonth(Number(year), Number(month)) : month === "13" ? 6 : 30;
  const complete = Boolean(day && month && year.length === 4);
  const exists = complete && toGregorianIso({ day: Number(day), month: Number(month), year: Number(year) }) !== "";

  return (
    <div>
      <div className="grid grid-cols-[5rem_1fr_6rem] gap-2">
        <select id={id} aria-label={t("date_day", "Day")} value={day} onChange={(e) => { setDay(e.target.value); tell(e.target.value, month, year); }} className="input !px-2">
          <option value="">{t("date_day", "Day")}</option>
          {Array.from({ length: lastDay }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        <select aria-label={t("date_month", "Month")} value={month} onChange={(e) => { setMonth(e.target.value); tell(day, e.target.value, year); }} className="input !px-2">
          <option value="">{t("date_month", "Month")}</option>
          {months.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
        </select>
        <input aria-label={t("date_year", "Year")} inputMode="numeric" maxLength={4} placeholder={t("date_year", "Year")} value={year}
          onChange={(e) => { const y = e.target.value.replace(/\D/g, "").slice(0, 4); setYear(y); tell(day, month, y); }} className="input !px-2" />
      </div>
      {complete && !exists && <p className="mt-1 text-xs text-destructive">{t("date_not_real", "This date does not exist in the Ethiopian calendar.")}</p>}
    </div>
  );
}
