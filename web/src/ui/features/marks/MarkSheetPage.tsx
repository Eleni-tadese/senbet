import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { formatEthiopian } from "../../lib/ethiopianDate";
import { levelName as localName } from "../../lib/levels";
import { Empty, Loading, PageHeader } from "../admin-console/components/AdminUi";
import { firstError, marksApi, type MarkSheet } from "./api";

/** The teacher writes each member's score for one test. */
const MarkSheetPage = () => {
  const { t, i18n } = useTranslation();
  const id = Number(useParams().assessmentId);
  const [sheet, setSheet] = useState<MarkSheet | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "denied">("loading");
  const [scores, setScores] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);

  const take = (data: MarkSheet) => { setSheet(data); setScores(Object.fromEntries(data.rows.map((r) => [r.user.id, r.score === null ? "" : String(r.score)]))); };
  useEffect(() => { marksApi.sheet(id).then((d) => { take(d); setState("ok"); }).catch(() => setState("denied")); }, [id]);

  if (state === "loading") return <Loading />;
  if (state === "denied" || !sheet) return <Empty>{t("mk_not_yours")}</Empty>;
  const { assessment: a, rows, locked } = sheet;
  const bad = (v: string) => v.trim() !== "" && (!Number.isFinite(Number(v)) || Number(v) < 0 || Number(v) > a.max_score);
  const filled = rows.filter((r) => (scores[r.user.id] ?? "").trim() !== "").length;

  const save = async () => {
    if (rows.some((r) => bad(scores[r.user.id] ?? ""))) { toast.error(t("mk_bad_score", { max: a.max_score })); return; }
    // send only the rows that changed and have a score
    const entries = rows
      .filter((r) => (scores[r.user.id] ?? "").trim() !== "" && Number(scores[r.user.id]) !== r.score)
      .map((r) => ({ user: r.user.id, score: Number(scores[r.user.id]) }));
    if (entries.length === 0) { toast(t("eva_nothing_changed")); return; }
    setSaving(true);
    try { take(await marksApi.saveSheet(id, entries)); toast.success(t("adm_saved", "Saved.")); }
    catch (e) { toast.error(firstError(e) || t("adm_save_failed", "Could not save.")); }
    finally { setSaving(false); }
  };

  return (
    <div>
      <PageHeader title={a.title} description={`${localName(a.level, i18n.language)} · ${a.subject ? localName(a.subject, i18n.language) : t("les_general")} · ${formatEthiopian(a.date, i18n.language)} · ${t("mk_out_of", { max: a.max_score })}`} />
      {locked ? <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{t("mk_locked")}</div>
        : rows.length === 0 ? <Empty>{t("att_no_members")}</Empty> : (
          <>
            <p className="mb-3 text-sm text-muted-foreground">{t("mk_filled", { n: filled, all: rows.length })}</p>
            <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
              {rows.map((row, i) => (
                <li key={row.user.id} className="flex items-center gap-3 px-4 py-2.5">
                  <p className="min-w-0 flex-1 text-sm font-medium text-foreground"><span className="mr-2 text-muted-foreground">{i + 1}.</span>{row.user.full_name}</p>
                  <input
                    type="number" min={0} max={a.max_score} step="0.5" inputMode="decimal" aria-label={row.user.full_name}
                    className={`input !w-24 !py-1.5 text-right ${bad(scores[row.user.id] ?? "") ? "!border-red-500" : ""}`}
                    value={scores[row.user.id] ?? ""}
                    onChange={(e) => setScores((s) => ({ ...s, [row.user.id]: e.target.value }))}
                  />
                  <span className="w-12 text-sm text-muted-foreground">/ {a.max_score}</span>
                </li>
              ))}
            </ul>
            <div className="sticky bottom-0 mt-4 flex justify-end bg-background/90 py-3 backdrop-blur">
              <button onClick={save} disabled={saving} className="btn-primary px-6 py-2.5 text-sm">{saving ? t("saving") : t("mk_save")}</button>
            </div>
          </>
        )}
    </div>
  );
};

export default MarkSheetPage;
