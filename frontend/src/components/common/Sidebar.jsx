import { Link, NavLink } from "react-router-dom";

function Sidebar({ items, onNavigate }) {
  return (
    <aside className="surface-card h-fit w-full p-4 lg:sticky lg:top-6">
      <div className="mb-4 border-b border-slate-100 pb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-700">
          Workspace
        </p>
        <Link to="/" className="mt-2 inline-flex text-xl font-semibold text-ink transition hover:text-emerald-700">
          NailAI Health
        </Link>
      </div>

      <nav className="flex flex-col gap-1">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `nav-link ${isActive ? "nav-link-active" : ""}`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}

export default Sidebar;
