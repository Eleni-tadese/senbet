import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import axiosInstance from "../../lib/axios";
import { useConfirm } from "../../components/ui/ConfirmProvider";
import { Chip, Empty, Loading, Modal, PageHeader } from "../admin-console/components/AdminUi";
import { firstError } from "../marks/api";

const CATEGORIES = ["WEEKLY", "FEAST", "SPECIAL"] as const;
type Category = (typeof CATEGORIES)[number];
type Hymn = { id: number; title: string; category: Category; occasion: string | null; lyrics: string; audio_url: string | null; source: string | null; status: "DRAFT" | "PUBLISHED" };
type Form = { title: string; category: Category; occasion: string; lyrics: string; audio_url: string; source: string };
const blank: Form = { title: "", category: "WEEKLY", occasion: "", lyrics: "", audio_url: "", source: "" };

/** The hymn library: members read the published hymns; the hymn department adds and publishes them. */
const HymnsPage = () => {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const [hymns, setHymns] = useState<Hymn[] | null>(null);
  const [canManage, setCanManage] = useState(false);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [reading, setReading] = useState<Hymn | null>(null);
  const [editing, setEditing] = useState<Hymn | "new" | null>(null);
  const [form, setForm] = useState<Form>(blank);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await axiosInstance.get<{ can_manage: boolean; hymns: Hymn[] }>("/api/hymns/", { params: { q, category } });
      setHymns(r.data.hymns); setCanManage(r.data.can_manage);
    } catch { setHymns([]); }
  }, [q, category]);
  // wait a moment after typing before asking the server
  useEffect(() => { const timer = setTimeout(load, 300); return () => clearTimeout(timer); }, [load]);

  const fail = (e: any) => toast.error(firstError(e) || t("adm_save_failed", "Could not save."));
  const open = (h: Hymn | "new") => {
    setForm(h === "new" ? blank : { title: h.title, category: h.category, occasion: h.occasion ?? "", lyrics: h.lyrics, audio_url: h.audio_url ?? "", source: h.source ?? "" });
    setEditing(h);
  };
  const save = async (publish: boolean) => {
    if (!form.title.trim() || !form.lyrics.trim()) { toast.error(t("hy_required")); return; }
    setBusy(true);
    try {
      const body = { ...form, ...(publish ? { status: "PUBLISHED" } : {}) };
      if (editing === "new") await axiosInstance.post("/api/hymns/", body);
      else if (editing) await axiosInstance.patch(`/api/hymns/${editing.id}/`, body);
      toast.success(t("adm_saved", "Saved.")); setEditing(null); await load();
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const setStatus = async (h: Hymn, status: "DRAFT" | "PUBLISHED") => {
    try { await axiosInstance.patch(`/api/hymns/${h.id}/`, { status }); await load(); } catch (e) { fail(e); }
  };
  const remove = async (h: Hymn) => {
    if (!(await confirm(t("hy_remove_q", { title: h.title })))) return;
    try { await axiosInstance.delete(`/api/hymns/${h.id}/`); await load(); } catch (e) { fail(e); }
  };
  const isDraft = editing === "new" || (editing && editing.status === "DRAFT");

  return (
    <div>
      <PageHeader title={t("hy_title")} description={canManage ? t("hy_desc_leader") : t("hy_desc_member")} actions={<>
        <Link to="/dashboard/hymn-plans" className="btn-outline px-4 py-2 text-sm">{t("hp_title")}</Link>
        {canManage && <button onClick={() => open("new")} className="btn-primary px-4 py-2 text-sm">{t("hy_add")}</button>}
      </>} />
      <div className="mb-4 flex flex-wrap gap-3">
        <input className="input !w-auto min-w-0 flex-1 basis-56 !py-2" placeholder={t("hy_search")} value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input !w-auto !py-2" value={category} onChange={(e) => setCategory(e.target.value)} aria-label={t("hy_category")}>
          <option value="">{t("hy_all")}</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{t(`hy_cat_${c}`)}</option>)}
        </select>
      </div>
      {hymns === null ? <Loading /> : hymns.length === 0 ? <Empty>{t("hy_none")}</Empty> : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {hymns.map((h) => (
            <li key={h.id} className="rounded-2xl border border-border bg-card p-4">
              <button type="button" onClick={() => setReading(h)} className="block w-full text-left">
                <span className="flex flex-wrap items-start justify-between gap-2">
                  <span className="font-ethiopic font-semibold text-foreground">{h.title}</span>
                  <span className="flex gap-1.5">
                    <Chip tone="primary">{t(`hy_cat_${h.category}`)}</Chip>
                    {h.status === "DRAFT" && <Chip tone="amber">{t("ev_status_DRAFT")}</Chip>}
                  </span>
                </span>
                {h.occasion && <span className="mt-0.5 block text-xs text-muted-foreground">{h.occasion}</span>}
                <span className="mt-1 line-clamp-2 block whitespace-pre-line font-ethiopic text-sm text-muted-foreground">{h.lyrics}</span>
              </button>
              {canManage && (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
                  {h.status === "DRAFT" ? <button onClick={() => setStatus(h, "PUBLISHED")} className="btn-primary px-3 py-1.5 text-xs">{t("ev_publish")}</button>
                    : <button onClick={() => setStatus(h, "DRAFT")} className="btn-outline px-3 py-1.5 text-xs">{t("hy_unpublish")}</button>}
                  <button onClick={() => open(h)} className="btn-outline px-3 py-1.5 text-xs">{t("edit", "Edit")}</button>
                  {h.status === "DRAFT" && <button onClick={() => remove(h)} className="btn-outline px-3 py-1.5 text-xs text-destructive">{t("les_remove")}</button>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {reading && (
        <Modal wide title={reading.title} onClose={() => setReading(null)}>
          <p className="mb-3 text-xs text-muted-foreground">{[t(`hy_cat_${reading.category}`), reading.occasion, reading.source].filter(Boolean).join(" · ")}</p>
          <p className="whitespace-pre-line font-ethiopic text-base leading-8 text-foreground">{reading.lyrics}</p>
          {reading.audio_url && <a href={reading.audio_url} target="_blank" rel="noopener noreferrer" className="btn-outline mt-4 inline-block px-4 py-2 text-sm">{t("hy_listen")}</a>}
        </Modal>
      )}

      {editing && (
        <Modal wide title={editing === "new" ? t("hy_add") : t("hy_edit")} onClose={() => setEditing(null)}
          footer={<>
            <button onClick={() => setEditing(null)} className="btn-outline px-4 py-2 text-sm">{t("cancel")}</button>
            <button onClick={() => save(false)} disabled={busy} className={`${isDraft ? "btn-outline" : "btn-primary"} px-4 py-2 text-sm`}>{busy ? t("saving") : isDraft ? t("ev_save_draft") : t("save")}</button>
            {isDraft && <button onClick={() => save(true)} disabled={busy} className="btn-primary px-4 py-2 text-sm">{t("ev_save_publish")}</button>}
          </>}>
          <div className="space-y-4">
            <label className="block text-sm font-medium">{t("ev_name")}
              <input className="input mt-1 w-full font-ethiopic" maxLength={200} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">{t("hy_category")}
                <select className="input mt-1 w-full" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Category })}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{t(`hy_cat_${c}`)}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium">{t("hy_occasion")}
                <input className="input mt-1 w-full" maxLength={100} value={form.occasion} onChange={(e) => setForm({ ...form, occasion: e.target.value })} />
              </label>
            </div>
            <label className="block text-sm font-medium">{t("hy_words")}
              <textarea className="input mt-1 w-full font-ethiopic" rows={8} value={form.lyrics} onChange={(e) => setForm({ ...form, lyrics: e.target.value })} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">{t("hy_audio")}
                <input className="input mt-1 w-full" placeholder="https://" maxLength={500} value={form.audio_url} onChange={(e) => setForm({ ...form, audio_url: e.target.value })} />
              </label>
              <label className="block text-sm font-medium">{t("hy_source")}
                <input className="input mt-1 w-full" maxLength={200} value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} />
              </label>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default HymnsPage;
