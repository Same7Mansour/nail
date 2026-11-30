import { NavLink, Outlet } from "react-router-dom";
import ThemeSwitch from "@/components/common/ThemeSwitch";
import Button from "@/components/ui/Button";
import { uploadsBaseUrl } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { useUI } from "@/hooks/useUI";
import { formatRole, resolveProfileImageSrc } from "@/utils/helpers";

const publicLinks = [
  { to: "/", key: "home" },
  { to: "/login", key: "login" },
  { to: "/register", key: "register" },
];

const patientLinks = [
  { to: "/", key: "home" },
  { to: "/home", label: "Dashboard" },
  { to: "/patient/profile", label: "Profile" },
  { to: "/patient/messages", label: "Messages" },
  { to: "/patient/analysis/upload", label: "Upload Analysis" },
  { to: "/patient/analysis/history", label: "Analysis History" },
  { to: "/patient/appointments", label: "Appointments" },
];

const doctorLinks = [
  { to: "/", key: "home" },
  { to: "/home", label: "Dashboard" },
  { to: "/doctor/messages", label: "Messages" },
];

const adminLinks = [
  { to: "/", key: "home" },
  { to: "/home", label: "Dashboard" },
  { to: "/admin/messages", label: "Messages" },
];

function SimpleLayout() {
  const { user, isAuthenticated, logout } = useAuth();
  const { t, toggleTheme, toggleLanguage, theme, language } = useUI();
  const links = !isAuthenticated
    ? publicLinks
    : user?.role === "patient"
      ? patientLinks
      : user?.role === "doctor"
        ? doctorLinks
        : adminLinks;

  const accountImage = resolveProfileImageSrc(uploadsBaseUrl, user?.profileImage, user?.role);
  const initials = (user?.name || "U")
    .split(" ")
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen">
      <header className="border-b border-white bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="page-shell flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <NavLink to="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-400 text-sm font-semibold text-slate-950">
              NH
            </div>
            <div>
              <p className="text-sm font-semibold text-[#0f172a] dark:text-white">{t.brand.name}</p>
              <p className="text-xs text-[#64748b] dark:text-slate-400">{t.brand.tagline}</p>
            </div>
          </NavLink>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
            <nav className="flex flex-wrap gap-1">
              {links.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`}
                >
                  {link.label || t.nav[link.key]}
                </NavLink>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              {!isAuthenticated ? (
                <>
                  <button
                    type="button"
                    onClick={toggleLanguage}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                    title={t.nav.language}
                  >
                    <span className="text-sm font-semibold">{language === "en" ? "AR" : "EN"}</span>
                  </button>
                  <ThemeSwitch checked={theme === "dark"} onChange={toggleTheme} label={t.nav.theme} />
                </>
              ) : (
                <ThemeSwitch checked={theme === "dark"} onChange={toggleTheme} label={t.nav.theme} />
              )}
            </div>

            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-3 rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-right text-sm dark:border-slate-700 dark:bg-slate-800">
                  <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-emerald-100 text-sm font-semibold text-emerald-800 dark:bg-slate-700 dark:text-white">
                    {accountImage ? (
                      <img src={accountImage} alt={user?.name || "Account"} className="h-full w-full object-cover" />
                    ) : (
                      initials
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-[#0f172a] dark:text-white">{user?.name}</p>
                    <p className="text-xs uppercase tracking-[0.18em] text-[#475569] dark:text-slate-300">
                      {formatRole(user?.role)}
                    </p>
                  </div>
                </div>
                <Button variant="secondary" onClick={logout} className="dark:border-slate-600 dark:bg-slate-800 dark:text-white">
                  {t.nav.logout}
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <main className="page-shell pb-10">
        <Outlet />
      </main>
    </div>
  );
}

export default SimpleLayout;
