import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { formatEthiopian } from "../../lib/ethiopianDate";
import { levelName as localName } from "../../lib/levels";
import { Chip, Empty, Loading, PageHeader } from "../admin-console/components/AdminUi";
import { marksApi, type MyMarks } from "./api";

/** A member's own marks of the current school year. */
const MyMarksPage = () => {
  const { t, i18n } = useTranslation();
  const [data, setData] = useState<MyMarks | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { marksApi.mine().then(setData).catch(() => setFailed(true)); }, []);

  if (failed) return <Empty>{t("adm_load_failed", "Could not load.")}</Empty>;
  if (!data) return <Loading />;
  return (
    <div>
      <PageHeader title={t("mym_title")} description={t("mym_desc")} />
      <div className="mb-4 inline-flex items-baseline gap-2 rounded-2xl border border-border bg-card px-5 py-3">
        <span className="text-3xl font-bold text-foreground">{data.percent === null ? "—" : `${data.percent}%`}</span>
        <span className="text-sm text-muted-foreground">{t("mym_overall")}</span>
      </div>
      {data.results.length > 0 && (
        <ul className="mb-4 space-y-2">
          {data.results.map((r) => (
            <li key={r.year} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-sm">
              <span className="text-foreground">{t("mym_year", { year: r.year })} · {localName(r.level, i18n.language)}{r.percent === null ? "" : ` · ${r.percent}%`}</span>
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                {r.next_level && t("pr_moved_to", { level: localName(r.next_level, i18n.language) })}
                <Chip tone={r.outcome === "PASSED" ? "green" : "amber"}>{t(`pr_${r.outcome}`)}</Chip>
              </span>
            </li>
          ))}
        </ul>
      )}
      {data.certificates.length > 0 && (
        <ul className="mb-4 space-y-2">
          {data.certificates.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-sm">
              <span className="text-foreground"><span className="font-medium">{t("ce_one")}:</span> {c.title} · {c.issuer} · {formatEthiopian(c.issued_on, i18n.language)}</span>
              <code className="rounded-lg bg-muted px-2 py-1 text-xs font-semibold">{c.number}</code>
            </li>
          ))}
        </ul>
      )}
      {data.rows.length === 0 ? <Empty>{t("mym_none")}</Empty> : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {data.rows.map((r) => (
            <li key={r.assessment.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="font-medium text-foreground">{r.assessment.title}</p>
                <p className="text-xs text-muted-foreground">{formatEthiopian(r.assessment.date, i18n.language)} · {r.assessment.subject ? localName(r.assessment.subject, i18n.language) : t("les_general")}</p>
              </div>
              <div className="flex items-center gap-2">
                <Chip tone={r.assessment.kind === "EXAM" ? "primary" : "muted"}>{t(`mk_kind_${r.assessment.kind}`)}</Chip>
                <span className="text-sm font-semibold text-foreground">{r.score} / {r.assessment.max_score}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default MyMarksPage;
