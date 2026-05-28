import { NavLink } from "react-router-dom";
import { LayoutDashboard, Fuel, Truck } from "lucide-react";
import type { ReactNode } from "react";

const navItems = [
  { to: "/overview", label: "Overview", icon: LayoutDashboard },
  { to: "/fuel", label: "Fuel Intelligence", icon: Fuel },
];

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Sidebar */}
      <aside className="w-52 bg-sidebar flex-shrink-0 flex flex-col border-r border-white/5">
        {/* Logo */}
        <div className="px-5 py-5">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-emerald-500 rounded-lg flex items-center justify-center">
              <Truck size={14} className="text-white" strokeWidth={2.5} />
            </div>
            <span className="text-white font-bold text-base tracking-tight">FleetView</span>
          </div>
        </div>

        <div className="mx-4 h-px bg-white/10 mb-3" />

        {/* Nav */}
        <nav className="flex-1 px-3 space-y-0.5">
          <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-widest px-3 mb-2">
            Navigation
          </p>
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? "bg-white/10 text-white"
                    : "text-gray-400 hover:text-gray-200 hover:bg-white/5"
                }`
              }
            >
              <Icon size={15} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="px-5 py-4">
          <p className="text-gray-600 text-[11px]">
            {new Date().toLocaleDateString("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </p>
          <p className="text-gray-600 text-[11px] mt-0.5">60 vehicles registered</p>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
