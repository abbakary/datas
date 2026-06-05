/**
 * NEW MODULE TEMPLATE
 * ─────────────────────────────────────────────────────────────────────────────
 * Copy this folder to src/modules/<yourapp>/
 * Fill in the values below, then do ONE thing in registry.js:
 *
 *   import yourapp from "./yourapp/index.js";
 *   const modules = [ dalidata, yourapp ];   ← add here
 *
 * That's it. Your app's nav links appear in the public header,
 * your dashboard sidebar loads automatically, and all your routes are live.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { Globe } from "lucide-react";
import _routes from "./routes.jsx";

/* ── 1. Public nav links (appear in the shared top NavBar) ───────────────── */
export const navLinks = [
  { label: "Home",    path: "/yourapp",         icon: Globe },
  { label: "Explore", path: "/yourapp/explore", icon: Globe },
  // Add more links. Use `modal: "requestData"` to open a modal instead of navigating.
];

export const navIconColors = {
  Home:    { light: "#2563eb", dark: "#60a5fa" },
  Explore: { light: "#0ea5e9", dark: "#38bdf8" },
};

/* ── 2. Dashboard sidebar per role ───────────────────────────────────────── */
export const roleNavItems = {
  admin: [
    { label: "Overview", href: "/yourapp/dashboard/admin", icon: Globe },
    // ...
  ],
  user: [
    { label: "Overview", href: "/yourapp/dashboard/user", icon: Globe },
    // ...
  ],
};

export const roleGroups = {
  admin: [{ heading: "Main", items: [0] }],
  user:  [{ heading: "Main", items: [0] }],
};

export const roleAccents = {
  admin: { accent: "#5DCAA5", dim: "rgba(93,202,165,0.15)", badge: "#1D9E75" },
  user:  { accent: "#85B7EB", dim: "rgba(133,183,235,0.15)", badge: "#185FA5" },
};

export const roleTitles = {
  admin: "YourApp Admin",
  user:  "YourApp Dashboard",
};

export const roleDashboardPaths = {
  admin: "/yourapp/dashboard/admin",
  user:  "/yourapp/dashboard/user",
};

/* ── 3. Module descriptor ─────────────────────────────────────────────────── */
const yourapp = {
  id:    "yourapp",
  label: "Your App",
  basePath: "/yourapp",
  apiBase:  "VITE_YOURAPP_API_BASE",   // add this env var to .env
  navLinks,
  navIconColors,
  roleNavItems,
  roleGroups,
  roleAccents,
  roleTitles,
  roleDashboardPaths,
  routes: _routes,
};

export default yourapp;
