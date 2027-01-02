import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import Layout from "../layouts/MainLayout";
import DashboardLayout from "../layouts/DashboardLayout";
import HomePage from "../pages/home/HomePage";
import AboutPage from "../pages/about/AboutPage";
import ContactPage from "../pages/contact/ContactPage";
import RegisterGate from "../pages/auth/RegisterGate";
import LoginPage from "../pages/auth/LoginPage";
import ForgotPasswordPage from "../pages/auth/ForgotPasswordPage";
import ResetPasswordConfirmPage from "../pages/auth/ResetPasswordConfirmPage";
import DashboardIndex from "../features/admin-console/components/DashboardIndex";
import AdminOverviewPage from "../features/admin-console/components/OverviewPage";
import AdminGroupsPage from "../features/admin-console/components/ServiceDepartmentsPage";
import AdminYearPage from "../features/admin-console/components/AcademicYearsPage";
import AdminLevelsPage from "../features/admin-console/components/LevelsPage";
import AdminSubjectsPage from "../features/admin-console/components/SubjectsPage";
import AdminTeachersPage from "../features/admin-console/components/TeachersPage";
import AdminUsersPage from "../features/admin-console/components/UsersPage";
import AccountPage from "../pages/dashboard/AccountPage";
import DashboardProfile from "../pages/dashboard/DashboardProfile";
import EventsPage from "../features/events/EventsPage";
import EventAttendancePage from "../features/events/EventAttendancePage";
import DashboardService from "../features/departments/MyDepartmentsPage";
import DepartmentPeoplePage from "../features/departments/DepartmentPeoplePage";
import MyClassesPage from "../features/lessons/MyClassesPage";
import LevelLessonsPage from "../features/lessons/LevelLessonsPage";
import LessonAttendancePage from "../features/lessons/LessonAttendancePage";
import MyLessonsPage from "../features/lessons/MyLessonsPage";
import MyAttendancePage from "../features/lessons/MyAttendancePage";
import AtRiskPage from "../features/followup/AtRiskPage";
import LevelMarksPage from "../features/marks/LevelMarksPage";
import MarkSheetPage from "../features/marks/MarkSheetPage";
import MyMarksPage from "../features/marks/MyMarksPage";
import PromotionPage from "../features/marks/PromotionPage";
import CertificatesPage from "../features/marks/CertificatesPage";
import CasesPage from "../features/followup/CasesPage";
import CasePage from "../features/followup/CasePage";
import EditProfile from "../pages/profile/EditProfile";
import HymnsPage from "../features/catalogue/HymnsPage";
import HymnPlansPage from "../features/catalogue/HymnPlansPage";
import ReportsPage from "../features/reports/ReportsPage";
import AnnouncementsPage from "../features/office/AnnouncementsPage";
import ContributionsBookPage from "../features/office/ContributionsBookPage";
import MyContributionsPage from "../features/office/MyContributionsPage";
import LibraryPage from "../features/catalogue/LibraryPage";

import ProtectedRoute from "../features/auth/components/ProtectedRoute";

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          {/* public */}
          <Route index element={<HomePage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="register" element={<RegisterGate />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
          <Route
            path="password-reset/confirm/:uid/:token"
            element={<ResetPasswordConfirmPage />}
          />

          {/* Dashboard routes with persistent layout */}
          <Route
            element={
              <ProtectedRoute /> /* every signed-in person is a member; the pages inside ask for a role where one is needed */
            }
          >
            <Route path="dashboard" element={<DashboardLayout />}>
              <Route index element={<DashboardIndex />} />
              <Route path="profile" element={<DashboardProfile />} />
              <Route path="profile/edit" element={<EditProfile />} />
              <Route path="account" element={<AccountPage />} />
              <Route path="events" element={<EventsPage />} />
              <Route path="events/:id/attendance" element={<EventAttendancePage />} />
              <Route path="attendance" element={<MyAttendancePage />} />
              <Route path="my-courses" element={<MyLessonsPage />} />
              <Route path="service" element={<DashboardService />} />
              <Route path="departments/:id/people" element={<DepartmentPeoplePage />} />
              <Route path="teaching" element={<MyClassesPage />} />
              <Route path="follow-up" element={<AtRiskPage />} />
              <Route path="follow-up/cases" element={<CasesPage />} />
              <Route path="follow-up/cases/:caseId" element={<CasePage />} />
              <Route path="lessons/:id" element={<LevelLessonsPage />} />
              <Route path="lessons/:id/marks" element={<LevelMarksPage />} />
              <Route path="lessons/:id/marks/:assessmentId" element={<MarkSheetPage />} />
              <Route path="my-marks" element={<MyMarksPage />} />
              <Route path="promotion" element={<PromotionPage />} />
              <Route path="certificates" element={<CertificatesPage />} />
              <Route path="lessons/:id/attendance/:lessonId" element={<LessonAttendancePage />} />
              <Route path="hymns" element={<HymnsPage />} />
              <Route path="hymn-plans" element={<HymnPlansPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="announcements" element={<AnnouncementsPage />} />
              <Route path="contributions" element={<MyContributionsPage />} />
              <Route path="contributions-book" element={<ContributionsBookPage />} />
              <Route path="library" element={<LibraryPage />} />
              {/* an address that does not exist (an old link, a typing mistake) goes to the first page */}
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
              {/* Role-specific admin routes: each page is reachable only by the role that uses it */}
              <Route element={<ProtectedRoute allowedRoles={["Super_admin"]} />}>
                <Route path="admin" element={<AdminOverviewPage />} />
                <Route path="admin/groups" element={<AdminGroupsPage />} />
                <Route path="admin/events" element={<EventsPage />} />
                <Route path="admin/users" element={<AdminUsersPage />} />
              </Route>
              {/* the education pages: the administrator and the education head */}
              <Route element={<ProtectedRoute allowedRoles={["Super_admin", "Course_coordinator"]} />}>
                <Route path="admin/year" element={<AdminYearPage />} />
                <Route path="admin/grades" element={<AdminLevelsPage />} />
                <Route path="admin/subjects" element={<AdminSubjectsPage />} />
                <Route path="admin/teachers" element={<AdminTeachersPage />} />
              </Route>
            </Route>
          </Route>

          {/* an address that does not exist goes to the home page */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
