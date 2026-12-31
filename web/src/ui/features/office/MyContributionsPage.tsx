import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import axiosInstance from "../../lib/axios";
import { ethiopianMonths, formatEthiopian } from "../../lib/ethiopianDate";
import { Empty, Loading, PageHeader } from "../admin-console/components/AdminUi";

type Mine = { total: number; rows: { id: number; year: number; month: number; amount: number; receipt_no: string | null; paid_on: string }[] };

/** A member's own monthly contributions, as the treasurer wrote them down. */
const MyContributionsPage = () => {
  const { t, i18n } = useTranslation();
  const [data, setData] = useState<Mine | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { axiosInstance.get<Mine>("/api/contributions/mine/").then((r) => setData(r.data)).catch(() => setFailed(true)); }, []);
  if (failed) return <Empty>{t("adm_load_failed", "Could not load.")}</Empty>;
  if (!data) return <Loading />;
  return (
    <div>
      <PageHeader title={t("nav_contributions", "Contributions")} description={t("myc_desc")} />
      {data.rows.length === 0 ? <Empty>{t("myc_none")}</Empty> : (
        <>
          <p className="mb-3 text-sm font-medium text-foreground">{t("myc_total", { total: data.total })}</p>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
            {data.rows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="font-medium text-foreground">{ethiopianMonths(i18n.language)[r.month - 1]} {r.year}</span>
                <span className="text-muted-foreground">{[r.receipt_no, formatEthiopian(r.paid_on, i18n.language)].filter(Boolean).join(" · ")}</span>
                <span className="font-semibold text-foreground">{r.amount}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

export default MyContributionsPage;
