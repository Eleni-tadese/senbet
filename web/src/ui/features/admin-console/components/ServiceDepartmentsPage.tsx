import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { firstApiError } from "../../resources/utils";
import { adminApi } from "../api";
import { levelName as localName } from "../../../lib/levels";
import UserPicker, { type PickedUser } from "./UserPicker";
import { Chip, Empty, Loading, Modal, PageHeader } from "./AdminUi";

export type ServiceDepartment = {
  id: number; name: string; name_am: string | null; summary: string | null; description: string | null;
  position: number; is_active: boolean; photo?: string | null; head: { id: number; full_name: string } | null; members?: number;
};
type Form = { name: string; name_am: string; summary: string; description: string; head: PickedUser | null };
const EMPTY: Form = { name: "", name_am: "", summary: "", description: "", head: null };

/** The school's service departments (ክፍላት): what each one does and who leads it. */
const ServiceDepartmentsPage = () => {
  const { t, i18n } = useTranslation();
  const [items, setItems] = useState<ServiceDepartment[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<ServiceDepartment | "new" | null>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await adminApi.serviceDepartments());
    } catch {
      toast.error(t("adm_load_failed", "Could not load this page. Please try again."));
    } finally {
      setLoading(false);
    }
  }, [t]);
  useEffect(() => { load(); }, [load]);

  const fail = (e: any) => toast.error(firstApiError(e?.response?.data) || t("adm_save_failed", "Could not save."));

  const open = (d: ServiceDepartment | "new") => {
    setForm(d === "new" ? EMPTY : { name: d.name, name_am: d.name_am ?? "", summary: d.summary ?? "", description: d.description ?? "", head: d.head });
    setPhoto(null);
    setEditing(d);
  };

  const save = async () => {
    if (!form.name.trim()) { toast.error(t("dpt_name_required")); return; }
    setSaving(true);
    try {
      const body = { name: form.name.trim(), name_am: form.name_am.trim(), summary: form.summary.trim(), description: form.description.trim(), head: form.head?.id ?? null };
      // a picture can only travel in a form, so the picture is sent on its own after the text is saved
      const saved = editing === "new" ? await adminApi.createServiceDepartment(body) : await adminApi.updateServiceDepartment((editing as ServiceDepartment).id, body);
      if (photo) {
        const form = new FormData();
        form.append("photo", photo);
        await adminApi.updateServiceDepartment(saved.id, form);
      }
      toast.success(t("adm_saved", "Saved."));
      setEditing(null);
      await load();
    } catch (e) {
      fail(e);
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (d: ServiceDepartment) => {
    try {
      await adminApi.updateServiceDepartment(d.id, { is_active: !d.is_active });
      await load();
    } catch (e) {
      fail(e);
    }
  };

  return (
    <div>
      <PageHeader
        title={t("dpt_title")}
        description={t("dpt_desc")}
        actions={<button onClick={() => open("new")} className="btn-primary px-4 py-2 text-sm">{t("dpt_add")}</button>}
      />
      {loading ? <Loading /> : items.length === 0 ? <Empty>{t("dpt_none")}</Empty> : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-semibold">{t("lvl_name")}</th>
                <th className="px-4 py-3 font-semibold">{t("dpt_head")}</th>
                <th className="px-4 py-3 font-semibold">{t("dpt_serving")}</th>
                <th className="px-4 py-3 font-semibold">{t("flt_status", "Status")}</th>
                <th className="px-4 py-3 text-right font-semibold">{t("adm_actions", "Actions")}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((d) => (
                <tr key={d.id} className={`border-t border-border align-top ${d.is_active ? "" : "opacity-60"}`}>
                  <td className="px-4 py-3">
                    {d.photo && <img src={d.photo} alt="" className="mb-2 h-12 w-20 rounded-lg object-cover" />}
                    <p className="font-medium text-foreground">{localName(d, i18n.language)}</p>
                    {d.name_am && <p className="text-xs text-muted-foreground">{i18n.language.startsWith("am") ? d.name : d.name_am}</p>}
                    {d.summary && <p className="mt-1 max-w-md text-xs text-muted-foreground">{d.summary}</p>}
                  </td>
                  <td className="px-4 py-3">{d.head ? d.head.full_name : <span className="text-muted-foreground">{t("dpt_no_head")}</span>}</td>
                  <td className="px-4 py-3">{d.members ?? 0}</td>
                  <td className="px-4 py-3"><Chip tone={d.is_active ? "green" : "muted"}>{d.is_active ? t("lvl_in_use") : t("lvl_off")}</Chip></td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Link to={`/dashboard/departments/${d.id}/people`} className="btn-outline px-3 py-1.5 text-xs">{t("srv_people")}</Link>
                      <button onClick={() => open(d)} className="btn-outline px-3 py-1.5 text-xs">{t("edit", "Edit")}</button>
                      <button onClick={() => toggle(d)} className="btn-outline px-3 py-1.5 text-xs">{d.is_active ? t("lvl_switch_off") : t("lvl_switch_on")}</button>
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
          title={editing === "new" ? t("dpt_add") : t("dpt_edit")}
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
                <input className="input mt-1 w-full" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Hymn" />
              </label>
              <label className="block text-sm font-medium">{t("lvl_name_am")}
                <input className="input mt-1 w-full" value={form.name_am} onChange={(e) => setForm({ ...form, name_am: e.target.value })} placeholder="መዝሙር ክፍል" />
              </label>
            </div>
            <label className="block text-sm font-medium">{t("dpt_summary")}
              <input className="input mt-1 w-full" maxLength={200} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
              <span className="mt-1 block text-xs font-normal text-muted-foreground">{t("dpt_summary_hint")}</span>
            </label>
            <label className="block text-sm font-medium">{t("dpt_description")}
              <textarea className="input mt-1 w-full" rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </label>
            <label className="block text-sm font-medium">{t("dpt_photo")}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
                className="mt-1 block w-full text-sm text-muted-foreground file:mr-3 file:rounded-xl file:border-0 file:bg-accent file:px-4 file:py-2 file:text-sm file:font-semibold file:text-accent-foreground" />
              <span className="mt-1 block text-xs font-normal text-muted-foreground">{t("dpt_photo_hint")}</span>
            </label>
            <UserPicker value={form.head} onChange={(head) => setForm({ ...form, head })} label={t("dpt_head")} hint={t("dpt_head_hint")} />
          </div>
        </Modal>
      )}
    </div>
  );
};

export default ServiceDepartmentsPage;
