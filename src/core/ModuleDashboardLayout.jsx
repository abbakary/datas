/**
 * CORE — ModuleDashboardLayout
 * ─────────────────────────────────────────────────────────────────────────────
 * Generic dashboard shell. Reads roleNavItems / roleGroups / roleAccents /
 * roleTitles from whichever module is active (resolved via the URL path).
 *
 * Each module registers its own sidebar config in its index.js.
 * This component never needs to be edited when adding a new module.
 */

import { useState, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import {
  LayoutDashboard, Menu, X, LogOut, Bell, Search, ChevronRight, User, Sun, Moon,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { useThemeColors } from "../utils/useThemeColors";
import logo from "../assets/logo.png";
import { authService } from "../utils/apiService";
import modules from "../modules/registry";

const USER_KEY = "dali-user";

/* Resolve which module owns the current path */
function resolveModule(pathname) {
  const byBase = modules.find(
    (mod) => mod.basePath && mod.basePath !== "/" && pathname.startsWith(mod.basePath)
  );
  if (byBase) return byBase;

  const roleMatch = pathname.match(/^\/dashboard\/([^/]+)/);
  if (!roleMatch) return modules[0];
  const role = roleMatch[1];
  return (
    modules.find((mod) =>
      mod.roleNavItems && Object.keys(mod.roleNavItems).includes(role)
    ) || modules[0]
  );
}

export default function ModuleDashboardLayout({ children, role: propRole, variant }) {
  const [sidebarOpen,   setSidebarOpen]   = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [user,          setUser]          = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY) || "null");
    } catch { return null; }
  });

  const navigate     = useNavigate();
  const location     = useLocation();
  const themeColors  = useThemeColors();
  const { isDarkMode, toggleTheme } = useTheme();

  const activeModuleEarly = resolveModule(location.pathname);
  const role =
    activeModuleEarly.dashboardRole ||
    propRole ||
    user?.role ||
    "viewer";

  const activeModule = activeModuleEarly;
  const { roleNavItems, roleGroups, roleAccents, roleTitles, basePath } = activeModule;
  const homePath = basePath || `/dashboard/${role}`;
  const shellBg = themeColors.isDarkMode ? "#0D1117" : "#F4F6FA";
  const headerBg = themeColors.isDarkMode ? "rgba(13,17,23,0.92)" : "rgba(244,246,250,0.92)";
  const headerText = themeColors.isDarkMode ? "#F1F5F9" : "#0F172A";
  const headerMuted = themeColors.isDarkMode ? "rgba(148,163,184,0.7)" : "rgba(100,116,139,0.8)";

  useEffect(() => {
    authService.me()
      .then((res) => {
        const u = res.data?.data || res.data;
        if (u) { setUser(u); localStorage.setItem(USER_KEY, JSON.stringify(u)); }
      })
      .catch(() => {});
  }, []);

  const navItems = (roleNavItems  || {})[role] || [];
  const groups   = (roleGroups    || {})[role] || [{ heading: "Menu", items: navItems.map((_, i) => i) }];
  const accent   = (roleAccents   || {})[role] || { accent: "#61C5C3", dim: "rgba(97,197,195,0.15)", badge: "#1D9E75" };
  const title    = (roleTitles    || {})[role] || "Dashboard";

  const displayName = user?.full_name || user?.name || "User";
  const initials = displayName !== "User"
    ? displayName.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : role[0].toUpperCase();

  const pathSegment = location.pathname.split("/").pop();
  const pageName = pathSegment
    ? pathSegment.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")
    : "Overview";

  return (
    <div style={{
      minHeight: "100vh",
      backgroundColor: themeColors.isDarkMode ? "#0D1117" : "#F4F6FA",
      color: themeColors.text,
      fontFamily: "'DM Sans', 'Inter', system-ui, sans-serif",
      transition: "background 0.3s ease",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        .dd-nav-link {
          display: flex; align-items: center; gap: 12px; padding: 10px 14px;
          border-radius: 10px; font-size: 13.5px; font-weight: 500;
          text-decoration: none; color: rgba(203,213,225,0.75);
          transition: background 0.18s ease, color 0.18s ease, transform 0.18s ease;
          position: relative; letter-spacing: 0.01em;
        }
        .dd-nav-link:hover { background: rgba(255,255,255,0.06); color: #e2e8f0; transform: translateX(-2px); }
        .dd-nav-link.active { background: ${accent.dim}; color: ${accent.accent}; font-weight: 600; }
        .dd-nav-link.active .dd-icon-wrap { background: ${accent.dim}; border-color: ${accent.accent}40; }
        .dd-icon-wrap {
          width: 34px; height: 34px; border-radius: 8px; display: flex;
          align-items: center; justify-content: center;
          background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08);
          flex-shrink: 0; transition: background 0.18s ease, border-color 0.18s ease;
        }
        .dd-nav-link:hover .dd-icon-wrap { background: rgba(255,255,255,0.1); }
        .dd-group-heading {
          font-size: 10px; font-weight: 700; letter-spacing: 0.12em;
          text-transform: uppercase; color: rgba(148,163,184,0.5);
          padding: 16px 14px 6px; user-select: none;
        }
        .dd-search-input {
          background: transparent; border: none; outline: none;
          font-size: 13.5px; font-family: inherit; width: 140px;
          transition: width 0.2s ease; color: inherit;
        }
        .dd-search-input::placeholder { color: rgba(148,163,184,0.5); }
        .dd-search-input:focus { width: 200px; }
        .dd-btn-icon {
          background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.1);
          color: rgba(203,213,225,0.8); cursor: pointer; padding: 9px;
          border-radius: 10px; display: flex; align-items: center;
          justify-content: center; transition: background 0.18s ease, border-color 0.18s ease;
        }
        .dd-btn-icon:hover { background: rgba(255,255,255,0.12); border-color: rgba(255,255,255,0.18); color: #e2e8f0; }
        @media (min-width: 1024px) {
          .dd-sidebar   { transform: translateX(0) !important; }
          .dd-main      { margin-right: 300px !important; }
          .dd-hamburger { display: none !important; }
        }
      `}</style>

      {sidebarOpen && (
        <div onClick={() => setSidebarOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 40, background: "rgba(0,0,0,0.55)", backdropFilter: "blur(3px)" }} />
      )}

      {/* ── Sidebar ── */}
      <aside className="dd-sidebar" style={{
        position: "fixed", top: 0, right: 0, zIndex: 50, height: "100%", width: 300,
        background: "linear-gradient(180deg, #131C2E 0%, #0D1117 100%)",
        borderLeft: "1px solid rgba(255,255,255,0.06)",
        transform: sidebarOpen ? "translateX(0)" : "translateX(100%)",
        transition: "transform 0.35s cubic-bezier(0.4,0,0.2,1)",
        display: "flex", flexDirection: "column",
        boxShadow: "-20px 0 60px rgba(0,0,0,0.4)",
      }}>
        {/* Sidebar header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 68, padding: "0 22px", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          <Link to="/" style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: 10 }}>
            <img src={logo} alt="Logo" style={{ height: 32, width: "auto", objectFit: "contain" }} />
          </Link>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: accent.accent, background: accent.dim, padding: "4px 10px", borderRadius: 6, border: `1px solid ${accent.accent}30` }}>
              {role}
            </span>
            <button onClick={() => setSidebarOpen(false)} className="dd-btn-icon"><X size={16} /></button>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, overflowY: "auto", padding: "8px 12px 12px", scrollbarWidth: "none" }}>
          {groups.map((group) => (
            <div key={group.heading}>
              <div className="dd-group-heading">{group.heading}</div>
              {group.items.map((idx) => {
                const item = navItems[idx];
                if (!item) return null;
                const isActive =
                  location.pathname === item.href ||
                  (item.href !== "/controlplane" && location.pathname.startsWith(item.href + "/"));
                const Icon = item.icon;
                return (
                  <Link key={item.href} to={item.href} onClick={() => setSidebarOpen(false)} className={`dd-nav-link${isActive ? " active" : ""}`}>
                    <span className="dd-icon-wrap">
                      <Icon size={16} strokeWidth={2} color={isActive ? accent.accent : "currentColor"} />
                    </span>
                    <span style={{ flex: 1 }}>{item.label}</span>
                    {isActive && <ChevronRight size={14} color={accent.accent} />}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Sidebar footer */}
        <div style={{ padding: "14px 14px 18px", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, marginBottom: 10 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: accent.dim, border: `2px solid ${accent.accent}50`, color: accent.accent, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 15, flexShrink: 0 }}>
              {initials}
            </div>
            <div style={{ flex: 1, overflow: "hidden", minWidth: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: "#e2e8f0", whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden" }}>{displayName}</div>
              <div style={{ fontSize: 11.5, color: "rgba(148,163,184,0.7)", whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden", marginTop: 2 }}>{user?.email || `${role}@app.com`}</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={() => { setSidebarOpen(false); navigate("/profile"); }} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 7, padding: "9px 0", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, cursor: "pointer", fontSize: 13, color: "rgba(203,213,225,0.85)", fontWeight: 500, fontFamily: "inherit" }}>
              <User size={14} /> Profile
            </button>
            <button onClick={() => navigate("/logout")} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 7, padding: "9px 0", background: "rgba(226,29,72,0.08)", border: "1px solid rgba(226,29,72,0.2)", borderRadius: 10, cursor: "pointer", fontSize: 13, color: "#f87171", fontWeight: 500, fontFamily: "inherit" }}>
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="dd-main" style={{ transition: "margin 0.35s ease" }}>
        <header style={{
          position: "sticky", top: 0, zIndex: 30,
          background: headerBg,
          backdropFilter: "blur(16px)",
          borderBottom: `1px solid ${themeColors.isDarkMode ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.07)"}`,
        }}>
          <div style={{ display: "flex", height: 68, alignItems: "center", justifyContent: "space-between", padding: "0 32px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <button className="dd-hamburger dd-btn-icon" onClick={() => setSidebarOpen(true)}><Menu size={20} /></button>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: accent.accent, marginBottom: 1 }}>{role} Portal</div>
                <h1 style={{ fontSize: 19, fontWeight: 700, margin: 0, color: headerText, letterSpacing: "-0.02em" }}>{title}</h1>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{
                display: "flex", alignItems: "center", gap: 9, padding: "9px 14px",
                background: themeColors.isDarkMode ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)",
                border: `1px solid ${searchFocused ? accent.accent + "60" : themeColors.isDarkMode ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.1)"}`,
                borderRadius: 10, transition: "border-color 0.2s ease",
                boxShadow: searchFocused ? `0 0 0 3px ${accent.accent}18` : "none",
              }}>
                <Search size={15} color={themeColors.isDarkMode ? "rgba(148,163,184,0.6)" : "rgba(100,116,139,0.7)"} />
                <input className="dd-search-input" placeholder="Search..." style={{ color: themeColors.isDarkMode ? "#CBD5E1" : "#334155" }} onFocus={() => setSearchFocused(true)} onBlur={() => setSearchFocused(false)} />
              </div>
              <button
                type="button"
                className="dd-btn-icon"
                onClick={toggleTheme}
                title={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
                style={{
                  color: isDarkMode ? "#fbbf24" : "#d97706",
                  background: themeColors.isDarkMode ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)",
                  border: `1px solid ${themeColors.isDarkMode ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.09)"}`,
                }}
              >
                {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
              </button>
              <button type="button" className="dd-btn-icon" style={{ color: themeColors.isDarkMode ? "rgba(203,213,225,0.7)" : "rgba(51,65,85,0.8)", background: themeColors.isDarkMode ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)", border: `1px solid ${themeColors.isDarkMode ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.09)"}`, position: "relative" }}>
                <Bell size={18} />
                <span style={{ position: "absolute", top: 8, right: 8, width: 7, height: 7, borderRadius: "50%", background: accent.accent, border: `2px solid ${themeColors.isDarkMode ? "#0D1117" : "#F4F6FA"}` }} />
              </button>
              <div onClick={() => navigate("/profile")} style={{ width: 38, height: 38, borderRadius: 10, background: accent.dim, border: `2px solid ${accent.accent}50`, color: accent.accent, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 13, cursor: "pointer", flexShrink: 0 }}>
                {initials}
              </div>
            </div>
          </div>

          {/* Breadcrumb */}
          <div style={{ height: 40, display: "flex", alignItems: "center", padding: "0 32px", borderTop: `1px solid ${themeColors.isDarkMode ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.05)"}`, background: themeColors.isDarkMode ? "rgba(255,255,255,0.015)" : "rgba(0,0,0,0.015)", gap: 8 }}>
            <Link to={homePath} style={{ fontSize: 12.5, fontWeight: 500, color: headerMuted, textDecoration: "none", display: "flex", alignItems: "center", gap: 5 }}>
              <LayoutDashboard size={12} /> Dashboard
            </Link>
            <ChevronRight size={12} color="rgba(148,163,184,0.4)" />
            <span style={{ fontSize: 12.5, fontWeight: 500, color: headerMuted, textTransform: "capitalize" }}>{role}</span>
            <ChevronRight size={12} color="rgba(148,163,184,0.4)" />
            <span style={{ fontSize: 12.5, fontWeight: 600, color: accent.accent }}>{pageName}</span>
          </div>
        </header>

        <main style={{ padding: "36px 40px", maxWidth: activeModule.id === "controlplane" ? "none" : 1600, margin: "0 auto", width: "100%", boxSizing: "border-box", backgroundColor: shellBg, minHeight: "calc(100vh - 108px)", transition: "background 0.3s ease" }}>
          {children}
        </main>
      </div>
    </div>
  );
}
