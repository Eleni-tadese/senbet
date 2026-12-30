import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FiBookOpen, FiChevronRight } from "react-icons/fi";
import { levelName as localName } from "../../lib/levels";
import { Empty, Loading, PageHeader } from "../admin-console/components/AdminUi";
import { lessonsApi, type MyTeaching } from "./api";

/** The grades and subjects I teach this year. Each one opens its lessons. */
const MyClassesPage = () => {
  const { t, i18n } = useTranslation();
  const [rows, setRows] = useState<MyTeaching[] | null>(null);
  useEffect(() => { lessonsApi.mine().then(setRows).catch(() => setRows([])); }, []);

  // one card per grade, listing what I teach in it
  const grades = new Map<number, MyTeaching[]>();
  (rows ?? []).forEach((row) => grades.set(row.level.id, [...(grades.get(row.level.id) ?? []), row]));

  return (
    <div>
      <PageHeader title={t("cls_title")} description={t("cls_desc")} />
      {rows === null ? <Loading /> : grades.size === 0 ? <Empty>{t("cls_none")}</Empty> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[...grades.entries()].map(([levelId, mine]) => (
            <Link key={levelId} to={`/dashboard/lessons/${levelId}`} className="group flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-soft transition hover:shadow-card">
              <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><FiBookOpen className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-foreground">{localName(mine[0].level, i18n.language)}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {mine.some((m) => !m.subject) ? t("tch_whole_level") : mine.map((m) => localName(m.subject, i18n.language)).join(", ")}
                </p>
              </div>
              <FiChevronRight className="h-5 w-5 text-muted-foreground transition group-hover:translate-x-0.5" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyClassesPage;
