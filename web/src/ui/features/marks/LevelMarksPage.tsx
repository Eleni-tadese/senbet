import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { useConfirm } from "../../components/ui/ConfirmProvider";
import EthiopianDateField from "../../components/ui/EthiopianDateField";
import { formatEthiopian } from "../../lib/ethiopianDate";
import { levelName as localName } from "../../lib/levels";
import { Chip, Empty, Loading, Modal, PageHeader } from "../admin-console/components/AdminUi";
import { lessonsApi, type MyTeaching, type SubjectChoice } from "../lessons/api";
import { useAuth } from "../../context/AuthContext";
import { hasRole } from "../auth/roles";
import { firstError, KINDS, marksApi, type Assessment, type Kind } from "./api";

type Form = { kind: Kind; title: string; date: string; max_score: string; subject: string };
const today = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10); // the date in Ethiopia

/** The tests (quiz, assignment, oral test, exam) of one grade. Its teachers add them and write the marks. */
const LevelMarksPage = () => {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const confirm = useConfirm();
  const levelId = Number(useParams().id);
  const [tests, setTests] = useState<Assessment[]>([]);
  const [subjects, setSubjects] = useState<SubjectChoice[]>([]);
  const [mine, setMine] = useState<MyTeaching[]>([]);
  const [title, setTitle] = useState("");
  const [state, setState] = useState<"loading" | "ok" | "denied">("loading");
  const [editing, setEditing] = useState<Assessment | "new" | null>(null);
  const [form, setForm] = useState<Form>({ kind: "QUIZ", title: "", date: today(), max_score: "10", subject: "" });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [rows, levelSubjects, teaching, levels] = await Promise.all([marksApi.list(levelId), lessonsApi.subjects(levelId), lessonsApi.mine(), lessonsApi.levels()]);
      setTests(rows);
      setSubjects(levelSubjects);
      setMine(teaching.filter((m) => m.level.id === levelId));
      setTitle(localName(levels.find((l) => l.id === levelId), i18n.language));
      setState("ok");
    } catch {
      setState("denied");
    }
  }, [levelId, i18n.language]);
  useEffect(() => { load(); }, [load]);

  // which subjects I may set a test for
  const wholeLevel = hasRole(user, "Super_admin", "Course_coordinator") || mine.some((m) => !m.subject);
  const mySubjects = mine.filter((m) => m.subject).map((m) => m.subject!.id);
  const subjectChoices = wholeLevel ? subjects : subjects.filter((s) => mySubjects.includes(s.id));
  const fail = (e: any) => toast.error(firstError(e) || t("adm_save_failed", "Could not save."));

  const open = (a: Assessment | "new") => {
    setForm(a === "new"
      ? { kind: "QUIZ", title: "", date: today(), max_score: "10", subject: wholeLevel ? "" : String(subjectChoices[0]?.id ?? "") }
      : { kind: a.kind, title: a.title, date: a.date, max_score: String(a.max_score), subject: a.subject ? String(a.subject.id) : "" });
    setEditing(a);
  };
  const save = async () => {
    if (!form.title.trim()) { toast.error(t("mk_title_required")); return; }
    setBusy(true);
    try {
      const body = { kind: form.kind, title: form.title.trim(), date: form.date, max_score: Number(form.max_score), subject: form.subject ? Number(form.subject) : null };
      if (editing === "new") await marksApi.add({ ...body, level: levelId });
      else if (editing) await marksApi.change(editing.id, body);
      toast.success(t("adm_saved", "Saved."));
      setEditing(null);
      await load();
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const remove = async (a: Assessment) => {
    if (!(await confirm(t("mk_remove_q", { title: a.title })))) return;
    try { await marksApi.remove(a.id); await load(); } catch (e) { fail(e); }
  };

  if (state === "loading") return <Loading />;
  if (state === "denied") return <Empty>{t("les_not_yours")}</Empty>;

  return (
    <div>
      <PageHeader title={t("mk_title", { level: title })} description={t("mk_desc")} actions={<button onClick={() => open("new")} className="btn-primary px-4 py-2 text-sm">{t("mk_add")}</button>} />
      {tests.length === 0 ? <Empty>{t("mk_none")}</Empty> : (
        <ul className="space-y-3">
          {tests.map((a) => (
            <li key={a.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">{formatEthiopian(a.date, i18n.language)} · {a.subject ? localName(a.subject, i18n.language) : t("les_general")}</p>
                  <p className="mt-0.5 font-semibold text-foreground">{a.title}</p>
                  <p className="text-sm text-muted-foreground">{t("mk_out_of", { max: a.max_score })} · {t("mk_marked", { n: a.marked ?? 0 })}</p>
                </div>
                <Chip tone={a.kind === "EXAM" ? "primary" : "muted"}>{t(`mk_kind_${a.kind}`)}</Chip>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
                {a.date <= today() && <Link to={`/dashboard/lessons/${levelId}/marks/${a.id}`} className="btn-primary px-3 py-1.5 text-xs">{t("mk_write")}</Link>}
                <button onClick={() => open(a)} className="btn-outline px-3 py-1.5 text-xs">{t("edit", "Edit")}</button>
                {!a.marked && <button onClick={() => remove(a)} className="btn-outline px-3 py-1.5 text-xs text-destructive">{t("les_remove")}</button>}
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <Modal
          title={editing === "new" ? t("mk_add") : t("mk_edit")}
          onClose={() => setEditing(null)}
          footer={<><button onClick={() => setEditing(null)} className="btn-outline px-4 py-2 text-sm">{t("cancel")}</button><button onClick={save} disabled={busy} className="btn-primary px-4 py-2 text-sm">{busy ? t("saving") : t("save")}</button></>}
        >
          <div className="space-y-4">
            <label className="block text-sm font-medium">{t("mk_name")}
              <input className="input mt-1 w-full" maxLength={200} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder={t("mk_name_ph")} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">{t("ev_kind")}
                <select className="input mt-1 w-full" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as Kind })}>
                  {KINDS.map((k) => <option key={k} value={k}>{t(`mk_kind_${k}`)}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium">{t("tch_subject")}
                <select className="input mt-1 w-full" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>
                  {wholeLevel && <option value="">{t("les_general")}</option>}
                  {subjectChoices.map((s) => <option key={s.id} value={s.id}>{localName(s, i18n.language)}</option>)}
                </select>
              </label>
            </div>
            <div>
              <p className="mb-1 text-sm font-medium">{t("mk_day")}</p>
              <EthiopianDateField value={form.date} onChange={(iso) => setForm((f) => ({ ...f, date: iso }))} />
            </div>
            <label className="block text-sm font-medium">{t("mk_max")}
              <input type="number" min={1} max={1000} className="input mt-1 w-full" value={form.max_score} onChange={(e) => setForm({ ...form, max_score: e.target.value })} />
            </label>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default LevelMarksPage;
