import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import axiosInstance from "../../lib/axios";
import { useConfirm } from "../../components/ui/ConfirmProvider";
import EthiopianDateField from "../../components/ui/EthiopianDateField";
import { formatEthiopian } from "../../lib/ethiopianDate";
import { levelName as localName } from "../../lib/levels";
import { Chip, Empty, Loading, Modal, PageHeader } from "../admin-console/components/AdminUi";
import { dayInEthiopia } from "../followup/api";
import { firstError } from "../marks/api";

type Named = { id: number; name: string; name_am: string | null };
type Ann = { id: number; title: string; body: string; audience: "PUBLIC" | "MEMBERS"; level: Named | null; publish_at: string; ends_at: string | null; state: "SCHEDULED" | "SHOWN" | "ENDED" };
type Form = { title: string; body: string; audience: "PUBLIC" | "MEMBERS"; level: string; start: string; end: string };
const today = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
const blank = (): Form => ({ title: "", body: "", audience: "MEMBERS", level: "", start: today(), end: "" });
// a day in Ethiopia as a moment: the start of that day, or its end
const startOf = (day: string) => `${day}T00:00:00+03:00`;
const endOf = (day: string) => `${day}T23:59:00+03:00`;
const TONE = { SCHEDULED: "amber", SHOWN: "green", ENDED: "muted" } as const;

/** The announcements. Members read the ones shown now; the office writes, schedules and ends them. */
const AnnouncementsPage = () => {
  const { t, i18n } = useTranslation();
  const confirm = useConfirm();
  const [rows, setRows] = useState<Ann[] | null>(null);
  const [canManage, setCanManage] = useState(false);
  const [levels, setLevels] = useState<Named[]>([]);
  const [editing, setEditing] = useState<Ann | "new" | null>(null);
  const [form, setForm] = useState<Form>(blank);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      // first ask as a reader; a writer then asks again for everything
      let r = await axiosInstance.get<{ can_manage: boolean; announcements: Ann[] }>("/api/announcements/");
      if (r.data.can_manage) r = await axiosInstance.get("/api/announcements/", { params: { all: 1 } });
      setRows(r.data.announcements); setCanManage(r.data.can_manage);
    } catch { setRows([]); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (canManage) axiosInstance.get<Named[]>("/api/levels/").then((r) => setLevels(r.data)).catch(() => undefined); }, [canManage]);

  const fail = (e: any) => toast.error(firstError(e) || t("adm_save_failed", "Could not save."));
  const open = (a: Ann | "new") => {
    setForm(a === "new" ? blank() : { title: a.title, body: a.body, audience: a.audience, level: a.level ? String(a.level.id) : "", start: dayInEthiopia(a.publish_at), end: a.ends_at ? dayInEthiopia(a.ends_at) : "" });
    setEditing(a);
  };
  const save = async () => {
    if (!form.title.trim() || !form.body.trim()) { toast.error(t("an_required")); return; }
    setBusy(true);
    try {
      // "today" means now, so the announcement shows at once
      const publish_at = form.start && form.start !== today() ? startOf(form.start) : editing !== "new" && editing ? editing.publish_at : new Date().toISOString();
      const body = { title: form.title, body: form.body, audience: form.audience, level: form.audience === "PUBLIC" || !form.level ? null : Number(form.level), publish_at, ends_at: form.end ? endOf(form.end) : null };
      if (editing === "new") await axiosInstance.post("/api/announcements/", body);
      else if (editing) await axiosInstance.patch(`/api/announcements/${editing.id}/`, body);
      toast.success(t("adm_saved", "Saved.")); setEditing(null); await load();
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const end = async (a: Ann) => {
    if (!(await confirm(t("an_end_q", { title: a.title })))) return;
    try { await axiosInstance.patch(`/api/announcements/${a.id}/`, { end: true }); await load(); } catch (e) { fail(e); }
  };
  const day = (moment: string) => formatEthiopian(dayInEthiopia(moment), i18n.language);

  return (
    <div>
      <PageHeader title={t("an_title")} description={canManage ? t("an_desc_office") : t("an_desc_member")} actions={canManage ? <button onClick={() => open("new")} className="btn-primary px-4 py-2 text-sm">{t("an_add")}</button> : undefined} />
      {rows === null ? <Loading /> : rows.length === 0 ? <Empty>{t("an_none")}</Empty> : (
        <ul className="space-y-3">
          {rows.map((a) => (
            <li key={a.id} className={`rounded-2xl border border-border bg-card p-4 ${a.state === "ENDED" ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">{day(a.publish_at)}{a.ends_at ? ` – ${day(a.ends_at)}` : ""}</p>
                  <p className="mt-0.5 font-semibold text-foreground">{a.title}</p>
                </div>
                <span className="flex flex-wrap justify-end gap-1.5">
                  {a.audience === "PUBLIC" ? <Chip tone="primary">{t("an_PUBLIC")}</Chip> : a.level ? <Chip tone="muted">{localName(a.level, i18n.language)}</Chip> : null}
                  {canManage && <Chip tone={TONE[a.state]}>{t(`an_state_${a.state}`)}</Chip>}
                </span>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm text-foreground">{a.body}</p>
              {canManage && a.state !== "ENDED" && (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
                  <button onClick={() => open(a)} className="btn-outline px-3 py-1.5 text-xs">{t("edit", "Edit")}</button>
                  <button onClick={() => end(a)} className="btn-outline px-3 py-1.5 text-xs text-destructive">{t("an_end")}</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <Modal wide title={editing === "new" ? t("an_add") : t("an_edit")} onClose={() => setEditing(null)}
          footer={<><button onClick={() => setEditing(null)} className="btn-outline px-4 py-2 text-sm">{t("cancel")}</button><button onClick={save} disabled={busy} className="btn-primary px-4 py-2 text-sm">{busy ? t("saving") : t("save")}</button></>}>
          <div className="space-y-4">
            <label className="block text-sm font-medium">{t("an_heading")}
              <input className="input mt-1 w-full" maxLength={200} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </label>
            <label className="block text-sm font-medium">{t("an_text")}
              <textarea className="input mt-1 w-full" rows={5} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">{t("an_for")}
                <select className="input mt-1 w-full" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value as Form["audience"] })}>
                  <option value="MEMBERS">{t("an_MEMBERS")}</option>
                  <option value="PUBLIC">{t("an_PUBLIC_long")}</option>
                </select>
              </label>
              {form.audience === "MEMBERS" && (
                <label className="block text-sm font-medium">{t("an_grade")}
                  <select className="input mt-1 w-full" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
                    <option value="">{t("an_all_grades")}</option>
                    {levels.map((l) => <option key={l.id} value={l.id}>{localName(l, i18n.language)}</option>)}
                  </select>
                </label>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><p className="mb-1 text-sm font-medium">{t("an_from")}</p><EthiopianDateField value={form.start} onChange={(iso) => setForm((f) => ({ ...f, start: iso }))} /></div>
              <div><p className="mb-1 text-sm font-medium">{t("an_until")}</p><EthiopianDateField value={form.end} onChange={(iso) => setForm((f) => ({ ...f, end: iso }))} /></div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default AnnouncementsPage;
