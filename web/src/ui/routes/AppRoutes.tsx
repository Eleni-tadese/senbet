import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "../layouts/MainLayout";
import DashboardLayout from "../layouts/DashboardLayout";
import TeacherQaDashboard from "../pages/admin/CounselorQueue";
import HomePage from "../pages/home/HomePage";
import AboutPage from "../pages/about/AboutPage";
import ContactPage from "../pages/contact/ContactPage";
import RegisterGate from "../pages/auth/RegisterGate";
import LoginPage from "../pages/auth/LoginPage";
import ForgotPasswordPage from "../pages/auth/ForgotPasswordPage";
import ResetPasswordConfirmPage from "../pages/auth/ResetPasswordConfirmPage";
import DashboardIndex from "../features/admin-console/components/DashboardIndex";
import AdminOverviewPage from "../features/admin-console/components/OverviewPage";
import AdminSubAdminsPage from "../features/admin-console/components/SubAdminsPage";
import AdminGroupsPage from "../features/admin-console/components/ServiceDepartmentsPage";
import AdminCoursesPage from "../features/admin-console/components/CoursesAdminPage";
import AdminYearPage from "../features/admin-console/components/AcademicYearsPage";
import AdminDepartmentsPage from "../features/admin-console/components/DepartmentsPage";
import AdminLevelsPage from "../features/admin-console/components/LevelsPage";
import AdminSubjectsPage from "../features/admin-console/components/SubjectsPage";
import AdminTeachersPage from "../features/admin-console/components/TeachersPage";
import AdminUsersPage from "../features/admin-console/components/UsersPage";
import AdminQaPage from "../features/admin-console/components/QaAdminPage";
import AdminFamiliesPage from "../features/admin-console/components/FamiliesAdminPage";
import AdminSmsPage from "../features/admin-console/components/SmsAdminPage";
import AdminDonationsPage from "../features/admin-console/components/DonationsAdminPage";
import AdminExportsPage from "../features/admin-console/components/ExportsPage";
import AdminImportPage from "../features/admin-console/components/ImportStudentsPage";
import AccountPage from "../pages/dashboard/AccountPage";
import DashboardProfile from "../pages/dashboard/DashboardProfile";
import EventsPage from "../features/events/EventsPage";
import EventAttendancePage from "../features/events/EventAttendancePage";
import DashboardAttendance from "../pages/dashboard/DashboardAttendance";
import ScanAttendancePage from "../features/attendance/components/ScanAttendancePage";
import MyBadgePage from "../features/attendance/components/MyBadgePage";
import CheckInPage from "../features/attendance/components/CheckInPage";
import DashboardFamily from "../pages/dashboard/DashboardFamily";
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
import DashboardDonations from "../pages/dashboard/DashboardDonations";
import DashboardQuestions from "../pages/dashboard/DashboardQuestions";
import DashboardNotifications from "../pages/dashboard/DashboardNotifications";
import EditProfile from "../pages/profile/EditProfile";
import AnonymousIntro from "../pages/qa/AnonymousIntro";
import QuestionList from "../pages/qa/QuestionList";
import AskQuestion from "../pages/qa/AskQuestion";
import HymnsPage from "../features/catalogue/HymnsPage";
import HymnPlansPage from "../features/catalogue/HymnPlansPage";
import ReportsPage from "../features/reports/ReportsPage";
import AnnouncementsPage from "../features/office/AnnouncementsPage";
import ContributionsBookPage from "../features/office/ContributionsBookPage";
import MyContributionsPage from "../features/office/MyContributionsPage";
import LibraryPage from "../features/catalogue/LibraryPage";

