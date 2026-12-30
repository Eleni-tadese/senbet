import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { FiTrash2 } from "react-icons/fi";
import { firstApiError } from "../../resources/utils";
import { useConfirm } from "../../../components/ui/ConfirmProvider";
import { adminApi } from "../api";
import { levelName as localName, type Level } from "../../../lib/levels";
import UserPicker, { type PickedUser } from "./UserPicker";
import type { Subject } from "./SubjectsPage";
import { Empty, Loading, Modal, PageHeader } from "./AdminUi";

type Named = { id: number; name: string; name_am: string | null };
export type Teaching = { id: number; year: number; level: Named; subject: Named | null; teacher: { id: number; full_name: string } };

/** Who teaches which grade (and which subject) in the current school year. */
const TeachersPage = () => {
  const { t, i18n } = useTranslation();
  const confirm = useConfirm();
  const [rows, setRows] = useState<Teaching[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [year, setYear] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState<{ level: string; subject: string; teacher: PickedUser | null }>({ level: "", subject: "", teacher: null });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [teaching, allLevels, allSubjects, years] = await Promise.all([adminApi.teaching(), adminApi.levels(), adminApi.subjects(), adminApi.academicYears()]);
      setRows(teaching);
      setLevels(allLevels.filter((l: Level) => l.is_active));
      setSubjects(allSubjects.filter((s: Subject) => s.is_active));
      setYear(years.find((y) => y.is_current)?.year ?? null);
    } catch {
      toast.error(t("adm_load_failed", "Could not load this page. Please try again."));
    } finally {
      setLoading(false);
    }
  }, [t]);
  useEffect(() => { load(); }, [load]);

  const fail = (e: any) => toast.error(firstApiError(e?.response?.data) || t("adm_save_failed", "Could not save."));

  const open = (levelId?: number) => {
    setForm({ level: levelId ? String(levelId) : "", subject: "", teacher: null });
    setAdding(true);
  };

  const save = async () => {
    if (!form.level) { toast.error(t("tch_level_required")); return; }
    if (!form.teacher) { toast.error(t("tch_teacher_required")); return; }
    setSaving(true);
    try {
      await adminApi.addTeaching({ level: Number(form.level), subject: form.subject ? Number(form.subject) : null, teacher: form.teacher.id });
      toast.success(t("adm_saved", "Saved."));
      setAdding(false);
      await load();
    } catch (e) {
      fail(e);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row: Teaching) => {
    if (!(await confirm(t("tch_remove_q", { name: row.teacher.full_name })))) return;
    try {
      await adminApi.removeTeaching(row.id);
      await load();
    } catch (e) {
      fail(e);
    }
  };

  // only the subjects taught in the chosen level can be picked
  const subjectChoices = subjects.filter((s) => form.level && s.levels.includes(Number(form.level)));

  return (
    <div>
      <PageHeader
        title={t("tch_title")}
        description={year ? t("tch_desc", { year }) : t("tch_no_year")}
        actions={<button onClick={() => open()} disabled={!year} className="btn-primary px-4 py-2 text-sm">{t("tch_add")}</button>}
      />
      {loading ? <Loading /> : levels.length === 0 ? <Empty>{t("lvl_none")}</Empty> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {levels.map((level) => {
            const mine = rows.filter((r) => r.level.id === level.id);
            return (
              <section key={level.id} className="rounded-2xl border border-border bg-card p-4">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <h2 className="font-semibold text-foreground">{localName(level, i18n.language)}</h2>
                  <span className="flex items-center gap-3">
                    <Link to={`/dashboard/lessons/${level.id}`} className="text-xs font-medium text-primary hover:underline">{t("les_link")}</Link>
                    <button onClick={() => open(level.id)} disabled={!year} className="text-xs font-medium text-primary hover:underline">{t("tch_add_here")}</button>
                  </span>
                </div>
                {mine.length === 0 ? <p className="text-sm text-muted-foreground">{t("tch_none_here")}</p> : (
                  <ul className="divide-y divide-border">
                    {mine.map((row) => (
                      <li key={row.id} className="flex items-center justify-between gap-3 py-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">{row.teacher.full_name}</p>
                          <p className="text-xs text-muted-foreground">{row.subject ? localName(row.subject, i18n.language) : t("tch_whole_level")}</p>
                        </div>
                        <button onClick={() => remove(row)} title={t("srv_remove")} aria-label={t("srv_remove")} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-destructive">
                          <FiTrash2 className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}

      {adding && (
        <Modal
          title={t("tch_add")}
          onClose={() => setAdding(false)}
          footer={
            <>
              <button onClick={() => setAdding(false)} className="btn-outline px-4 py-2 text-sm">{t("cancel")}</button>
              <button onClick={save} disabled={saving} className="btn-primary px-4 py-2 text-sm">{saving ? t("saving") : t("save")}</button>
            </>
          }
        >
          <div className="space-y-4">
            <label className="block text-sm font-medium">{t("lvl_one")}
              <select className="input mt-1 w-full" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value, subject: "" })}>
                <option value="">{t("tch_pick_level")}</option>
                {levels.map((l) => <option key={l.id} value={l.id}>{localName(l, i18n.language)}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">{t("tch_subject")}
              <select className="input mt-1 w-full" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} disabled={!form.level}>
                <option value="">{t("tch_whole_level")}</option>
                {subjectChoices.map((s) => <option key={s.id} value={s.id}>{localName(s, i18n.language)}</option>)}
              </select>
              <span className="mt-1 block text-xs font-normal text-muted-foreground">{t("tch_subject_hint")}</span>
            </label>
            <UserPicker value={form.teacher} onChange={(teacher) => setForm({ ...form, teacher })} label={t("tch_teacher")} hint={t("tch_teacher_hint")} suggestRole="Teacher" suggestLabel={t("tch_current_teachers")} />
          </div>
        </Modal>
      )}
    </div>
  );
};

export default TeachersPage;
