import { useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import Sidebar from "@/components/common/Sidebar";
import ThemeSwitch from "@/components/common/ThemeSwitch";
import Button from "@/components/ui/Button";
import { uploadsBaseUrl } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { useUI } from "@/hooks/useUI";
import { formatRole, resolveProfileImageSrc } from "@/utils/helpers";

const dashboardNav = {
  doctor: [
    { to: "/doctor/dashboard", label: "Dashboard" },
    { to: "/doctor/profile", label: "Profile" },
    { to: "/doctor/messages", label: "Messages" },
    { to: "/doctor/patients", label: "Patients" },
    { to: "/doctor/analyses", label: "Analysis Requests" },
    { to: "/doctor/reports", label: "Reports" },
    { to: "/doctor/appointments", label: "Appointments" },
  ],
  admin: [
    { to: "/admin/dashboard", label: "Dashboard" },
    { to: "/admin/profile", label: "Profile" },
    { to: "/admin/messages", label: "Messages" },
    { to: "/admin/users", label: "Users Management" },
    { to: "/admin/analyses", label: "Analyses Overview" },
    { to: "/admin/content", label: "Content" },
  ],
};

function DashboardLayout() {
  const { user, logout } = useAuth();
  const { toggleTheme, theme } = useUI();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const location = useLocation();

  const items = dashboardNav[user?.role] || [];
  const isMessagesRoute = /\/(doctor|admin)\/messages$/.test(location.pathname);
  const accountImage = resolveProfileImageSrc(uploadsBaseUrl, user?.profileImage, user?.role);
  const initials = (user?.name || "U")
    .split(" ")
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen">
      <header className="dashboard-topbar">
        <div className={`${isMessagesRoute ? "px-4 py-4 sm:px-6 lg:px-8" : "page-shell py-4"} flex items-center justify-between`}>
          <Link to="/" className="block transition hover:opacity-85">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
              {formatRole(user?.role)} Workspace
            </p>
            <h1 className="mt-1 text-xl font-semibold text-[#0f172a] dark:text-white">NailAI Health</h1>
          </Link>

          <div className="flex items-center gap-3">
            <ThemeSwitch checked={theme === "dark"} onChange={toggleTheme} label="Theme" />
            <button
              type="button"
              onClick={() => setMobileNavOpen((open) => !open)}
              className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 dark:border-slate-700 dark:text-slate-100 lg:hidden"
            >
              Menu
            </button>
            <div className="hidden items-center gap-3 rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-right text-sm dark:border-slate-700 dark:bg-slate-800 sm:flex">
              <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-emerald-100 text-sm font-semibold text-emerald-800 dark:bg-slate-700 dark:text-white">
                {accountImage ? (
                  <img src={accountImage} alt={user?.name || "Account"} className="h-full w-full object-cover" />
                ) : (
                  initials
                )}
              </div>
              <div>
                <p className="text-sm font-medium text-[#0f172a] dark:text-white">{user?.name}</p>
                <p className="text-xs uppercase tracking-[0.18em] text-[#475569] dark:text-slate-300">
                  {formatRole(user?.role)}
                </p>
              </div>
            </div>
            <Button variant="secondary" onClick={logout} className="dark:border-slate-600 dark:bg-slate-800 dark:text-white">
              Logout
            </Button>
          </div>
        </div>
      </header>

      {isMessagesRoute ? (
        <div className="min-w-0 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      ) : (
        <div className="page-shell grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <div className={`${mobileNavOpen ? "block" : "hidden"} lg:block`}>
            <Sidebar items={items} onNavigate={() => setMobileNavOpen(false)} />
          </div>
          <div className="min-w-0">
            <Outlet />
          </div>
        </div>
      )}
    </div>
  );
}

export default DashboardLayout;
