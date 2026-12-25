import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { firstApiError } from "../../resources/utils";
import { adminApi } from "../api";
import { levelName, type Level } from "../../../lib/levels";
import { Chip, Empty, Loading, Modal, PageHeader } from "./AdminUi";

type Form = { name: string; name_am: string; kind: Level["kind"]; position: string };
const EMPTY: Form = { name: "", name_am: "", kind: "GRADE", position: "" };

/** The school's own list of levels: pre-school classes, grades, step courses. */
const LevelsPage = () => {
  const { t, i18n } = useTranslation();
  const [items, setItems] = useState<Level[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Level | "new" | null>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await adminApi.levels());
    } catch {
      toast.error(t("adm_load_failed", "Could not load this page. Please try again."));
    } finally {
      setLoading(false);
    }
  }, [t]);
  useEffect(() => { load(); }, [load]);

  const fail = (e: any) => toast.error(firstApiError(e?.response?.data) || t("adm_save_failed", "Could not save."));
  const kindLabel = (kind: Level["kind"]) => t(`lvl_kind_${kind}`);

  const open = (level: Level | "new") => {
    setForm(level === "new" ? EMPTY : { name: level.name, name_am: level.name_am ?? "", kind: level.kind, position: String(level.position) });
    setEditing(level);
  };

  const save = async () => {
    if (!form.name.trim()) { toast.error(t("lvl_name_required")); return; }
    setSaving(true);
    try {
      const body: Record<string, unknown> = { name: form.name.trim(), name_am: form.name_am.trim(), kind: form.kind };
      if (form.position.trim()) body.position = Number(form.position);
      if (editing === "new") await adminApi.createLevel(body);
      else if (editing) await adminApi.updateLevel(editing.id, body);
      toast.success(t("adm_saved", "Saved."));
      setEditing(null);
      await load();
    } catch (e) {
      fail(e);
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (level: Level) => {
    try {
      await adminApi.updateLevel(level.id, { is_active: !level.is_active });
      await load();
    } catch (e) {
      fail(e);
    }
  };

  return (
    <div>
      <PageHeader
        title={t("lvl_title")}
        description={t("lvl_desc")}
        actions={<button onClick={() => open("new")} className="btn-primary px-4 py-2 text-sm">{t("lvl_add")}</button>}
      />
      {loading ? <Loading /> : items.length === 0 ? <Empty>{t("lvl_none")}</Empty> : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-semibold">{t("lvl_name")}</th>
                <th className="px-4 py-3 font-semibold">{t("lvl_kind")}</th>
                <th className="px-4 py-3 font-semibold">{t("lvl_members")}</th>
                <th className="px-4 py-3 font-semibold">{t("flt_status", "Status")}</th>
                <th className="px-4 py-3 text-right font-semibold">{t("adm_actions", "Actions")}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((level) => (
                <tr key={level.id} className={`border-t border-border ${level.is_active ? "" : "opacity-60"}`}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-foreground">{levelName(level, i18n.language)}</p>
                    {level.name_am && <p className="text-xs text-muted-foreground">{i18n.language.startsWith("am") ? level.name : level.name_am}</p>}
                  </td>
                  <td className="px-4 py-3">{kindLabel(level.kind)}</td>
                  <td className="px-4 py-3">{level.members ?? 0}</td>
                  <td className="px-4 py-3"><Chip tone={level.is_active ? "green" : "muted"}>{level.is_active ? t("lvl_in_use") : t("lvl_off")}</Chip></td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => open(level)} className="btn-outline px-3 py-1.5 text-xs">{t("edit", "Edit")}</button>
                      <button onClick={() => toggle(level)} className="btn-outline px-3 py-1.5 text-xs">{level.is_active ? t("lvl_switch_off") : t("lvl_switch_on")}</button>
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
          title={editing === "new" ? t("lvl_add") : t("lvl_edit")}
          onClose={() => setEditing(null)}
          footer={
            <>
              <button onClick={() => setEditing(null)} className="btn-outline px-4 py-2 text-sm">{t("cancel")}</button>
              <button onClick={save} disabled={saving} className="btn-primary px-4 py-2 text-sm">{saving ? t("saving") : t("save")}</button>
            </>
          }
        >
          <div className="space-y-4">
            <label className="block text-sm font-medium">{t("lvl_name")}
              <input className="input mt-1 w-full" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Grade 1" />
            </label>
            <label className="block text-sm font-medium">{t("lvl_name_am")}
              <input className="input mt-1 w-full" value={form.name_am} onChange={(e) => setForm({ ...form, name_am: e.target.value })} placeholder="1ኛ ክፍል" />
            </label>
            <label className="block text-sm font-medium">{t("lvl_kind")}
              <select className="input mt-1 w-full" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as Level["kind"] })}>
                {(["PRESCHOOL", "GRADE", "COURSE"] as const).map((kind) => <option key={kind} value={kind}>{kindLabel(kind)}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">{t("lvl_position")}
              <input className="input mt-1 w-full" inputMode="numeric" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value.replace(/\D/g, "") })} />
              <span className="mt-1 block text-xs font-normal text-muted-foreground">{t("lvl_position_hint")}</span>
            </label>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default LevelsPage;
