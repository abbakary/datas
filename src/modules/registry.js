/**
 * MODULE REGISTRY
 * ───────────────────────────────────────────────────────────────────────────
 * To add a new app/account, create src/modules/<name>/index.js that exports
 * the shape below, then add one entry here.
 *
 * Each module must export:
 *   {
 *     id:          string          — unique key, used in URL prefix
 *     label:       string          — shown in public NavBar
 *     icon:        LucideIcon      — icon shown in NavBar
 *     navColor:    { light, dark } — icon tint colours
 *     basePath:    string          — public entry path  e.g. "/datasets"
 *     apiBase:     string          — VITE env var name  e.g. "VITE_API_BASE"
 *     publicRoutes: RouteObject[]  — react-router routes (no auth needed)
 *     dashboardRoutes: RouteObject[] — react-router routes under /dashboard
 *     navLinks:    NavLink[]       — public header links for this module
 *     roleNavItems: Record<role, NavItem[]>  — sidebar items per role
 *     roleGroups:  Record<role, Group[]>     — sidebar groupings per role
 *     roleAccents: Record<role, Accent>      — sidebar colour per role
 *     roleTitles:  Record<role, string>      — dashboard title per role
 *   }
 */

import publicModule from "./public/index.js";
import operator from "./operator/index.js";
// import newapp from "./newapp/index.js";   ← step 1 of 3 to add a new module

const modules = [
  publicModule,
  operator,
  // newapp,                                 ← step 2 of 3
];

export default modules;
