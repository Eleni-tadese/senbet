import { useState, useEffect } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import DashboardSidebar from "../components/dashboard/DashboardSidebar";
import DashboardTopNav from "../components/dashboard/DashboardTopNav";
import BackButton from "../components/ui/BackButton";

// The pages a person lands on after signing in: there is nothing to go back to from them.
const START_PAGES = ["/dashboard", "/dashboard/admin"];

// Tablets (from 768px up to about 1100px) get the narrow, icon-only menu; phones keep the hamburger drawer.
const TABLET_QUERY = "(min-width: 768px) and (max-width: 1099px)";

const useIsTablet = () => {
  const [tablet, setTablet] = useState(() => (typeof window !== "undefined" ? window.matchMedia(TABLET_QUERY).matches : false));
  useEffect(() => {
    const query = window.matchMedia(TABLET_QUERY);
    const update = () => setTablet(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return tablet;
};

const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [notifCount, setNotifCount] = useState(0);
  const isTablet = useIsTablet();

  useEffect(() => {
    // Fetch notifications count
    // TODO: Implement notification fetching
    setNotifCount(0);
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  const toggleMobileSidebar = () => {
    setMobileSidebarOpen(!mobileSidebarOpen);
  };

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-12 w-12 animate-spin rounded-full border-[3px] border-muted border-t-primary" />
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar - Desktop */}
      <DashboardSidebar
        collapsed={isTablet || sidebarCollapsed}
        lockCollapsed={isTablet}
        onToggle={toggleSidebar}
        onLogout={handleLogout}
        notifCount={notifCount}
        user={user}
        className="hidden md:flex"
      />

      {/* Sidebar - Mobile Drawer */}
      {mobileSidebarOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40 bg-black/50 md:hidden transition-opacity"
            onClick={toggleMobileSidebar}
          />
          {/* Mobile Sidebar - 75% width max */}
          <div className="fixed inset-y-0 left-0 z-50 h-[100dvh] w-[75vw] max-w-[280px] md:hidden">
            <DashboardSidebar
              collapsed={false}
              onToggle={toggleMobileSidebar}
              onLogout={handleLogout}
              notifCount={notifCount}
              user={user}
              onNavClick={toggleMobileSidebar}
            />
          </div>
        </>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Navigation */}
        <DashboardTopNav
          user={user}
          onMenuClick={toggleMobileSidebar}
          notifCount={notifCount}
          onLogout={handleLogout}
        />

        {/* Page Content - Scrollable */}
        <main id="dashboard-main-scroll" className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            {/* The Back arrow, on every page except the two start pages. */}
            {!START_PAGES.includes(pathname.replace(/\/+$/, "")) && <BackButton home={user.role === "Super_admin" ? "/dashboard/admin" : "/dashboard"} className="-ml-2 mb-3" />}
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
