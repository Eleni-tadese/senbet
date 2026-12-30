import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { formatEthiopian } from "../../lib/ethiopianDate";
import { levelName as localName } from "../../lib/levels";
import { Chip, Empty, Loading, PageHeader } from "../admin-console/components/AdminUi";
import { dayInEthiopia, followupApi, STATUS_TONE, type FollowupCase } from "./api";

/** The follow-up cases: the open ones first, the closed ones on their own tab. */
const CasesPage = () => {
  const { t, i18n } = useTranslation();
  const [state, setState] = useState<"open" | "closed">("open");
  const [cases, setCases] = useState<FollowupCase[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setCases(null);
    followupApi.cases(state).then((list) => { setCases(list); setFailed(false); }).catch(() => setFailed(true));
  }, [state]);

  return (
    <div>
      <PageHeader title={t("fu_cases_title")} description={t("fu_cases_desc")} />
      <div className="mb-4 inline-flex rounded-xl border border-border bg-card p-1 text-sm">
        {(["open", "closed"] as const).map((s) => (
          <button key={s} onClick={() => setState(s)} className={`rounded-lg px-4 py-1.5 font-medium ${state === s ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"}`}>
            {t(`fu_tab_${s}`)}
          </button>
        ))}
      </div>

      {failed ? <Empty>{t("fu_not_yours")}</Empty> : cases === null ? <Loading /> : cases.length === 0 ? <Empty>{t(`fu_cases_none_${state}`)}</Empty> : (
        <ul className="space-y-3">
          {cases.map((c) => (
            <li key={c.id}>
              <Link to={`/dashboard/follow-up/cases/${c.id}`} className="block rounded-2xl border border-border bg-card p-4 transition hover:border-primary">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">{c.member.full_name}</p>
                    <p className="text-sm text-muted-foreground">
                      {[c.member.level ? localName(c.member.level, i18n.language) : null, t(`fu_reason_${c.reason}`)].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <Chip tone={STATUS_TONE[c.status]}>{t(`fu_status_${c.status}`)}</Chip>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {t("fu_opened_on", { day: formatEthiopian(dayInEthiopia(c.opened_at), i18n.language) })}
                  {" · "}{t("fu_tries_n", { n: c.tries })}
                  {c.last_action ? ` · ${t("fu_last_try", { day: formatEthiopian(c.last_action, i18n.language) })}` : ""}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default CasesPage;
