import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { firstApiError } from "../resources/utils";
import { useAuth } from "../../context/AuthContext";
import { hasRole } from "../auth/roles";
import { useConfirm } from "../../components/ui/ConfirmProvider";
import EthiopianDateField from "../../components/ui/EthiopianDateField";
import { formatEthiopian } from "../../lib/ethiopianDate";
import { levelName as localName } from "../../lib/levels";
import { Chip, Empty, Loading, Modal, PageHeader } from "../admin-console/components/AdminUi";
import { lessonsApi, type Lesson, type LessonStatus, type MyTeaching, type SubjectChoice } from "./api";

type Form = { date: string; start_time: string; subject: string; topic: string; note: string };
const today = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10); // the date in Ethiopia
const TONE: Record<LessonStatus, "muted" | "green" | "amber"> = { PLANNED: "muted", TAUGHT: "green", SKIPPED: "amber" };

/** The lessons of one grade: its teachers add and mark them; its members only read them. */
const LevelLessonsPage = ({ levelId: given }: { levelId?: number }) => {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const confirm = useConfirm();
  const fromAddress = Number(useParams().id);
  const levelId = given ?? fromAddress;
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [subjects, setSubjects] = useState<SubjectChoice[]>([]);
  const [mine, setMine] = useState<MyTeaching[]>([]);
  const [title, setTitle] = useState("");
  const [state, setState] = useState<"loading" | "ok" | "denied">("loading");
  const [editing, setEditing] = useState<Lesson | "new" | null>(null);
  const [form, setForm] = useState<Form>({ date: today(), start_time: "", subject: "", topic: "", note: "" });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [rows, levelSubjects, teaching, levels] = await Promise.all([lessonsApi.list(levelId), lessonsApi.subjects(levelId), lessonsApi.mine(), lessonsApi.levels()]);
      setLessons(rows);
      setSubjects(levelSubjects);
      setMine(teaching.filter((m) => m.level.id === levelId));
      setTitle(localName(levels.find((l) => l.id === levelId), i18n.language));
      setState("ok");
    } catch {
      setState("denied");
    }
  }, [levelId, i18n.language]);
  useEffect(() => { load(); }, [load]);

  // Who may add lessons here, and for which subjects.
  const manager = hasRole(user, "Super_admin", "Course_coordinator");
  const wholeLevel = manager || mine.some((m) => !m.subject);
  const mySubjects = mine.filter((m) => m.subject).map((m) => m.subject!.id);
  const canAdd = wholeLevel || mySubjects.length > 0;
  const subjectChoices = wholeLevel ? subjects : subjects.filter((s) => mySubjects.includes(s.id));

  const fail = (e: any) => toast.error(firstApiError(e?.response?.data) || e?.response?.data?.detail || t("adm_save_failed", "Could not save."));

  const open = (lesson: Lesson | "new") => {
    setForm(lesson === "new"
      ? { date: today(), start_time: "", subject: wholeLevel ? "" : String(subjectChoices[0]?.id ?? ""), topic: "", note: "" }
      : { date: lesson.date, start_time: lesson.start_time ?? "", subject: lesson.subject ? String(lesson.subject.id) : "", topic: lesson.topic, note: lesson.note ?? "" });
    setEditing(lesson);
  };

  const save = async () => {
    if (!form.date) { toast.error(t("les_date_required")); return; }
    if (!form.topic.trim()) { toast.error(t("les_topic_required")); return; }
    setBusy(true);
    try {
      const body = { date: form.date, start_time: form.start_time, subject: form.subject ? Number(form.subject) : null, topic: form.topic.trim(), note: form.note.trim() };
      if (editing === "new") await lessonsApi.add({ ...body, level: levelId });
      else if (editing) await lessonsApi.change(editing.id, body);
      toast.success(t("adm_saved", "Saved."));
      setEditing(null);
      await load();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const mark = async (lesson: Lesson, status: LessonStatus) => {
    setBusy(true);
    try {
      await lessonsApi.change(lesson.id, { status });
      await load();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (lesson: Lesson) => {
    if (!(await confirm(t("les_remove_q", { topic: lesson.topic })))) return;
    try {
      await lessonsApi.remove(lesson.id);
      await load();
    } catch (e) {
      fail(e);
    }
  };

  if (state === "loading") return <Loading />;
  if (state === "denied") return <Empty>{t("les_not_yours")}</Empty>;

  return (
    <div>
      <PageHeader
        title={t("les_title", { level: title })}
        description={canAdd ? t("les_desc_teacher") : t("les_desc_member")}
        actions={canAdd ? (
          <>
            <Link to={`/dashboard/lessons/${levelId}/marks`} className="btn-outline px-4 py-2 text-sm">{t("mk_link")}</Link>
            <button onClick={() => open("new")} className="btn-primary px-4 py-2 text-sm">{t("les_add")}</button>
          </>
        ) : undefined}
      />
      {lessons.length === 0 ? <Empty>{t("les_none")}</Empty> : (
        <ul className="space-y-3">
          {lessons.map((lesson) => (
            <li key={lesson.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">
                    {formatEthiopian(lesson.date, i18n.language)}{lesson.start_time ? ` · ${lesson.start_time}` : ""}
                    {" · "}{lesson.subject ? localName(lesson.subject, i18n.language) : t("les_general")}
                  </p>
                  <p className="mt-0.5 font-semibold text-foreground">{lesson.topic}</p>
                  {lesson.teacher && <p className="text-sm text-muted-foreground">{t("tch_teacher")}: {lesson.teacher.full_name}</p>}
                  {lesson.note && <p className="mt-1 whitespace-pre-line text-sm text-foreground">{lesson.note}</p>}
                </div>
                <Chip tone={TONE[lesson.status]}>{t(`les_status_${lesson.status}`)}</Chip>
              </div>
              {lesson.can_edit && (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
                  {lesson.status !== "SKIPPED" && lesson.date <= today() && (
                    <Link to={`/dashboard/lessons/${levelId}/attendance/${lesson.id}`} className="btn-primary px-3 py-1.5 text-xs">
                      {lesson.attendance_taken ? t("att_open_taken", { n: lesson.attendance_taken }) : t("att_open")}
                    </Link>
                  )}
                  {lesson.status !== "TAUGHT" && lesson.date <= today() && <button disabled={busy} onClick={() => mark(lesson, "TAUGHT")} className="btn-outline px-3 py-1.5 text-xs">{t("les_mark_taught")}</button>}
                  {lesson.status === "PLANNED" && <button disabled={busy} onClick={() => mark(lesson, "SKIPPED")} className="btn-outline px-3 py-1.5 text-xs">{t("les_mark_skipped")}</button>}
                  {lesson.status !== "PLANNED" && !lesson.attendance_taken && <button disabled={busy} onClick={() => mark(lesson, "PLANNED")} className="btn-outline px-3 py-1.5 text-xs">{t("les_mark_planned")}</button>}
                  <button disabled={busy} onClick={() => open(lesson)} className="btn-outline px-3 py-1.5 text-xs">{t("edit", "Edit")}</button>
                  {lesson.status === "PLANNED" && <button disabled={busy} onClick={() => remove(lesson)} className="btn-outline px-3 py-1.5 text-xs text-destructive">{t("les_remove")}</button>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <Modal
          title={editing === "new" ? t("les_add") : t("les_edit")}
          onClose={() => setEditing(null)}
          footer={
            <>
              <button onClick={() => setEditing(null)} className="btn-outline px-4 py-2 text-sm">{t("cancel")}</button>
              <button onClick={save} disabled={busy} className="btn-primary px-4 py-2 text-sm">{busy ? t("saving") : t("save")}</button>
            </>
          }
        >
          <div className="space-y-4">
            <div>
              <p className="mb-1 text-sm font-medium">{t("les_date")}</p>
              <EthiopianDateField value={form.date} onChange={(iso) => setForm((f) => ({ ...f, date: iso }))} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">{t("tch_subject")}
                <select className="input mt-1 w-full" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>
                  {wholeLevel && <option value="">{t("les_general")}</option>}
                  {subjectChoices.map((s) => <option key={s.id} value={s.id}>{localName(s, i18n.language)}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium">{t("les_time")}
                <input type="time" className="input mt-1 w-full" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} />
              </label>
            </div>
            <label className="block text-sm font-medium">{t("les_topic")}
              <input className="input mt-1 w-full" maxLength={200} value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} placeholder={t("les_topic_ph")} />
            </label>
            <label className="block text-sm font-medium">{t("les_note")}
              <textarea className="input mt-1 w-full" rows={3} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            </label>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default LevelLessonsPage;
