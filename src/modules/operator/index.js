/**
 * CONTROL PLANE MODULE
 */
import {
  LayoutDashboard, Database, AlertTriangle, Brain,
  Newspaper, Radio, Cpu, MessageSquare, FileSearch,
} from "lucide-react";
import _routes from "./routes.jsx";

export const navLinks = [];
export const navIconColors = {};

export const roleNavItems = {
  operator: [
    { label: "Overview",              href: "/controlplane",                       icon: LayoutDashboard },
    { label: "Source Manager",        href: "/controlplane/sources",               icon: Database },
    { label: "Drift Inbox",           href: "/controlplane/drift",                 icon: AlertTriangle },
    { label: "Extracted Feed",        href: "/controlplane/extractions",           icon: Newspaper },
    // { label: "Intelligence Explorer", href: "/controlplane/intelligence",          icon: Brain },
    { label: "Intelligence Records",  href: "/controlplane/intelligence-records",  icon: FileSearch },
    { label: "Scraper Engine",        href: "/controlplane/scraper",               icon: Radio },
    { label: "AI Engine",             href: "/controlplane/ai",                    icon: Cpu },
    { label: "Groq AI",               href: "/controlplane/groq",                  icon: MessageSquare },
  ],
};

export const roleGroups = {
  operator: [
    { heading: "Monitoring",   items: [0] },
    { heading: "Operations",   items: [1, 2] },
    { heading: "Intelligence", items: [3, 4, 5] },
    { heading: "Engine",       items: [6, 7, 8] },
  ],
};

export const roleAccents = {
  operator: {
    accent: "#61C5C3",
    dim: "rgba(97,197,195,0.15)",
    badge: "#1D9E75",
  },
};

export const roleTitles = {
  operator: "DALIDATA Control Plane",
};

export const roleDashboardPaths = {
  operator: "/controlplane",
};

const controlplane = {
  id: "controlplane",
  label: "Control Plane",
  basePath: "/controlplane",
  apiBase: "VITE_CP_API_BASE",
  dashboardRole: "operator",
  navLinks,
  navIconColors,
  roleNavItems,
  roleGroups,
  roleAccents,
  roleTitles,
  roleDashboardPaths,
  routes: _routes,
};

export default controlplane;
