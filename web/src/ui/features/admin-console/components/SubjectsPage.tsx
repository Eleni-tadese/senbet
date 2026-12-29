import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { firstApiError } from "../../resources/utils";
import { adminApi } from "../api";
import { levelName as localName, type Level } from "../../../lib/levels";
import { Chip, Empty, Loading, Modal, PageHeader } from "./AdminUi";

export type Subject = { id: number; name: string; name_am: string | null; position: number; is_active: boolean; levels: number[] };
type Form = { name: string; name_am: string; levels: number[] };

/** The subjects of the curriculum, and the levels each one is taught in. */
const SubjectsPage = () => {
  const { t, i18n } = useTranslation();
  const [items, setItems] = useState<Subject[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Subject | "new" | null>(null);
  const [form, setForm] = useState<Form>({ name: "", name_am: "", levels: [] });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [subjects, allLevels] = await Promise.all([adminApi.subjects(), adminApi.levels()]);
      setItems(subjects);
      setLevels(allLevels.filter((l) => l.is_active));
    } catch {
      toast.error(t("adm_load_failed", "Could not load this page. Please try again."));
    } finally {
      setLoading(false);
    }
  }, [t]);
  useEffect(() => { load(); }, [load]);

  const fail = (e: any) => toast.error(firstApiError(e?.response?.data) || t("adm_save_failed", "Could not save."));
  const nameOf = (id: number) => localName(levels.find((l) => l.id === id), i18n.language);

  const open = (s: Subject | "new") => {
    // a new subject starts with every grade ticked (not pre-school), which is the usual case
    setForm(s === "new" ? { name: "", name_am: "", levels: levels.filter((l) => l.kind === "GRADE").map((l) => l.id) } : { name: s.name, name_am: s.name_am ?? "", levels: s.levels });
    setEditing(s);
  };
  const tick = (id: number) => setForm((f) => ({ ...f, levels: f.levels.includes(id) ? f.levels.filter((x) => x !== id) : [...f.levels, id] }));

  const save = async () => {
    if (!form.name.trim()) { toast.error(t("sub_name_required")); return; }
    setSaving(true);
    try {
      const body = { name: form.name.trim(), name_am: form.name_am.trim(), levels: form.levels };
      if (editing === "new") await adminApi.createSubject(body);
      else if (editing) await adminApi.updateSubject(editing.id, body);
      toast.success(t("adm_saved", "Saved."));
      setEditing(null);
      await load();
    } catch (e) {
      fail(e);
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (s: Subject) => {
    try {
      await adminApi.updateSubject(s.id, { is_active: !s.is_active });
      await load();
    } catch (e) {
      fail(e);
    }
  };

  /** "Grade 1 – Grade 12" when the levels are one unbroken run, otherwise the names one by one. */
  const levelsText = (ids: number[]) => {
    const taught = levels.filter((l) => ids.includes(l.id));
    if (taught.length === 0) return t("sub_no_levels");
    const places = taught.map((l) => levels.indexOf(l));
    const unbroken = places.every((place, i) => i === 0 || place === places[i - 1] + 1);
    if (unbroken && taught.length > 2) return `${localName(taught[0], i18n.language)} – ${localName(taught[taught.length - 1], i18n.language)}`;
    return taught.map((l) => localName(l, i18n.language)).join(", ");
  };

  return (
    <div>
      <PageHeader
        title={t("sub_title")}
        description={t("sub_desc")}
        actions={<button onClick={() => open("new")} className="btn-primary px-4 py-2 text-sm">{t("sub_add")}</button>}
      />
      {loading ? <Loading /> : items.length === 0 ? <Empty>{t("sub_none")}</Empty> : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-semibold">{t("lvl_name")}</th>
                <th className="px-4 py-3 font-semibold">{t("sub_taught_in")}</th>
                <th className="px-4 py-3 font-semibold">{t("flt_status", "Status")}</th>
                <th className="px-4 py-3 text-right font-semibold">{t("adm_actions", "Actions")}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((s) => (
                <tr key={s.id} className={`border-t border-border align-top ${s.is_active ? "" : "opacity-60"}`}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-foreground">{localName(s, i18n.language)}</p>
                    {s.name_am && <p className="text-xs text-muted-foreground">{i18n.language.startsWith("am") ? s.name : s.name_am}</p>}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{levelsText(s.levels)}</td>
                  <td className="px-4 py-3"><Chip tone={s.is_active ? "green" : "muted"}>{s.is_active ? t("lvl_in_use") : t("lvl_off")}</Chip></td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => open(s)} className="btn-outline px-3 py-1.5 text-xs">{t("edit", "Edit")}</button>
                      <button onClick={() => toggle(s)} className="btn-outline px-3 py-1.5 text-xs">{s.is_active ? t("lvl_switch_off") : t("lvl_switch_on")}</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <Modal
          wide
          title={editing === "new" ? t("sub_add") : t("sub_edit")}
          onClose={() => setEditing(null)}
          footer={
            <>
              <button onClick={() => setEditing(null)} className="btn-outline px-4 py-2 text-sm">{t("cancel")}</button>
              <button onClick={save} disabled={saving} className="btn-primary px-4 py-2 text-sm">{saving ? t("saving") : t("save")}</button>
            </>
          }
        >
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">{t("lvl_name")}
                <input className="input mt-1 w-full" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ge'ez" />
              </label>
              <label className="block text-sm font-medium">{t("lvl_name_am")}
                <input className="input mt-1 w-full" value={form.name_am} onChange={(e) => setForm({ ...form, name_am: e.target.value })} placeholder="ግእዝ" />
              </label>
            </div>
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium">{t("sub_taught_in")}</p>
                <div className="flex gap-3 text-xs">
                  <button type="button" className="text-primary hover:underline" onClick={() => setForm({ ...form, levels: levels.map((l) => l.id) })}>{t("sub_all")}</button>
                  <button type="button" className="text-primary hover:underline" onClick={() => setForm({ ...form, levels: [] })}>{t("sub_clear")}</button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {levels.map((l) => (
                  <label key={l.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted">
                    <input type="checkbox" checked={form.levels.includes(l.id)} onChange={() => tick(l.id)} className="h-4 w-4" />
                    <span>{nameOf(l.id)}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default SubjectsPage;
