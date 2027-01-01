import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import axiosInstance from "../../lib/axios";
import { useConfirm } from "../../components/ui/ConfirmProvider";
import EthiopianDateField from "../../components/ui/EthiopianDateField";
import { formatEthiopian } from "../../lib/ethiopianDate";
import { Chip, Empty, Loading, Modal, PageHeader } from "../admin-console/components/AdminUi";
import { firstError } from "../marks/api";

type PlanHymn = { id: number; title: string; lyrics: string };
type Plan = { id: number; title: string; date: string; note: string | null; status: "DRAFT" | "PUBLISHED"; event: { id: number; title: string } | null; hymns: PlanHymn[] };
type Choice = { id: number; title: string };
type Form = { title: string; date: string; note: string; event: string; hymns: Choice[] };
const today = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);

/** The hymns chosen for a coming Sunday, feast or event. Members study them at home before practice. */
const HymnPlansPage = () => {
  const { t, i18n } = useTranslation();
  const confirm = useConfirm();
  const [when, setWhen] = useState<"coming" | "past">("coming");
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [canManage, setCanManage] = useState(false);
  const [reading, setReading] = useState<PlanHymn | null>(null);
  const [editing, setEditing] = useState<Plan | "new" | null>(null);
  const [form, setForm] = useState<Form>({ title: "", date: today(), note: "", event: "", hymns: [] });
  const [allHymns, setAllHymns] = useState<Choice[]>([]);
  const [events, setEvents] = useState<Choice[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { const r = await axiosInstance.get<{ can_manage: boolean; plans: Plan[] }>("/api/hymn-plans/", { params: { when } }); setPlans(r.data.plans); setCanManage(r.data.can_manage); }
    catch { setPlans([]); }
  }, [when]);
  useEffect(() => { setPlans(null); load(); }, [load]);
  // the lists to choose from are needed only by the hymn department
  useEffect(() => {
    if (!canManage) return;
    axiosInstance.get<{ hymns: (Choice & { status: string })[] }>("/api/hymns/").then((r) => setAllHymns(r.data.hymns.filter((h) => h.status === "PUBLISHED"))).catch(() => undefined);
    axiosInstance.get<{ events: Choice[] }>("/api/events/", { params: { when: "upcoming" } }).then((r) => setEvents(r.data.events)).catch(() => undefined);
  }, [canManage]);

  const fail = (e: any) => toast.error(firstError(e) || t("adm_save_failed", "Could not save."));
  const open = (p: Plan | "new") => {
    setForm(p === "new" ? { title: "", date: today(), note: "", event: "", hymns: [] } : { title: p.title, date: p.date, note: p.note ?? "", event: p.event ? String(p.event.id) : "", hymns: p.hymns.map((h) => ({ id: h.id, title: h.title })) });
    setEditing(p);
  };
  const save = async (publish: boolean) => {
    if (!form.title.trim()) { toast.error(t("hp_title_required")); return; }
    setBusy(true);
    try {
      const body = { title: form.title, date: form.date, note: form.note, event: form.event ? Number(form.event) : null, hymns: form.hymns.map((h) => h.id), ...(publish ? { status: "PUBLISHED" } : {}) };
      if (editing === "new") await axiosInstance.post("/api/hymn-plans/", body);
      else if (editing) await axiosInstance.patch(`/api/hymn-plans/${editing.id}/`, body);
      toast.success(t("adm_saved", "Saved.")); setEditing(null); await load();
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const remove = async (p: Plan) => {
    if (!(await confirm(t("hp_remove_q", { title: p.title })))) return;
    try { await axiosInstance.delete(`/api/hymn-plans/${p.id}/`); await load(); } catch (e) { fail(e); }
  };
  // move a chosen hymn one place up
  const up = (i: number) => setForm((f) => { const list = [...f.hymns]; [list[i - 1], list[i]] = [list[i], list[i - 1]]; return { ...f, hymns: list }; });
  const isDraft = editing === "new" || (editing && editing.status === "DRAFT");
  const notChosen = allHymns.filter((h) => !form.hymns.some((c) => c.id === h.id));

  return (
    <div>
      <PageHeader title={t("hp_title")} description={canManage ? t("hp_desc_leader") : t("hp_desc_member")} actions={canManage ? <button onClick={() => open("new")} className="btn-primary px-4 py-2 text-sm">{t("hp_add")}</button> : undefined} />
      <div className="mb-4 inline-flex rounded-xl border border-border bg-card p-1 text-sm">
        {(["coming", "past"] as const).map((w) => <button key={w} onClick={() => setWhen(w)} className={`rounded-lg px-4 py-1.5 font-medium ${when === w ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"}`}>{t(w === "coming" ? "ev_tab_upcoming" : "ev_tab_past")}</button>)}
      </div>
      {plans === null ? <Loading /> : plans.length === 0 ? <Empty>{t("hp_none")}</Empty> : (
        <ul className="space-y-3">
          {plans.map((p) => (
            <li key={p.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">{formatEthiopian(p.date, i18n.language)}{p.event ? ` · ${p.event.title}` : ""}</p>
                  <p className="mt-0.5 font-semibold text-foreground">{p.title}</p>
                  {p.note && <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{p.note}</p>}
                </div>
                {p.status === "DRAFT" && <Chip tone="amber">{t("ev_status_DRAFT")}</Chip>}
              </div>
              <ol className="mt-3 space-y-1">
                {p.hymns.map((h, i) => (
                  <li key={h.id}><button type="button" onClick={() => setReading(h)} className="font-ethiopic text-sm text-primary hover:underline"><span className="mr-2 text-muted-foreground">{i + 1}.</span>{h.title}</button></li>
                ))}
              </ol>
              {canManage && (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
                  <button onClick={() => open(p)} className="btn-outline px-3 py-1.5 text-xs">{t("edit", "Edit")}</button>
                  {p.status === "DRAFT" && <button onClick={() => remove(p)} className="btn-outline px-3 py-1.5 text-xs text-destructive">{t("les_remove")}</button>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {reading && (
        <Modal wide title={reading.title} onClose={() => setReading(null)}>
          <p className="whitespace-pre-line font-ethiopic text-base leading-8 text-foreground">{reading.lyrics}</p>
        </Modal>
      )}

      {editing && (
        <Modal wide title={editing === "new" ? t("hp_add") : t("hp_edit")} onClose={() => setEditing(null)}
          footer={<>
            <button onClick={() => setEditing(null)} className="btn-outline px-4 py-2 text-sm">{t("cancel")}</button>
            <button onClick={() => save(false)} disabled={busy} className={`${isDraft ? "btn-outline" : "btn-primary"} px-4 py-2 text-sm`}>{busy ? t("saving") : isDraft ? t("ev_save_draft") : t("save")}</button>
            {isDraft && <button onClick={() => save(true)} disabled={busy} className="btn-primary px-4 py-2 text-sm">{t("ev_save_publish")}</button>}
          </>}>
          <div className="space-y-4">
            <label className="block text-sm font-medium">{t("hp_for")}
              <input className="input mt-1 w-full" maxLength={200} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder={t("hp_for_ph")} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><p className="mb-1 text-sm font-medium">{t("ev_day")}</p><EthiopianDateField value={form.date} onChange={(iso) => setForm((f) => ({ ...f, date: iso }))} /></div>
              <label className="block text-sm font-medium">{t("hp_event")}
                <select className="input mt-1 w-full" value={form.event} onChange={(e) => setForm({ ...form, event: e.target.value })}>
                  <option value="">{t("ev_no_department")}</option>
                  {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
                </select>
              </label>
            </div>
            <div>
              <p className="mb-1 text-sm font-medium">{t("hp_chosen", { n: form.hymns.length })}</p>
              {form.hymns.length === 0 ? <p className="text-sm text-muted-foreground">{t("hp_pick_below")}</p> : (
                <ol className="divide-y divide-border rounded-xl border border-border">
                  {form.hymns.map((h, i) => (
                    <li key={h.id} className="flex items-center gap-2 px-3 py-2 text-sm">
                      <span className="min-w-0 flex-1 font-ethiopic"><span className="mr-2 text-muted-foreground">{i + 1}.</span>{h.title}</span>
                      {i > 0 && <button type="button" onClick={() => up(i)} className="btn-outline px-2 py-1 text-xs" aria-label={t("hp_up")}>↑</button>}
                      <button type="button" onClick={() => setForm((f) => ({ ...f, hymns: f.hymns.filter((x) => x.id !== h.id) }))} className="btn-outline px-2 py-1 text-xs text-destructive">{t("les_remove")}</button>
                    </li>
                  ))}
                </ol>
              )}
              <p className="mb-1 mt-3 text-sm font-medium">{t("hp_add_hymn")}</p>
              {notChosen.length === 0 ? <p className="text-sm text-muted-foreground">{t("hp_no_more")}</p> : (
                <ul className="max-h-40 divide-y divide-border overflow-y-auto rounded-xl border border-border">
                  {notChosen.map((h) => <li key={h.id}><button type="button" onClick={() => setForm((f) => ({ ...f, hymns: [...f.hymns, h] }))} className="block w-full px-3 py-2 text-left font-ethiopic text-sm hover:bg-muted">+ {h.title}</button></li>)}
                </ul>
              )}
            </div>
            <label className="block text-sm font-medium">{t("fu_note")}
              <textarea className="input mt-1 w-full" rows={2} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            </label>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default HymnPlansPage;
