import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import axiosInstance from "../../../lib/axios";
import { Card } from "../../../components/ui/Card";
import { Loading, PageHeader } from "./AdminUi";

type Overview = {
  school_year: number | null;
  users: { total: number; active: number; by_role: Record<string, number> };
  members: { total: number; no_grade: number; at_risk: number };
  education: { grades: number; teachers: number; lessons_taught: number; attendance_rate: number | null; tests: number; grades_without_teacher: number };
  events: { upcoming: number; published: number; drafts: number };
  followup: { open: number };
  hymns: number; library: number; announcements: number;
};

/** One number in a box. With `to`, the box is a link to the page where that number comes from. */
const Stat = ({ label, value, hint, to }: { label: string; value: string | number; hint?: string; to?: string }) => {
  const body = (
    <Card padding="md" className={to ? "h-full transition hover:shadow-card" : "h-full"}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-3xl font-bold text-foreground">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </Card>
  );
  return to ? <Link to={to} className="block">{body}</Link> : body;
};

const Attention = ({ to, children }: { to: string; children: string }) => (
  <Link to={to} className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 transition hover:bg-amber-100">
    <ExclamationTriangleIcon className="h-5 w-5 shrink-0" />
    <span>{children}</span>
  </Link>
);

/** The administrator's first page: the Sunday school in numbers, and what needs attention today. */
const OverviewPage = () => {
  const { t } = useTranslation();
  const [data, setData] = useState<Overview | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { axiosInstance.get<Overview>("/api/admin-console/overview/").then((r) => setData(r.data)).catch(() => setFailed(true)); }, []);

  if (failed) return <p className="py-16 text-center text-muted-foreground">{t("adm_load_failed", "Could not load this page. Please try again.")}</p>;
  if (!data) return <Loading />;

  // what the administrator can act on, each with the page where it is done
  const todo: { to: string; text: string }[] = [];
  if (data.school_year === null) todo.push({ to: "/dashboard/admin/year", text: t("ov_todo_year") });
  if (data.members.no_grade > 0) todo.push({ to: "/dashboard/admin/users", text: t("ov_todo_no_grade", { n: data.members.no_grade }) });
  if (data.education.grades_without_teacher > 0) todo.push({ to: "/dashboard/admin/teachers", text: t("ov_todo_no_teacher", { n: data.education.grades_without_teacher }) });
  if (data.events.drafts > 0) todo.push({ to: "/dashboard/admin/events", text: t("ov_todo_drafts", { n: data.events.drafts }) });

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={t("adm_overview_title", "Admin overview")} description={data.school_year ? t("ov_desc", { year: data.school_year }) : t("ov_desc_no_year")} />

      {todo.length > 0 && (
        <div className="mb-6 space-y-2">
          <h2 className="text-sm font-semibold text-foreground">{t("adm_needs_attention", "Needs your attention")}</h2>
          {todo.map((x) => <Attention key={x.text} to={x.to}>{x.text}</Attention>)}
        </div>
      )}

      <h2 className="mb-3 text-sm font-semibold text-foreground">{t("ov_people")}</h2>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat to="/dashboard/admin/users" label={t("ov_members")} value={data.members.total} hint={t("ov_accounts_hint", { n: data.users.total, a: data.users.active })} />
        <Stat to="/dashboard/admin/users" label={t("ov_no_grade")} value={data.members.no_grade} />
        <Stat label={t("ov_at_risk")} value={data.members.at_risk} hint={t("ov_cases_hint", { n: data.followup.open })} />
        <Stat to="/dashboard/admin/teachers" label={t("ov_teachers")} value={data.education.teachers} />
      </div>

      <h2 className="mb-3 mt-8 text-sm font-semibold text-foreground">{t("ov_learning")}</h2>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat to="/dashboard/admin/grades" label={t("ov_grades")} value={data.education.grades} />
        <Stat label={t("ov_lessons")} value={data.education.lessons_taught} />
        <Stat label={t("ov_rate")} value={data.education.attendance_rate === null ? "—" : `${data.education.attendance_rate}%`} />
        <Stat label={t("ov_tests")} value={data.education.tests} />
      </div>

      <h2 className="mb-3 mt-8 text-sm font-semibold text-foreground">{t("ov_life")}</h2>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat to="/dashboard/admin/events" label={t("ov_events")} value={data.events.upcoming} hint={t("ov_events_hint", { n: data.events.published })} />
        <Stat to="/dashboard/hymns" label={t("hy_title")} value={data.hymns} />
        <Stat to="/dashboard/library" label={t("lib_title")} value={data.library} />
        <Stat to="/dashboard/announcements" label={t("ov_notices")} value={data.announcements} />
      </div>

      <h2 className="mb-3 mt-8 text-sm font-semibold text-foreground">{t("adm_users_by_role", "Users by role")}</h2>
      <Card>
        <ul className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
          {Object.entries(data.users.by_role).map(([role, n]) => (
            <li key={role} className="flex justify-between text-sm">
              <span className="text-muted-foreground">{t(`role_${role}`, role)}</span>
              <span className="font-medium text-foreground">{n}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
};

export default OverviewPage;
