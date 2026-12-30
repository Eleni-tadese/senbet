import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { formatEthiopian } from "../../lib/ethiopianDate";
import { levelName as localName } from "../../lib/levels";
import { Empty, Loading, PageHeader } from "../admin-console/components/AdminUi";
import { lessonsApi, type AttendanceSheet, type AttendanceStatus } from "./api";

const STATUSES: AttendanceStatus[] = ["PRESENT", "LATE", "EXCUSED", "ABSENT"];
// the colour of a chosen button
const CHOSEN: Record<AttendanceStatus, string> = {
  PRESENT: "bg-green-600 text-white border-green-600",
  LATE: "bg-amber-500 text-white border-amber-500",
  EXCUSED: "bg-sky-600 text-white border-sky-600",
  ABSENT: "bg-red-600 text-white border-red-600",
};

/** The teacher marks each member of the grade for one lesson. */
const LessonAttendancePage = () => {
  const { t, i18n } = useTranslation();
  const lessonId = Number(useParams().lessonId);
  const [sheet, setSheet] = useState<AttendanceSheet | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "denied">("loading");
  const [marks, setMarks] = useState<Record<number, AttendanceStatus | null>>({});
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);

  const take = useCallback((data: AttendanceSheet) => {
    setSheet(data);
    setMarks(Object.fromEntries(data.rows.map((r) => [r.user.id, r.status])));
    setNotes(Object.fromEntries(data.rows.map((r) => [r.user.id, r.note ?? ""])));
  }, []);

  useEffect(() => {
    lessonsApi.attendance(lessonId).then((data) => { take(data); setState("ok"); }).catch(() => setState("denied"));
  }, [lessonId, take]);

  if (state === "loading") return <Loading />;
  if (state === "denied" || !sheet) return <Empty>{t("att_not_yours")}</Empty>;

  const { lesson, rows, locked } = sheet;
  const count = (s: AttendanceStatus) => rows.filter((r) => marks[r.user.id] === s).length;
  const unmarked = rows.filter((r) => !marks[r.user.id]).length;

  const save = async () => {
    const entries = rows.filter((r) => marks[r.user.id]).map((r) => ({ user: r.user.id, status: marks[r.user.id], note: notes[r.user.id]?.trim() ?? "" }));
    if (entries.length === 0) { toast.error(t("att_mark_someone")); return; }
    setSaving(true);
    try {
      take(await lessonsApi.saveAttendance(lessonId, entries));
      toast.success(t("att_saved"));
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || t("adm_save_failed", "Could not save."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={t("att_title")}
        description={`${localName(lesson.level, i18n.language)} · ${formatEthiopian(lesson.date, i18n.language)} · ${lesson.topic}`}
      />

      {locked ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{t(locked.includes("before") ? "att_locked_future" : "att_locked_skipped")}</div>
      ) : rows.length === 0 ? (
        <Empty>{t("att_no_members")}</Empty>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => setMarks(Object.fromEntries(rows.map((r) => [r.user.id, "PRESENT" as AttendanceStatus])))} className="btn-outline px-3 py-1.5 text-xs">{t("att_all_present")}</button>
            <p className="text-sm text-muted-foreground">
              {STATUSES.map((s) => `${t(`att_${s}`)}: ${count(s)}`).join(" · ")}{unmarked ? ` · ${t("att_unmarked", { n: unmarked })}` : ""}
            </p>
          </div>

          <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
            {rows.map((row, i) => (
              <li key={row.user.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <p className="min-w-0 flex-1 basis-40 text-sm font-medium text-foreground"><span className="mr-2 text-muted-foreground">{i + 1}.</span>{row.user.full_name}</p>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label={row.user.full_name}>
                  {STATUSES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={marks[row.user.id] === s}
                      onClick={() => setMarks((m) => ({ ...m, [row.user.id]: s }))}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${marks[row.user.id] === s ? CHOSEN[s] : "border-border bg-background text-foreground hover:bg-muted"}`}
                    >
                      {t(`att_${s}`)}
                    </button>
                  ))}
                </div>
                {(marks[row.user.id] === "ABSENT" || marks[row.user.id] === "EXCUSED" || marks[row.user.id] === "LATE" || notes[row.user.id]) && (
                  <input
                    className="input !py-1.5 basis-full text-sm sm:basis-56"
                    maxLength={200}
                    placeholder={t("att_note_ph")}
                    value={notes[row.user.id] ?? ""}
                    onChange={(e) => setNotes((n) => ({ ...n, [row.user.id]: e.target.value }))}
                  />
                )}
              </li>
            ))}
          </ul>

          <div className="sticky bottom-0 mt-4 flex justify-end bg-background/90 py-3 backdrop-blur">
            <button onClick={save} disabled={saving} className="btn-primary px-6 py-2.5 text-sm">{saving ? t("saving") : t("att_save")}</button>
          </div>
        </>
      )}
    </div>
  );
};

export default LessonAttendancePage;