import {
  DonationOutside,
  DonationInside,
  DonationHistory,
  DonationProfile,
  DonationSuccess,
} from "../pages/donation";
import ServiceGroupDetail from "../pages/service/ServiceGroupDetail";
import PreferenceForm from "../pages/service/PreferenceForm";
import ManageAgeglotDashboard from "../pages/admin/ManageAgeglotDashboard";
import ProtectedRoute from "../features/auth/components/ProtectedRoute";
import CourseManagement from "@/pages/course/CoordinatorCourses";
import TakeAttendance from "@/pages/course/TakeAttendance";
import CounselorQueue from "../pages/admin/CounselorQueue";
import ModeratorQueue from "@/pages/admin/ModeratorQueue";
import CoordinatorCourses from "@/pages/course/CoordinatorCourses";
import CourseMaterialsPage from "@/pages/course/CourseMaterialsPage";
import MyCoursesPage from "@/pages/course/MyCoursesPage";
import AttendanceReportPage from "@/features/course-attendance/components/AttendanceReportPage";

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
          <Route path="anonymous" element={<AnonymousIntro />} />
          <Route path="anonymous/questions" element={<QuestionList />} />
          <Route path="anonymous/ask" element={<AskQuestion />} />
          <Route path="donate" element={<DonationOutside />} />
          <Route path="donate/success" element={<DonationSuccess />} />
          <Route path="donation/success" element={<DonationSuccess />} />
          <Route path="/contact" element={<ContactPage />} />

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
              <Route path="attendance-scan" element={<ScanAttendancePage />} />
              <Route path="my-badge" element={<MyBadgePage />} />
              <Route path="check-in" element={<CheckInPage />} />
              <Route path="my-courses" element={<MyLessonsPage />} />
              <Route path="family" element={<DashboardFamily />} />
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
              <Route path="service/:id" element={<ServiceGroupDetail />} />
              <Route path="service/select" element={<PreferenceForm />} />
              <Route path="donations" element={<DashboardDonations />} />
              <Route path="donations/give" element={<DonationInside />} />
              <Route path="donations/history" element={<DonationHistory />} />
              <Route path="donations/profile" element={<DonationProfile />} />
              <Route path="questions" element={<DashboardQuestions />} />
              <Route path="questions/ask" element={<AskQuestion />} />
              <Route path="notifications" element={<DashboardNotifications />}/>
              <Route path="hymns" element={<HymnsPage />} />
              <Route path="hymn-plans" element={<HymnPlansPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="announcements" element={<AnnouncementsPage />} />
              <Route path="contributions" element={<MyContributionsPage />} />
              <Route path="contributions-book" element={<ContributionsBookPage />} />
              <Route path="library" element={<LibraryPage />} />
              {/* Role-specific admin routes: each page is reachable only by the role that uses it */}
              <Route element={<ProtectedRoute allowedRoles={["Super_admin"]} />}>
                <Route path="admin" element={<AdminOverviewPage />} />
                <Route path="admin/groups" element={<AdminGroupsPage />} />
                <Route path="admin/courses" element={<AdminCoursesPage />} />
                <Route path="admin/events" element={<EventsPage />} />
                <Route path="admin/departments" element={<AdminDepartmentsPage />} />
                <Route path="admin/sub-admins" element={<AdminSubAdminsPage />} />
                <Route path="admin/users" element={<AdminUsersPage />} />
                <Route path="admin/qa" element={<AdminQaPage />} />
                <Route path="admin/donations" element={<AdminDonationsPage />} />
                <Route path="admin/sms" element={<AdminSmsPage />} />
                <Route path="admin/exports" element={<AdminExportsPage />} />
                <Route path="admin/import" element={<AdminImportPage />} />
              </Route>
              {/* the education pages: the administrator and the education head */}
              <Route element={<ProtectedRoute allowedRoles={["Super_admin", "Course_coordinator"]} />}>
                <Route path="admin/year" element={<AdminYearPage />} />
                <Route path="admin/grades" element={<AdminLevelsPage />} />
                <Route path="admin/subjects" element={<AdminSubjectsPage />} />
                <Route path="admin/teachers" element={<AdminTeachersPage />} />
              </Route>
              <Route element={<ProtectedRoute allowedRoles={["Super_admin", "family_admin"]} />}>
                <Route path="admin/families" element={<AdminFamiliesPage />} />
              </Route>
              <Route element={<ProtectedRoute allowedRoles={["service_admin"]} />}>
                <Route path="manage-ageglot" element={<ManageAgeglotDashboard />} />
              </Route>
              <Route element={<ProtectedRoute allowedRoles={["Course_coordinator"]} />}>
                <Route path="courses" element={<CourseManagement />} />
                <Route path="take-attendance" element={<TakeAttendance />} />
                <Route path="courses/coordinator" element={<CoordinatorCourses />} />
                <Route path="courses/:id/attendance" element={<TakeAttendance />} />
                <Route path="courses/:id/report" element={<AttendanceReportPage />} />
                <Route path="courses/:id/materials" element={<CourseMaterialsPage />} />
              </Route>
              <Route element={<ProtectedRoute allowedRoles={["QA_moderator"]} />}>
                <Route path="counselor/approve" element={<ModeratorQueue />} />
              </Route>
              <Route element={<ProtectedRoute allowedRoles={["QA_counselor"]} />}>
                <Route path="counselor/queue" element={<CounselorQueue />} />
              </Route>
            </Route>
          </Route>

        </Route>
      </Routes>
    </BrowserRouter>
  );
}
