import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import axiosInstance from "../../lib/axios";
import { useConfirm } from "../../components/ui/ConfirmProvider";
import { levelName as localName } from "../../lib/levels";
import { Chip, Empty, Loading, PageHeader } from "../admin-console/components/AdminUi";
import { firstError } from "./api";

type Named = { id: number; name: string; name_am: string | null };
type Outcome = "PASSED" | "REPEAT";
type Person = { id: number; full_name: string; gender: string | null };
type List = {
  year: number; level: Named; next_level: Named | null; pass_mark: number;
  members: { user: Person; percent: number | null; tests: number; proposal: Outcome | null }[];
  decided: { id: number; corrected: boolean; user: Person; percent: number | null; outcome: Outcome; next_level: Named | null }[];
};

/** The end of the school year, grade by grade: who passes and moves up, who repeats. */
const PromotionPage = () => {
  const { t, i18n } = useTranslation();
  const confirm = useConfirm();
  const [levels, setLevels] = useState<Named[]>([]);
  const [levelId, setLevelId] = useState<number | null>(null);
  const [pass, setPass] = useState(60);
  const [list, setList] = useState<List | null>(null);
  const [choice, setChoice] = useState<Record<number, Outcome | undefined>>({});
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    axiosInstance.get<Named[]>("/api/levels/").then((r) => { setLevels(r.data); setLevelId((id) => id ?? r.data[0]?.id ?? null); }).catch(() => setFailed(true));
  }, []);
  const take = (data: List) => { setList(data); setChoice(Object.fromEntries(data.members.map((m) => [m.user.id, m.proposal ?? undefined]))); };
  // Each request gets a number. When the grade is changed quickly, an older answer can arrive after a newer one;
  // an answer that is not the newest is thrown away, so the list always belongs to the grade that is chosen.
  const newest = useRef(0);
  const load = useCallback(() => {
    if (!levelId) return;
    const mine = ++newest.current;
    setList(null);
    axiosInstance.get<List>("/api/admin-console/promotion/", { params: { level: levelId, pass } })
      .then((r) => { if (mine === newest.current) { take(r.data); setFailed(false); } })
      .catch(() => { if (mine === newest.current) setFailed(true); });
  }, [levelId, pass]);
  useEffect(() => { load(); }, [load]);

  const chosen = list ? list.members.filter((m) => choice[m.user.id]) : [];
  const save = async () => {
    if (!list || chosen.length === 0) { toast.error(t("pr_choose")); return; }
    if (!(await confirm(t("pr_confirm", { n: chosen.length })))) return;
    setBusy(true);
    try {
      const r = await axiosInstance.post<List>("/api/admin-console/promotion/", { level: levelId, pass, decisions: chosen.map((m) => ({ user: m.user.id, outcome: choice[m.user.id] })) });
      take(r.data);
      toast.success(t("adm_saved", "Saved."));
    } catch (e) { toast.error(firstError(e) || t("adm_save_failed", "Could not save.")); } finally { setBusy(false); }
  };
  const correct = async (d: List["decided"][number]) => {
    if (!(await confirm(t(d.outcome === "PASSED" ? "pr_correct_q_to_repeat" : "pr_correct_q_to_passed", { name: d.user.full_name })))) return;
    try { await axiosInstance.patch(`/api/admin-console/promotion/${d.id}/`, {}); toast.success(t("adm_saved", "Saved.")); load(); }
    catch (e) { toast.error(firstError(e) || t("adm_save_failed", "Could not save.")); }
  };
  const percent = (p: number | null) => (p === null ? "—" : `${p}%`);

  return (
    <div>
      <PageHeader title={t("pr_title")} description={t("pr_desc")} />
      {failed ? <Empty>{t("pr_not_yours")}</Empty> : (
        <>
          <div className="mb-4 flex flex-wrap items-end gap-4">
            <label className="block text-sm font-medium">{t("pr_grade")}
              <select className="input mt-1 !w-auto" value={levelId ?? ""} onChange={(e) => setLevelId(Number(e.target.value))}>
                {levels.map((l) => <option key={l.id} value={l.id}>{localName(l, i18n.language)}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">{t("pr_pass_mark")}
              <input type="number" min={1} max={100} className="input mt-1 !w-24" value={pass} onChange={(e) => setPass(Math.min(100, Math.max(1, Number(e.target.value) || 60)))} />
            </label>
            {list && <p className="pb-2 text-sm text-muted-foreground">{list.next_level ? t("pr_moves_to", { level: localName(list.next_level, i18n.language) }) : t("pr_last_level")}</p>}
          </div>

          {!list ? <Loading /> : (
            <>
              <h2 className="mb-2 text-sm font-semibold text-foreground">{t("pr_waiting", { n: list.members.length })}</h2>
              {list.members.length === 0 ? <Empty>{t("pr_none_waiting")}</Empty> : (
                <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
                  {list.members.map((m) => (
                    <li key={m.user.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1 basis-48">
                        <p className="text-sm font-medium text-foreground">{m.user.full_name}</p>
                        <p className="text-xs text-muted-foreground">{m.tests === 0 ? t("pr_no_marks") : `${percent(m.percent)} · ${t("pr_tests", { n: m.tests })}`}</p>
                      </div>
                      <div className="flex gap-1.5" role="group" aria-label={m.user.full_name}>
                        {(["PASSED", "REPEAT"] as const).map((o) => (
                          <button key={o} type="button" aria-pressed={choice[m.user.id] === o}
                            onClick={() => setChoice((c) => ({ ...c, [m.user.id]: c[m.user.id] === o ? undefined : o }))}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${choice[m.user.id] === o ? (o === "PASSED" ? "border-green-600 bg-green-600 text-white" : "border-amber-500 bg-amber-500 text-white") : "border-border bg-background text-foreground hover:bg-muted"}`}>
                            {t(`pr_${o}`)}
                          </button>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {list.members.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-muted-foreground">{t("pr_once")}</p>
                  <button onClick={save} disabled={busy} className="btn-primary px-6 py-2.5 text-sm">{busy ? t("saving") : t("pr_save", { n: chosen.length })}</button>
                </div>
              )}

              {list.decided.length > 0 && (
                <>
                  <h2 className="mb-2 mt-6 text-sm font-semibold text-foreground">{t("pr_decided", { n: list.decided.length })}</h2>
                  <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
                    {list.decided.map((d) => (
                      <li key={d.user.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                        <p className="text-sm font-medium text-foreground">{d.user.full_name} <span className="font-normal text-muted-foreground">· {percent(d.percent)}</span></p>
                        <span className="flex items-center gap-2 text-xs text-muted-foreground">
                          {d.next_level && t("pr_moved_to", { level: localName(d.next_level, i18n.language) })}
                          {d.corrected && <Chip tone="muted">{t("pr_corrected")}</Chip>}
                          <Chip tone={d.outcome === "PASSED" ? "green" : "amber"}>{t(`pr_${d.outcome}`)}</Chip>
                          <button onClick={() => correct(d)} className="btn-outline px-2.5 py-1 text-xs">{t("pr_correct")}</button>
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
};

export default PromotionPage;
