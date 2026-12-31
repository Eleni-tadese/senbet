import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { useConfirm } from "../../components/ui/ConfirmProvider";
import EthiopianDateField from "../../components/ui/EthiopianDateField";
import { formatEthiopian } from "../../lib/ethiopianDate";
import { levelName as localName } from "../../lib/levels";
import { Chip, Empty, Loading, Modal, PageHeader, Toggle } from "../admin-console/components/AdminUi";
import { EVENT_KINDS, eventsApi, type EventKind, type SchoolEvent } from "./api";

type Form = { title: string; title_am: string; kind: EventKind; date: string; start_time: string; end_date: string; end_time: string; place: string; department: string; is_overnight: boolean; permission_ref: string; description: string };
const today = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10); // the date in Ethiopia
const blank = (): Form => ({ title: "", title_am: "", kind: "FEAST", date: today(), start_time: "08:00", end_date: "", end_time: "", place: "", department: "", is_overnight: false, permission_ref: "", description: "" });

/** The events of the Sunday school. Everyone reads them; organisers add and manage their own. */
const EventsPage = () => {
  const { t, i18n } = useTranslation();
  const confirm = useConfirm();
  const [when, setWhen] = useState<"upcoming" | "past">("upcoming");
  const [events, setEvents] = useState<SchoolEvent[] | null>(null);
  const [canAdd, setCanAdd] = useState(false);
  const [departments, setDepartments] = useState<{ id: number; name: string; name_am: string | null }[]>([]);
  const [editing, setEditing] = useState<SchoolEvent | "new" | null>(null);
  const [form, setForm] = useState<Form>(blank);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await eventsApi.list(when);
      setEvents(data.events);
      setCanAdd(data.can_add);
    } catch {
      setEvents([]);
    }
  }, [when]);
  useEffect(() => { setEvents(null); load(); }, [load]);
  // the department list is only needed by someone who can add events
  useEffect(() => { if (canAdd) eventsApi.departments().then(setDepartments).catch(() => undefined); }, [canAdd]);

  // the first message the server sent, whatever its shape
  const fail = (e: any) => {
    const data = e?.response?.data;
    const first = data && typeof data === "object" ? Object.values(data).flat()[0] : null;
    toast.error(typeof first === "string" ? first : t("adm_save_failed", "Could not save."));
  };

  const open = (event: SchoolEvent | "new") => {
    setForm(event === "new" ? blank() : {
      title: event.title, title_am: event.title_am ?? "", kind: event.kind, date: event.date, start_time: event.start_time,
      end_date: event.end_date ?? "", end_time: event.end_time ?? "", place: event.place ?? "", department: event.department ? String(event.department.id) : "",
      is_overnight: event.is_overnight, permission_ref: event.permission_ref ?? "", description: event.description ?? "",
    });
    setEditing(event);
  };

  // an event that ends on a later day is an overnight event
  const overnight = form.is_overnight || (!!form.end_date && form.end_date > form.date);

  const save = async (publish: boolean) => {
    if (!form.title.trim()) { toast.error(t("ev_title_required")); return; }
    if (!form.date || !form.start_time) { toast.error(t("ev_when_required")); return; }
    setBusy(true);
    try {
      const body = { ...form, title: form.title.trim(), department: form.department ? Number(form.department) : null, is_overnight: overnight, ...(publish ? { status: "PUBLISHED" } : {}) };
      if (editing === "new") await eventsApi.add(body);
      else if (editing) await eventsApi.change(editing.id, body);
      toast.success(t("adm_saved", "Saved."));
      setEditing(null);
      await load();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const setStatus = async (event: SchoolEvent, status: "PUBLISHED" | "CANCELLED") => {
    if (status === "CANCELLED" && !(await confirm(t("ev_cancel_q", { title: event.title })))) return;
    setBusy(true);
    try { await eventsApi.change(event.id, { status }); await load(); } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const remove = async (event: SchoolEvent) => {
    if (!(await confirm(t("ev_remove_q", { title: event.title })))) return;
    try { await eventsApi.remove(event.id); await load(); } catch (e) { fail(e); }
  };

  const name = (e: SchoolEvent) => (i18n.language.startsWith("am") && e.title_am ? e.title_am : e.title);
  const time = (e: SchoolEvent) => {
    const day = formatEthiopian(e.date, i18n.language);
    const end = e.end_date && e.end_date !== e.date ? `${formatEthiopian(e.end_date, i18n.language)}${e.end_time ? ` ${e.end_time}` : ""}` : e.end_time;
    return `${day} · ${e.start_time}${end ? ` – ${end}` : ""}`;
  };
  const editingDraft = editing === "new" || (editing && editing.status === "DRAFT");

  return (
    <div>
      <PageHeader
        title={t("tab_events")}
        description={canAdd ? t("ev_desc_organiser") : t("ev_desc_member")}
        actions={canAdd ? <button onClick={() => open("new")} className="btn-primary px-4 py-2 text-sm">{t("ev_add")}</button> : undefined}
      />
      <div className="mb-4 inline-flex rounded-xl border border-border bg-card p-1 text-sm">
        {(["upcoming", "past"] as const).map((w) => (
          <button key={w} onClick={() => setWhen(w)} className={`rounded-lg px-4 py-1.5 font-medium ${when === w ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"}`}>{t(`ev_tab_${w}`)}</button>
        ))}
      </div>

      {events === null ? <Loading /> : events.length === 0 ? <Empty>{t(`ev_none_${when}`)}</Empty> : (
        <ul className="space-y-3">
          {events.map((e) => (
            <li key={e.id} className={`rounded-2xl border border-border bg-card p-4 ${e.status === "CANCELLED" ? "opacity-70" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">{time(e)}</p>
                  <p className={`mt-0.5 font-semibold text-foreground ${e.status === "CANCELLED" ? "line-through" : ""}`}>{name(e)}</p>
                  <p className="text-sm text-muted-foreground">{[e.place, e.department ? localName(e.department, i18n.language) : null].filter(Boolean).join(" · ")}</p>
                  {e.description && <p className="mt-1 whitespace-pre-line text-sm text-foreground">{e.description}</p>}
                </div>
                <div className="flex flex-wrap justify-end gap-1.5">
                  <Chip tone="primary">{t(`ev_kind_${e.kind}`)}</Chip>
                  {e.is_overnight && <Chip tone="muted">{t("ev_overnight_chip")}</Chip>}
                  {e.status === "DRAFT" && <Chip tone="amber">{t("ev_status_DRAFT")}</Chip>}
                  {e.status === "CANCELLED" && <Chip tone="red">{t("ev_status_CANCELLED")}</Chip>}
                  {e.i_attended && <Chip tone="green">{t("eva_i_came")}</Chip>}
                </div>
              </div>
              {e.can_edit && (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
                  {e.status === "PUBLISHED" && e.started && (
                    <Link to={`/dashboard/events/${e.id}/attendance`} className="btn-primary px-3 py-1.5 text-xs">{e.attendance_taken ? t("eva_open_taken", { n: e.attendance_taken }) : t("att_open")}</Link>
                  )}
                  {e.status === "DRAFT" && <button disabled={busy} onClick={() => setStatus(e, "PUBLISHED")} className="btn-primary px-3 py-1.5 text-xs">{t("ev_publish")}</button>}
                  {e.status !== "CANCELLED" && <button disabled={busy} onClick={() => open(e)} className="btn-outline px-3 py-1.5 text-xs">{t("edit", "Edit")}</button>}
                  {e.status === "PUBLISHED" && !e.over && <button disabled={busy} onClick={() => setStatus(e, "CANCELLED")} className="btn-outline px-3 py-1.5 text-xs text-destructive">{t("ev_cancel")}</button>}
                  {e.status === "DRAFT" && <button disabled={busy} onClick={() => remove(e)} className="btn-outline px-3 py-1.5 text-xs text-destructive">{t("les_remove")}</button>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <Modal
          wide
          title={editing === "new" ? t("ev_add") : t("ev_edit")}
          onClose={() => setEditing(null)}
          footer={
            <>
              <button onClick={() => setEditing(null)} className="btn-outline px-4 py-2 text-sm">{t("cancel")}</button>
              <button onClick={() => save(false)} disabled={busy} className={`${editingDraft ? "btn-outline" : "btn-primary"} px-4 py-2 text-sm`}>{busy ? t("saving") : editingDraft ? t("ev_save_draft") : t("save")}</button>
              {editingDraft && <button onClick={() => save(true)} disabled={busy} className="btn-primary px-4 py-2 text-sm">{t("ev_save_publish")}</button>}
            </>
          }
        >
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">{t("ev_name")}
                <input className="input mt-1 w-full" maxLength={200} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </label>
              <label className="block text-sm font-medium">{t("ev_name_am")}
                <input className="input mt-1 w-full font-ethiopic" maxLength={200} value={form.title_am} onChange={(e) => setForm({ ...form, title_am: e.target.value })} />
              </label>
              <label className="block text-sm font-medium">{t("ev_kind")}
                <select className="input mt-1 w-full" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as EventKind })}>
                  {EVENT_KINDS.map((k) => <option key={k} value={k}>{t(`ev_kind_${k}`)}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium">{t("ev_department")}
                <select className="input mt-1 w-full" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
                  <option value="">{t("ev_no_department")}</option>
                  {departments.map((d) => <option key={d.id} value={d.id}>{localName(d, i18n.language)}</option>)}
                </select>
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
              <div>
                <p className="mb-1 text-sm font-medium">{t("ev_day")}</p>
                <EthiopianDateField value={form.date} onChange={(iso) => setForm((f) => ({ ...f, date: iso }))} />
              </div>
              <label className="block text-sm font-medium">{t("ev_start")}
                <input type="time" className="input mt-1 w-full" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} />
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
              <div>
                <p className="mb-1 text-sm font-medium">{t("ev_end_day")}</p>
                <EthiopianDateField value={form.end_date} onChange={(iso) => setForm((f) => ({ ...f, end_date: iso }))} />
              </div>
              <label className="block text-sm font-medium">{t("ev_end")}
                <input type="time" className="input mt-1 w-full" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} />
              </label>
            </div>
            <label className="block text-sm font-medium">{t("ev_place")}
              <input className="input mt-1 w-full" maxLength={200} value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })} />
            </label>
            <div className="rounded-xl border border-border p-3">
              <span className="flex items-center gap-3 text-sm font-medium text-foreground">
                <Toggle checked={overnight} onChange={(v) => setForm({ ...form, is_overnight: v })} label={t("ev_overnight")} />
                {t("ev_overnight")}
              </span>
              {overnight && (
                <label className="mt-3 block text-sm font-medium">{t("ev_permission")}
                  <input className="input mt-1 w-full" maxLength={100} value={form.permission_ref} onChange={(e) => setForm({ ...form, permission_ref: e.target.value })} />
                  <span className="mt-1 block text-xs font-normal text-muted-foreground">{t("ev_permission_hint")}</span>
                </label>
              )}
            </div>
            <label className="block text-sm font-medium">{t("ev_description")}
              <textarea className="input mt-1 w-full" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </label>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default EventsPage;
