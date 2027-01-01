import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import EthiopianDateField from "../../components/ui/EthiopianDateField";
import { formatEthiopian } from "../../lib/ethiopianDate";
import { levelName as localName } from "../../lib/levels";
import { Chip, Empty, Loading, Modal, PageHeader, Toggle } from "../admin-console/components/AdminUi";
import { dayInEthiopia, followupApi, KINDS, REASONS, STATUS_TONE, type FollowupCase } from "./api";

const today = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10); // the date in Ethiopia
const OUTCOMES = ["RETURNED", "INACTIVE", "LEFT"] as const;
const emptyTry = () => ({ kind: "CALL" as (typeof KINDS)[number], date: today(), reached: false, note: "" });

/** One follow-up case: who to reach, every try written down, and how it ended. */
const CasePage = () => {
  const { t, i18n } = useTranslation();
  const id = Number(useParams().caseId);
  const [c, setCase] = useState<FollowupCase | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "denied">("loading");
  const [form, setForm] = useState(emptyTry);
  const [busy, setBusy] = useState(false);
  const [closing, setClosing] = useState<(typeof OUTCOMES)[number] | null>(null);
  const [closingNote, setClosingNote] = useState("");
  const [servants, setServants] = useState<{ id: number; full_name: string }[]>([]);

  useEffect(() => { followupApi.servants().then(setServants).catch(() => undefined); }, []);
  useEffect(() => {
    followupApi.one(id).then((data) => { setCase(data); setState("ok"); }).catch(() => setState("denied"));
  }, [id]);

  if (state === "loading") return <Loading />;
  if (state === "denied" || !c) return <Empty>{t("fu_not_yours")}</Empty>;

  // the first message the server sent, whatever its shape
  const fail = (e: any) => {
    const data = e?.response?.data;
    const first = data && typeof data === "object" ? Object.values(data).flat()[0] : null;
    toast.error(typeof first === "string" ? first : t("adm_save_failed", "Could not save."));
  };
  const run = async (work: () => Promise<FollowupCase>, done?: () => void) => {
    setBusy(true);
    try { setCase(await work()); toast.success(t("adm_saved", "Saved.")); done?.(); } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const isOpen = c.status === "OPEN";
  const m = c.member;
  const day = (iso: string) => formatEthiopian(iso, i18n.language); // a plain date
  const dayOf = (moment: string) => day(dayInEthiopia(moment)); // a moment with a clock time

  return (
    <div>
      <PageHeader title={m.full_name} description={t("fu_case_desc")} actions={<Chip tone={STATUS_TONE[c.status]}>{t(`fu_status_${c.status}`)}</Chip>} />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-4">
          <h2 className="mb-2 text-sm font-semibold text-foreground">{t("fu_reach")}</h2>
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">{t("fu_grade")}</dt><dd>{m.level ? localName(m.level, i18n.language) : "—"}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">{t("fu_phone")}</dt><dd>{m.phone ?? "—"}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">{t("prof_sec_guardian")}</dt><dd>{[m.guardian_name, m.guardian_phone].filter(Boolean).join(" · ") || "—"}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">{t("fu_opened")}</dt><dd>{dayOf(c.opened_at)}{c.opened_by ? ` · ${c.opened_by.full_name}` : ""}</dd></div>
          </dl>
          <label className="mt-3 block text-sm font-medium text-foreground">{t("fu_servant")}
            <select className="input mt-1 w-full" value={c.assigned_to?.id ?? ""} disabled={!isOpen || busy} onChange={(e) => run(() => followupApi.change(c.id, { assigned_to: Number(e.target.value) }))}>
              {!c.assigned_to && <option value="">—</option>}
              {c.assigned_to && !servants.some((s) => s.id === c.assigned_to!.id) && <option value={c.assigned_to.id}>{c.assigned_to.full_name}</option>}
              {servants.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
            </select>
          </label>
        </section>

        <section className="rounded-2xl border border-border bg-card p-4">
          <label className="block text-sm font-semibold text-foreground">{t("fu_reason")}
            <select className="input mt-2 w-full" value={c.reason} disabled={!isOpen || busy} onChange={(e) => run(() => followupApi.change(c.id, { reason: e.target.value }))}>
              {REASONS.map((r) => <option key={r} value={r}>{t(`fu_reason_${r}`)}</option>)}
            </select>
          </label>
          {isOpen ? (
            <div className="mt-4">
              <p className="mb-2 text-sm font-semibold text-foreground">{t("fu_close")}</p>
              <div className="flex flex-wrap gap-2">
                {OUTCOMES.map((o) => (
                  <button key={o} disabled={busy} onClick={() => { setClosingNote(""); setClosing(o); }} className={`px-3 py-1.5 text-xs ${o === "RETURNED" ? "btn-primary" : "btn-outline"}`}>{t(`fu_close_${o}`)}</button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{t("fu_inactive_rule")}</p>
            </div>
          ) : (
            <div className="mt-4 text-sm">
              <p className="text-muted-foreground">{t("fu_closed_on", { day: dayOf(c.closed_at ?? c.opened_at) })}{c.closed_by ? ` · ${c.closed_by.full_name}` : ""}</p>
              {c.closing_note && <p className="mt-1 whitespace-pre-line text-foreground">{c.closing_note}</p>}
            </div>
          )}
        </section>
      </div>

      {isOpen && (
        <section className="mt-4 rounded-2xl border border-border bg-card p-4">
          <h2 className="mb-3 text-sm font-semibold text-foreground">{t("fu_add_try")}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">{t("fu_kind")}
              <select className="input mt-1 w-full" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as (typeof KINDS)[number] })}>
                {KINDS.map((k) => <option key={k} value={k}>{t(`fu_kind_${k}`)}</option>)}
              </select>
            </label>
            <div>
              <p className="mb-1 text-sm font-medium">{t("fu_day")}</p>
              <EthiopianDateField value={form.date} onChange={(iso) => setForm((f) => ({ ...f, date: iso }))} />
            </div>
          </div>
          <label className="mt-4 block text-sm font-medium">{t("fu_note")}
            <textarea className="input mt-1 w-full" rows={3} maxLength={2000} value={form.note} placeholder={t("fu_note_hint")} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </label>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="flex items-center gap-3 text-sm text-foreground">
              <Toggle checked={form.reached} onChange={(v) => setForm({ ...form, reached: v })} label={t("fu_reached")} />
              {t("fu_reached")}
            </span>
            <button disabled={busy} onClick={() => { if (!form.date) { toast.error(t("fu_day_required")); return; } run(() => followupApi.addTry(c.id, { ...form, note: form.note.trim() }), () => setForm(emptyTry())); }} className="btn-primary px-4 py-2 text-sm">
              {busy ? t("saving") : t("fu_save_try")}
            </button>
          </div>
        </section>
      )}

      <section className="mt-4">
        <h2 className="mb-2 text-sm font-semibold text-foreground">{t("fu_tries_title", { n: c.tries })}</h2>
        {!c.actions?.length ? <Empty>{t("fu_no_tries")}</Empty> : (
          <ul className="space-y-2">
            {c.actions.map((a) => (
              <li key={a.id} className="rounded-2xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-foreground">{t(`fu_kind_${a.kind}`)} <span className="font-normal text-muted-foreground">· {day(a.date)}{a.recorded_by ? ` · ${a.recorded_by.full_name}` : ""}</span></p>
                  <Chip tone={a.reached ? "green" : "muted"}>{t(a.reached ? "fu_was_reached" : "fu_not_reached")}</Chip>
                </div>
                {a.note && <p className="mt-1 whitespace-pre-line text-sm text-foreground">{a.note}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      {closing && (
        <Modal
          title={t(`fu_close_${closing}`)}
          onClose={() => setClosing(null)}
          footer={
            <>
              <button onClick={() => setClosing(null)} className="btn-outline px-4 py-2 text-sm">{t("cancel")}</button>
              <button disabled={busy} onClick={() => run(() => followupApi.change(c.id, { close: closing, closing_note: closingNote.trim() }), () => setClosing(null))} className="btn-primary px-4 py-2 text-sm">{busy ? t("saving") : t("fu_close_confirm")}</button>
            </>
          }
        >
          <p className="mb-3 text-sm text-muted-foreground">{t(`fu_close_q_${closing}`, { name: m.full_name })}</p>
          <label className="block text-sm font-medium">{t("fu_closing_note")}
            <textarea className="input mt-1 w-full" rows={3} maxLength={2000} value={closingNote} onChange={(e) => setClosingNote(e.target.value)} />
          </label>
        </Modal>
      )}
    </div>
  );
};

export default CasePage;
