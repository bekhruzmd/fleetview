import { NavLink } from "react-router-dom";
import { LayoutDashboard, Truck, Fuel } from "lucide-react";
import type { ReactNode } from "react";

const navItems = [
  { to: "/overview", label: "Fleet Overview", icon: LayoutDashboard },
  { to: "/fuel", label: "Fuel Intelligence", icon: Fuel },
];

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="w-56 bg-fleet-sidebar flex-shrink-0 flex flex-col">
        <div className="px-5 py-6 border-b border-slate-700/50">
          <div className="flex items-center gap-2.5">
            <Truck className="text-emerald-400" size={22} />
            <span className="text-white font-bold text-lg tracking-tight">
              FleetView
            </span>
          </div>
          <p className="text-slate-400 text-xs mt-1">60-truck logistics</p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-emerald-600/20 text-emerald-400"
                    : "text-slate-400 hover:bg-fleet-sidebar-hover hover:text-white"
                }`
              }
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="px-5 py-4 border-t border-slate-700/50">
          <p className="text-slate-500 text-xs">
            {new Date().toLocaleDateString("en-US", {
              weekday: "short",
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto bg-slate-50">
        {children}
      </main>
    </div>
  );
}
