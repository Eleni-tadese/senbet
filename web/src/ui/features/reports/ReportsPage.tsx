import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import axiosInstance from "../../lib/axios";
import { ethiopianMonths, toEthiopian } from "../../lib/ethiopianDate";
import { levelName as localName } from "../../lib/levels";
import { Empty, Loading, PageHeader } from "../admin-console/components/AdminUi";

type Report = {
  school_year: number | null;
  members: { total: number; male: number; female: number; by_status: { learner: number; member: number; at_risk: number; inactive: number; left: number }; no_grade: number };
  levels: { id: number; name: string; name_am: string | null; members: number; passed: number; repeat: number }[];
  attendance: { lessons_taught: number; present: number; late: number; excused: number; absent: number; total: number; rate: number | null };
  followup: { open: number; returned: number; inactive: number; left: number };
  events: { published: number; attendances: number };
  hymns: number; library: number;
  contributions: { eth_year: number | null; months: { month: number; paid: number; total: number }[]; total: number };
};
const today = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);

const Card = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="rounded-2xl border border-border bg-card p-4">
    <h2 className="mb-3 text-sm font-semibold text-foreground">{title}</h2>
    {children}
  </section>
);
const Line = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="flex justify-between gap-3 py-1 text-sm"><span className="text-muted-foreground">{label}</span><span className="font-medium text-foreground">{value}</span></div>
);

/** The numbers of the Sunday school on one page, for the leadership and the parish council. No names. */
const ReportsPage = () => {
  const { t, i18n } = useTranslation();
  const [ethYear, setEthYear] = useState(toEthiopian(today())!.year);
  const [r, setReport] = useState<Report | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    axiosInstance.get<Report>("/api/reports/summary/", { params: { eth_year: ethYear } }).then((x) => { setReport(x.data); setFailed(false); }).catch(() => setFailed(true));
  }, [ethYear]);

  // the same numbers as a file that opens in Excel
  const download = () => {
    if (!r) return;
    const rows: (string | number)[][] = [
      [t("rp_members"), r.members.total], [t("rp_male"), r.members.male], [t("rp_female"), r.members.female],
      ...(["learner", "member", "at_risk", "inactive", "left"] as const).map((s) => [t(`rp_status_${s}`), r.members.by_status[s]]),
      [], [t("rp_grade"), t("rp_members"), t("pr_PASSED"), t("pr_REPEAT")],
      ...r.levels.map((l) => [localName(l, i18n.language), l.members, l.passed, l.repeat]),
      [], [t("rp_lessons"), r.attendance.lessons_taught], [t("rp_rate"), r.attendance.rate === null ? "" : `${r.attendance.rate}%`],
      [t("att_PRESENT"), r.attendance.present], [t("att_LATE"), r.attendance.late], [t("att_EXCUSED"), r.attendance.excused], [t("att_ABSENT"), r.attendance.absent],
      [], [t("rp_cases_open"), r.followup.open], [t("fu_status_RETURNED"), r.followup.returned], [t("fu_status_INACTIVE"), r.followup.inactive], [t("fu_status_LEFT"), r.followup.left],
      [], [t("rp_events"), r.events.published], [t("rp_event_attendances"), r.events.attendances], [t("hy_title"), r.hymns], [t("lib_title"), r.library],
      [], [t("cb_month"), t("rp_paid_members"), t("rp_total")],
      ...r.contributions.months.map((m) => [ethiopianMonths(i18n.language)[m.month - 1], m.paid, m.total]),
      [t("rp_total"), "", r.contributions.total],
    ];
    const cell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const file = new Blob(["\ufeff" + rows.map((row) => row.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = `senbet-report-${today()}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  if (failed) return <div><PageHeader title={t("rp_title")} /><Empty>{t("rp_not_yours")}</Empty></div>;
  if (!r) return <Loading />;
  return (
    <div>
      <PageHeader title={t("rp_title")} description={t("rp_desc", { year: r.school_year ?? "—" })} actions={<button onClick={download} className="btn-outline px-4 py-2 text-sm">{t("rp_download")}</button>} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={t("rp_members")}>
          <Line label={t("rp_all")} value={r.members.total} />
          <Line label={t("rp_male")} value={r.members.male} />
          <Line label={t("rp_female")} value={r.members.female} />
          {(["learner", "member", "at_risk", "inactive", "left"] as const).map((s) => <Line key={s} label={t(`rp_status_${s}`)} value={r.members.by_status[s]} />)}
          <Line label={t("rp_no_grade")} value={r.members.no_grade} />
        </Card>
        <Card title={t("rp_attendance")}>
          <Line label={t("rp_lessons")} value={r.attendance.lessons_taught} />
          <Line label={t("rp_rate")} value={r.attendance.rate === null ? "—" : `${r.attendance.rate}%`} />
          <Line label={t("att_PRESENT")} value={r.attendance.present} />
          <Line label={t("att_LATE")} value={r.attendance.late} />
          <Line label={t("att_EXCUSED")} value={r.attendance.excused} />
          <Line label={t("att_ABSENT")} value={r.attendance.absent} />
        </Card>
        <Card title={t("rp_by_grade")}>
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 font-medium">{t("rp_grade")}</th><th className="py-1 text-right font-medium">{t("rp_members")}</th><th className="py-1 text-right font-medium">{t("pr_PASSED")}</th><th className="py-1 text-right font-medium">{t("pr_REPEAT")}</th></tr></thead>
            <tbody>
              {r.levels.map((l) => <tr key={l.id} className="border-t border-border"><td className="py-1 text-foreground">{localName(l, i18n.language)}</td><td className="py-1 text-right">{l.members}</td><td className="py-1 text-right">{l.passed}</td><td className="py-1 text-right">{l.repeat}</td></tr>)}
            </tbody>
          </table>
        </Card>
        <div className="space-y-4">
          <Card title={t("fu_title")}>
            <Line label={t("rp_cases_open")} value={r.followup.open} />
            <Line label={t("fu_status_RETURNED")} value={r.followup.returned} />
            <Line label={t("fu_status_INACTIVE")} value={r.followup.inactive} />
            <Line label={t("fu_status_LEFT")} value={r.followup.left} />
          </Card>
          <Card title={t("rp_activity")}>
            <Line label={t("rp_events")} value={r.events.published} />
            <Line label={t("rp_event_attendances")} value={r.events.attendances} />
            <Line label={t("hy_title")} value={r.hymns} />
            <Line label={t("lib_title")} value={r.library} />
          </Card>
          <Card title={t("rp_money")}>
            <label className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">{t("cb_year")}
              <input type="number" className="input !w-28 !py-1.5" value={ethYear} onChange={(e) => setEthYear(Number(e.target.value) || ethYear)} />
            </label>
            {r.contributions.months.length === 0 ? <p className="text-sm text-muted-foreground">{t("rp_no_money")}</p> : r.contributions.months.map((m) => (
              <Line key={m.month} label={`${ethiopianMonths(i18n.language)[m.month - 1]} (${t("rp_paid_n", { n: m.paid })})`} value={m.total} />
            ))}
            <div className="mt-1 border-t border-border pt-1"><Line label={t("rp_total")} value={r.contributions.total} /></div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;
