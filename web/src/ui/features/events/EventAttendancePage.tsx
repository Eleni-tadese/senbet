import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { formatEthiopian } from "../../lib/ethiopianDate";
import { levelName as localName } from "../../lib/levels";
import { Empty, Loading, PageHeader } from "../admin-console/components/AdminUi";
import { eventsApi, type EventSheet } from "./api";

/** The organiser ticks the members who came to one event. */
const EventAttendancePage = () => {
  const { t, i18n } = useTranslation();
  const id = Number(useParams().id);
  const [sheet, setSheet] = useState<EventSheet | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "denied">("loading");
  const [came, setCame] = useState<Record<number, boolean>>({});
  const [search, setSearch] = useState("");
  const [onlyCame, setOnlyCame] = useState(false);
  const [saving, setSaving] = useState(false);

  const take = (data: EventSheet) => { setSheet(data); setCame(Object.fromEntries(data.rows.map((r) => [r.user.id, r.present]))); };
  useEffect(() => { eventsApi.attendance(id).then((d) => { take(d); setState("ok"); }).catch(() => setState("denied")); }, [id]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (sheet?.rows ?? []).filter((r) => (!q || r.user.full_name.toLowerCase().includes(q)) && (!onlyCame || came[r.user.id]));
  }, [sheet, search, onlyCame, came]);

  if (state === "loading") return <Loading />;
  if (state === "denied" || !sheet) return <Empty>{t("eva_not_yours")}</Empty>;
  const { event, rows, locked } = sheet;
  const total = rows.filter((r) => came[r.user.id]).length;

  const save = async () => {
    // send only what changed
    const entries = rows.filter((r) => came[r.user.id] !== r.present).map((r) => ({ user: r.user.id, present: !!came[r.user.id] }));
    if (entries.length === 0) { toast(t("eva_nothing_changed")); return; }
    setSaving(true);
    try { take(await eventsApi.saveAttendance(id, entries)); toast.success(t("att_saved")); }
    catch (e: any) { toast.error(e?.response?.data?.detail || t("adm_save_failed", "Could not save.")); }
    finally { setSaving(false); }
  };

  return (
    <div>
      <PageHeader title={t("eva_title")} description={`${event.title} · ${formatEthiopian(event.date, i18n.language)} · ${event.start_time}`} />
      {locked ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{t(locked.includes("before") ? "eva_locked_future" : locked.includes("cancelled") ? "eva_locked_cancelled" : "eva_locked_draft")}</div>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <input className="input !w-auto min-w-0 flex-1 basis-56 !py-2" placeholder={t("eva_search")} value={search} onChange={(e) => setSearch(e.target.value)} />
            <label className="flex items-center gap-2 text-sm text-foreground"><input type="checkbox" checked={onlyCame} onChange={(e) => setOnlyCame(e.target.checked)} />{t("eva_only_came")}</label>
            <p className="text-sm font-medium text-foreground">{t("eva_count", { n: total, all: rows.length })}</p>
          </div>
          {shown.length === 0 ? <Empty>{t("eva_none")}</Empty> : (
            <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
              {shown.map((row) => (
                <li key={row.user.id} className="flex items-center gap-3 px-4 py-2.5">
                  <p className="min-w-0 flex-1 text-sm font-medium text-foreground">{row.user.full_name}{row.user.level && <span className="ml-2 font-normal text-muted-foreground">{localName(row.user.level, i18n.language)}</span>}</p>
                  <button
                    type="button"
                    aria-pressed={!!came[row.user.id]}
                    onClick={() => setCame((c) => ({ ...c, [row.user.id]: !c[row.user.id] }))}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${came[row.user.id] ? "border-green-600 bg-green-600 text-white" : "border-border bg-background text-foreground hover:bg-muted"}`}
                  >
                    {came[row.user.id] ? t("eva_came") : t("eva_mark")}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="sticky bottom-0 mt-4 flex justify-end bg-background/90 py-3 backdrop-blur">
            <button onClick={save} disabled={saving} className="btn-primary px-6 py-2.5 text-sm">{saving ? t("saving") : t("att_save")}</button>
          </div>
        </>
      )}
    </div>
  );
};

export default EventAttendancePage;
