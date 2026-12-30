import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { formatEthiopian } from "../../lib/ethiopianDate";
import { levelName as localName } from "../../lib/levels";
import { Chip, Empty, Loading, PageHeader } from "../admin-console/components/AdminUi";
import { lessonsApi, type AttendanceStatus, type MyAttendance } from "./api";

const TONE: Record<AttendanceStatus, "green" | "amber" | "primary" | "red"> = { PRESENT: "green", LATE: "amber", EXCUSED: "primary", ABSENT: "red" };

/** My own attendance at lessons this school year: the rate, the counts, and each lesson. */
const MyAttendancePage = () => {
  const { t, i18n } = useTranslation();
  const [data, setData] = useState<MyAttendance | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { lessonsApi.myAttendance().then(setData).catch(() => setFailed(true)); }, []);

  if (failed) return <Empty>{t("adm_load_failed", "Could not load this page. Please try again.")}</Empty>;
  if (!data) return <Loading />;
  const { summary, rows } = data;
  const boxes: [string, string | number][] = [
    [t("attendance_rate", "Attendance Rate"), summary.rate === null ? "—" : `${summary.rate}%`],
    [t("att_PRESENT"), summary.present],
    [t("att_LATE"), summary.late],
    [t("att_EXCUSED"), summary.excused],
    [t("att_ABSENT"), summary.absent],
  ];

  return (
    <div>
      <PageHeader title={t("my_att_title")} description={data.year ? t("my_att_desc", { year: data.year }) : undefined} />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {boxes.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-border bg-card px-4 py-4 text-center">
            <p className="text-2xl font-bold text-primary">{value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
      {rows.length === 0 ? <Empty>{t("my_att_none")}</Empty> : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {rows.map((row) => (
            <li key={row.lesson.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">
                  {formatEthiopian(row.lesson.date, i18n.language)} · {row.lesson.subject ? localName(row.lesson.subject, i18n.language) : t("les_general")}
                </p>
                <p className="font-medium text-foreground">{row.lesson.topic}</p>
                {row.note && <p className="text-sm text-muted-foreground">{row.note}</p>}
              </div>
              <Chip tone={TONE[row.status]}>{t(`att_${row.status}`)}</Chip>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default MyAttendancePage;
