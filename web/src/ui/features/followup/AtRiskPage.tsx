import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import axiosInstance from "../../lib/axios";
import { formatEthiopian } from "../../lib/ethiopianDate";
import { levelName as localName } from "../../lib/levels";
import { Chip, Empty, Loading, PageHeader } from "../admin-console/components/AdminUi";
import { followupApi } from "./api";

type Mark = { date: string; status: "PRESENT" | "LATE" | "EXCUSED" | "ABSENT" };
type Member = {
  user: { id: number; full_name: string; gender: string | null; phone: string | null; level: { id: number; name: string; name_am: string | null } | null; guardian_name: string | null; guardian_phone: string | null };
  absences: number; last_came: string | null; recent: Mark[];
  /** the number of this member's open follow-up case, if there is one */
  open_case: number | null;
};
// one small coloured square per recent lesson, newest first
const SQUARE: Record<Mark["status"], string> = { PRESENT: "bg-green-500", LATE: "bg-amber-400", EXCUSED: "bg-sky-500", ABSENT: "bg-red-500" };

/** For Member Affairs: the members who missed several lessons in a row, so nobody is forgotten. */
const AtRiskPage = () => {
  const { t, i18n } = useTranslation();
  const [threshold, setThreshold] = useState(3);
  const [members, setMembers] = useState<Member[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  // open a case for this member and go straight to it
  const openCase = async (userId: number) => {
    setBusy(true);
    try {
      const made = await followupApi.open(userId);
      navigate(`/dashboard/follow-up/cases/${made.id}`);
    } catch (e: any) {
      const existing = e?.response?.data?.case;
      if (existing) navigate(`/dashboard/follow-up/cases/${existing}`);
      else toast.error(e?.response?.data?.detail || t("adm_save_failed", "Could not save."));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    setMembers(null);
    axiosInstance.get<{ threshold: number; members: Member[] }>("/api/followup/at-risk/", { params: { n: threshold } })
      .then((r) => { setMembers(r.data.members); setFailed(false); })
      .catch(() => setFailed(true));
  }, [threshold]);

  return (
    <div>
      <PageHeader title={t("fu_title")} description={t("fu_desc")} actions={<Link to="/dashboard/follow-up/cases" className="btn-outline px-4 py-2 text-sm">{t("fu_cases_title")}</Link>} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm font-medium text-foreground">
          {t("fu_threshold")}
          <select className="input !w-auto !py-1.5" value={threshold} onChange={(e) => setThreshold(Number(e.target.value))}>
            {[2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        {members && <Chip tone={members.length ? "amber" : "green"}>{t("fu_count", { n: members.length })}</Chip>}
      </div>

      {failed ? <Empty>{t("fu_not_yours")}</Empty> : members === null ? <Loading /> : members.length === 0 ? <Empty>{t("fu_none")}</Empty> : (
        <ul className="space-y-3">
          {members.map((m) => (
            <li key={m.user.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-foreground">{m.user.full_name}</p>
                  <p className="text-sm text-muted-foreground">
                    {[m.user.level ? localName(m.user.level, i18n.language) : null, m.user.phone].filter(Boolean).join(" · ") || t("fu_no_phone")}
                  </p>
                  {(m.user.guardian_name || m.user.guardian_phone) && (
                    <p className="text-sm text-muted-foreground">{t("prof_sec_guardian")}: {[m.user.guardian_name, m.user.guardian_phone].filter(Boolean).join(" · ")}</p>
                  )}
                </div>
                <Chip tone="red">{t("fu_absences", { n: m.absences })}</Chip>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1" aria-label={t("fu_recent")} title={t("fu_recent")}>
                  {m.recent.map((mark, i) => <span key={i} title={`${formatEthiopian(mark.date, i18n.language)}: ${t(`att_${mark.status}`)}`} className={`h-3.5 w-3.5 rounded ${SQUARE[mark.status]}`} />)}
                </span>
                <span>{m.last_came ? t("fu_last_came", { day: formatEthiopian(m.last_came, i18n.language) }) : t("fu_never_came")}</span>
              </div>
              <div className="mt-3 border-t border-border pt-3">
                {m.open_case
                  ? <Link to={`/dashboard/follow-up/cases/${m.open_case}`} className="btn-outline px-3 py-1.5 text-xs">{t("fu_see_case")}</Link>
                  : <button disabled={busy} onClick={() => openCase(m.user.id)} className="btn-primary px-3 py-1.5 text-xs">{t("fu_open_case")}</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default AtRiskPage;
