import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import axiosInstance from "../../lib/axios";

type Ann = { id: number; title: string; body: string };

/** The public announcements of the Sunday school, on the home page. Shows nothing when there are none. */
const PublicAnnouncements = () => {
  const { t } = useTranslation();
  const [rows, setRows] = useState<Ann[]>([]);
  useEffect(() => { axiosInstance.get<Ann[]>("/api/public/announcements/").then((r) => setRows(Array.isArray(r.data) ? r.data : [])).catch(() => undefined); }, []);
  if (rows.length === 0) return null;
  return (
    <section className="bg-background py-10">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <h2 className="mb-4 text-xl font-bold text-foreground">{t("an_title")}</h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {rows.map((a) => (
            <li key={a.id} className="rounded-2xl border border-border bg-card p-5">
              <p className="font-semibold text-foreground">{a.title}</p>
              <p className="mt-1 line-clamp-4 whitespace-pre-line text-sm text-muted-foreground">{a.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default PublicAnnouncements;
