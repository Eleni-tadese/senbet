import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import axiosInstance from "../../lib/axios";
import { Chip, Empty, Loading, Modal, PageHeader } from "../admin-console/components/AdminUi";
import { firstError } from "../marks/api";

type Kind = "FILE" | "BOOK";
type Item = { id: number; title: string; author: string | null; category: string | null; kind: Kind; description: string | null; url: string | null; copies: number | null; is_active: boolean };
type Form = { title: string; author: string; category: string; kind: Kind; description: string; url: string; copies: string };
const blank: Form = { title: "", author: "", category: "", kind: "FILE", description: "", url: "", copies: "" };

/** The library: files to open by a link, and the paper books the Sunday school keeps. */
const LibraryPage = () => {
  const { t } = useTranslation();
  const [items, setItems] = useState<Item[] | null>(null);
  const [canManage, setCanManage] = useState(false);
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Item | "new" | null>(null);
  const [form, setForm] = useState<Form>(blank);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await axiosInstance.get<{ can_manage: boolean; items: Item[] }>("/api/library/", { params: { q } });
      setItems(r.data.items); setCanManage(r.data.can_manage);
    } catch { setItems([]); }
  }, [q]);
  useEffect(() => { const timer = setTimeout(load, 300); return () => clearTimeout(timer); }, [load]);

  const fail = (e: any) => toast.error(firstError(e) || t("adm_save_failed", "Could not save."));
  const open = (i: Item | "new") => {
    setForm(i === "new" ? blank : { title: i.title, author: i.author ?? "", category: i.category ?? "", kind: i.kind, description: i.description ?? "", url: i.url ?? "", copies: i.copies === null ? "" : String(i.copies) });
    setEditing(i);
  };
  const save = async () => {
    if (!form.title.trim()) { toast.error(t("lib_title_required")); return; }
    setBusy(true);
    try {
      if (editing === "new") await axiosInstance.post("/api/library/", form);
      else if (editing) await axiosInstance.patch(`/api/library/${editing.id}/`, form);
      toast.success(t("adm_saved", "Saved.")); setEditing(null); await load();
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const toggle = async (i: Item) => {
    try { await axiosInstance.patch(`/api/library/${i.id}/`, { is_active: !i.is_active }); await load(); } catch (e) { fail(e); }
  };

  return (
    <div>
      <PageHeader title={t("lib_title")} description={canManage ? t("lib_desc_manager") : t("lib_desc_member")} actions={canManage ? <button onClick={() => open("new")} className="btn-primary px-4 py-2 text-sm">{t("lib_add")}</button> : undefined} />
      <input className="input mb-4 w-full !py-2 sm:max-w-md" placeholder={t("lib_search")} value={q} onChange={(e) => setQ(e.target.value)} />
      {items === null ? <Loading /> : items.length === 0 ? <Empty>{t("lib_none")}</Empty> : (
        <ul className="space-y-3">
          {items.map((i) => (
            <li key={i.id} className={`rounded-2xl border border-border bg-card p-4 ${i.is_active ? "" : "opacity-60"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-foreground">{i.title}</p>
                  <p className="text-sm text-muted-foreground">{[i.author, i.category, i.kind === "BOOK" && i.copies !== null ? t("lib_copies_n", { n: i.copies }) : null].filter(Boolean).join(" · ")}</p>
                  {i.description && <p className="mt-1 whitespace-pre-line text-sm text-foreground">{i.description}</p>}
                </div>
                <span className="flex gap-1.5">
                  <Chip tone={i.kind === "FILE" ? "primary" : "muted"}>{t(`lib_kind_${i.kind}`)}</Chip>
                  {!i.is_active && <Chip tone="amber">{t("lib_off")}</Chip>}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {i.url && <a href={i.url} target="_blank" rel="noopener noreferrer" className="btn-primary px-3 py-1.5 text-xs">{t("lib_open")}</a>}
                {canManage && <button onClick={() => open(i)} className="btn-outline px-3 py-1.5 text-xs">{t("edit", "Edit")}</button>}
                {canManage && <button onClick={() => toggle(i)} className="btn-outline px-3 py-1.5 text-xs">{i.is_active ? t("lib_switch_off") : t("lib_switch_on")}</button>}
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <Modal title={editing === "new" ? t("lib_add") : t("lib_edit")} onClose={() => setEditing(null)}
          footer={<><button onClick={() => setEditing(null)} className="btn-outline px-4 py-2 text-sm">{t("cancel")}</button><button onClick={save} disabled={busy} className="btn-primary px-4 py-2 text-sm">{busy ? t("saving") : t("save")}</button></>}>
          <div className="space-y-4">
            <label className="block text-sm font-medium">{t("ev_name")}
              <input className="input mt-1 w-full" maxLength={200} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">{t("lib_kind")}
                <select className="input mt-1 w-full" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as Kind })}>
                  <option value="FILE">{t("lib_kind_FILE")}</option>
                  <option value="BOOK">{t("lib_kind_BOOK")}</option>
                </select>
              </label>
              <label className="block text-sm font-medium">{t("lib_category")}
                <input className="input mt-1 w-full" maxLength={100} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
              </label>
            </div>
            <label className="block text-sm font-medium">{t("lib_author")}
              <input className="input mt-1 w-full" maxLength={150} value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} />
            </label>
            <label className="block text-sm font-medium">{form.kind === "FILE" ? t("lib_link") : t("lib_link_optional")}
              <input className="input mt-1 w-full" placeholder="https://" maxLength={500} value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
            </label>
            {form.kind === "BOOK" && (
              <label className="block text-sm font-medium">{t("lib_copies")}
                <input type="number" min={0} className="input mt-1 w-full" value={form.copies} onChange={(e) => setForm({ ...form, copies: e.target.value })} />
              </label>
            )}
            <label className="block text-sm font-medium">{t("ev_description")}
              <textarea className="input mt-1 w-full" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </label>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default LibraryPage;
