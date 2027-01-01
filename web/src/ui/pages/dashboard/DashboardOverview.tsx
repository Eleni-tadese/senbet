import { formatEthiopian } from "../../lib/ethiopianDate";
import { eventsApi } from "../../features/events/api";
import { lessonsApi } from "../../features/lessons/api";
import { useState, useEffect } from "react";
import { etDate } from "../../lib/ethiopiaTime";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../lib/api";
import { Card, StatsCard, SectionHeader } from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import EmptyState from "../../components/ui/EmptyState";
import { SkeletonCard } from "../../components/ui/SkeletonLoader";
import {
  FiCalendar,
  FiUsers,
  FiCheckCircle,
  FiHeart,
  FiMessageCircle,
  FiBriefcase,
  FiArrowRight,
  FiFileText,
  FiClock,
  FiAlertTriangle,
  FiTrendingUp,
} from "react-icons/fi";
import { useTranslation } from "react-i18next";

type DashboardEvent = {
  id?: string | number;
  title?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  place_name?: string;
  place_url?: string;
  status?: string;
  service_group_name?: string;
  photo?: string;
  created_by_name?: string;
};

const DashboardOverview = () => {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [events, setEvents] = useState<DashboardEvent[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [rate, setRate] = useState<number | null>(null);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [loadingAttendance, setLoadingAttendance] = useState(true);
  const [donationReminder, setDonationReminder] = useState(false);
  const [donatedThisWeek, setDonatedThisWeek] = useState(false);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // each part loads on its own: one part failing must not empty the others
        try {
          // the published events that are not over yet, in the shape the box below shows
          const { events: coming } = await eventsApi.list("upcoming");
          setEvents(coming.filter((e) => e.status === "PUBLISHED").map((e) => ({ id: e.id, title: e.title, description: e.description ?? undefined, start_date: e.starts_at, end_date: e.ends_at ?? undefined, place_name: e.place ?? undefined, status: e.status })) as DashboardEvent[]);
        } catch {
          setEvents([]);
        }

        try {
          const mine = await lessonsApi.myAttendance();
          setRate(mine.summary.rate);
          // the two newest lessons, in the shape the box below shows
          setAttendance(mine.rows.map((r) => ({ id: r.lesson.id, event_title: r.lesson.topic, date: formatEthiopian(r.lesson.date, i18n.language), status: r.status })));
        } catch {
          setRate(null);
          setAttendance([]);
        } finally {
          setLoadingAttendance(false);
        }

        try {
          const donations = await api.getDonations();
          const now = new Date();
          const dayOfWeek = now.getDay();
          const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
          const weekStart = new Date(now);
          weekStart.setDate(now.getDate() - diffToMonday);
          weekStart.setHours(0, 0, 0, 0);

          const hasWeeklyDonation = (donations || []).some((d: any) => {
            const donatedDate = new Date(d.donated_at || d.payment?.created_at);
            return (
              d.fund_category === "Weekly Donation" &&
              d.payment?.status === "COMPLETED" &&
              donatedDate >= weekStart
            );
          });
          setDonatedThisWeek(hasWeeklyDonation);
        } catch {}
      } catch (error) {
        console.error("Failed to fetch dashboard data", error);
      } finally {
        setLoadingEvents(false);
      }
    };

    if (user) fetchDashboardData();
    setDonationReminder(new Date().getDay() === 4);
  }, [user]);

  const profile = user?.profile || ({} as any);
  const assignedGroupName = profile.assignedGroup || "";
  const assignedGroup = assignedGroupName || t("not_assigned");

  // Only events that have not finished, soonest first (the API returns newest first).
  const upcomingEvents = events
    .filter((e) => e.status !== "COMPLETED")
    .sort((a, b) => new Date(a.start_date || 0).getTime() - new Date(b.start_date || 0).getTime());

  // the member's own rate at lessons this year (no lessons yet shows a dash, not 0%)
  const attendanceRate = rate;

  const quickActions = [
    { label: t("make_donation", "Make a Donation"), icon: FiHeart, to: "/dashboard/donations/give", color: "bg-success/10 text-success" },
    { label: t("view_events", "View Events"), icon: FiCalendar, to: "/dashboard/events", color: "bg-primary/10 text-primary" },
    { label: t("service_group", "Service Group"), icon: FiBriefcase, to: "/dashboard/service", color: "bg-accent/10 text-accent-foreground" },
    { label: t("qa_forum", "Q&A Forum"), icon: FiMessageCircle, to: "/dashboard/questions", color: "bg-warning/10 text-warning" },
  ];

  return (
    <div className="space-y-6 bg-[#F8FAFC] min-h-screen">

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title={t("attendance_rate", "Attendance Rate")}
          value={attendanceRate === null ? "—" : `${attendanceRate}%`}
          icon={<FiTrendingUp className="h-5 w-5 text-blue-600" />}
        />
        <StatsCard
          title={t("upcoming_events", "Upcoming Events")}
          value={upcomingEvents.length}
          icon={<FiCalendar className="h-5 w-5 text-amber-500" />}
        />
        <StatsCard
          title={t("prof_member_status", "Membership")}
          value={t(`mstatus_${user?.profile?.member_status || "LEARNER"}`)}
          icon={<FiUsers className="h-5 w-5 text-emerald-500" />}
        />
        <StatsCard
          title={t("service_group", "Service Group")}
          value={assignedGroup}
          icon={<FiHeart className="h-5 w-5 text-red-500" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pb-8">
        {/* Left Column (Main Content) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Upcoming Events */}
          <Card className="flex flex-col" padding="none">
             <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                   <h3 className="text-base font-semibold text-slate-900">{t("upcoming_events", "Recent Events")}</h3>
                   <p className="text-xs text-muted-foreground mt-0.5">{t("latest_events_assigned", "Latest events assigned to you")}</p>
                </div>
                <Link to="/dashboard/events" className="text-sm font-medium bg-slate-50 hover:bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-2 self-start">
                   {t("view_all_plain", "View all")} <FiArrowRight className="h-4 w-4" />
                </Link>
             </div>
             <div className="p-4 sm:p-6">
                {loadingEvents ? (
                 <div className="space-y-4">
                   {[1, 2, 3].map((i) => (
                     <div key={i} className="skeleton h-24 rounded-xl" />
                   ))}
                 </div>
               ) : upcomingEvents.length === 0 ? (
                 <EmptyState
                   icon={<FiCalendar className="h-8 w-8" />}
                   title={t("no_upcoming_events", "No Upcoming Events")}
                   description={t("events_check_back", "Check back later")}
                 />
               ) : (
                 <div className="space-y-4">
                   {upcomingEvents.slice(0, 2).map((event) => (
                     <div
                       key={event.id}
                       className="group flex flex-col gap-3 rounded-xl border border-slate-100 bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#EDCF07] hover:shadow-md hover:bg-[#EDCF07]/5"
                     >
                       <div className="flex justify-between items-start">
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-base font-bold text-slate-800">{event.title}</h4>
                              <span className="text-[10px] uppercase font-bold bg-[#253D7F]/10 text-[#253D7F] px-2 py-0.5 rounded">{String(t("status_" + String(event.status || "UPCOMING").toLowerCase(), { defaultValue: String(event.status || "UPCOMING") }))}</span>
                            </div>
                            <p className="mt-1 text-sm text-slate-600">{event.place_name || t("tbd", "TBD")}</p>
                          </div>
                       </div>
                       <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 mt-2 font-medium">
                           <span className="flex items-center gap-1.5">📍 {event.place_name || t("location_tbd", "Location TBD")}</span>
                           <span className="flex items-center gap-1.5">📅 {event.start_date ? etDate(event.start_date) : ""}</span>
                           <span className="flex items-center gap-1.5">👤 {event.created_by_name || t("organizer", "Organizer")}</span>
                        </div>
                     </div>
                   ))}
                 </div>
               )}
             </div>
          </Card>

          {/* Recent Attendance */}
          <Card className="flex flex-col" padding="none">
             <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                 <div>
                    <h3 className="text-base font-semibold text-slate-900">{t("recent_attendance", "Recent Attendance")}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{t("ui_recent_participation")}</p>
                 </div>
                 <Link to="/dashboard/attendance" className="text-sm font-medium bg-slate-50 hover:bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-2 self-start">
                    {t("view_all_plain", "View all")} <FiArrowRight className="h-4 w-4" />
                 </Link>
              </div>
             <div className="p-4 sm:p-6">
                 <div className="grid gap-3 sm:grid-cols-2">
                  {loadingAttendance ? (
                    <>
                      {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="skeleton h-20 rounded-xl" />
                      ))}
                    </>
                  ) : attendance.length === 0 ? (
                    <div className="col-span-full">
                        <EmptyState
                          icon={<FiCheckCircle className="h-8 w-8" />}
                          title={t("no_attendance_records", "No Attendance")}
                          description={t("attendance_history_will_appear", "Attendance will appear here")}
                        />
                    </div>
                  ) : (
                    attendance.slice(0, 2).map((record: any) => (
                      <div key={record.id} className="group border border-slate-100 rounded-xl p-4 flex items-start justify-between bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#EDCF07] hover:shadow-md hover:bg-[#EDCF07]/5">
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-slate-800 text-sm">{record.event_title || t("event", "Event")}</p>
                          <p className="mt-1 text-xs text-slate-500 font-medium tracking-wide">📅 {record.event_date || record.date}</p>
                        </div>
                        <Badge
                          variant={
                            record.status === "PRESENT"
                              ? "success"
                              : record.status === "ABSENT"
                              ? "destructive"
                              : "warning"
                          }
                        >
                          {t(`att_${record.status}`)}
                        </Badge>
                      </div>
                    ))
                  )}
                </div>
             </div>
          </Card>
        </div>

        {/* Right Column (Sidebar) */}
        <div className="space-y-6">
           {/* Quick Actions List styled like the image */}
           <Card className="flex flex-col" padding="none">
             <div className="px-6 py-5">
               <h3 className="text-base font-semibold text-slate-900">{t("quick_actions", "Quick Actions")}</h3>
               <div className="mt-4 flex flex-col rounded-lg border border-slate-200 bg-white">
                 {quickActions.map((action, idx) => (
                    <Link key={action.to} to={action.to} className={`flex items-center gap-3 p-3 hover:bg-slate-50 transition-colors ${idx !== quickActions.length - 1 ? 'border-b border-slate-200' : ''}`}>
                       <action.icon className="h-5 w-5 text-slate-600" />
                       <span className="text-sm font-semibold text-slate-700">{action.label}</span>
                    </Link>
                 ))}
               </div>
             </div>
           </Card>
        </div>
      </div>
    </div>
  );
};

export default DashboardOverview;
