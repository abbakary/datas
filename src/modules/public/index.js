/**
 * DALIDATA MODULE
 * ─────────────────────────────────────────────────────────────────────────────
 * Self-contained module definition for the Dali Data marketplace app.
 * Follows the shape expected by src/modules/registry.js
 */

import {
  Database,
  FolderOpen,
  Wallet,
  BarChart3,
  Globe,
  LayoutDashboard,
  Users,
  DollarSign,
  Settings,
  FileCheck,
  ListChecks,
  Package,
  Eye,
  Bookmark,
  History,
  FileText,
  Send,
  CreditCard,
  TrendingUp,
  Building2,
  Zap,
  ShoppingCart,
  Heart,
  Map,
  PenTool,
} from "lucide-react";

/* SparkleIcon is a lazy wrapper so this .js file stays JSX-free */
const SparkleIcon = (props) => {
  const el = document.createElement("span");
  el.textContent = "✨";
  return el; // placeholder — ModuleNavBar renders the real MUI icon
};

/* ── Public nav links shown in the shared NavBar ─────────────────────────── */
export const navLinks = [
  { label: "Dataset", path: "/datasets", icon: Database },
  { label: "Project", path: "/public/project", icon: FolderOpen },
  { label: "Funds", path: "/public/funds", icon: Wallet },
  { label: "Trade", path: "/public/trade", icon: Globe },
  { label: "Reports", path: "/public/reports", icon: BarChart3 },
  { label: "Imap", path: "/public/imap", icon: Map },
  {
    label: "Order Data",
    path: null, // null = opens modal instead of navigating
    modal: "orderData", // key passed to NavBar modal handler — NavBar renders the real icon
    icon: SparkleIcon,
  },
];

export const navIconColors = {
  Dataset: { light: "#2563eb", dark: "#60a5fa" },
  Project: { light: "#0ea5e9", dark: "#38bdf8" },
  Funds: { light: "#16a34a", dark: "#4ade80" },
  Trade: { light: "#0f766e", dark: "#2dd4bf" },
  Reports: { light: "#7c3aed", dark: "#a78bfa" },
  Imap: { light: "#0369a1", dark: "#38bdf8" },
  "Order Data": { light: "#ca8a04", dark: "#facc15" },
};

/* ── Dashboard sidebar config per role ───────────────────────────────────── */
export const roleNavItems = {
  admin: [
    { label: "Overview", href: "/dashboard/admin", icon: LayoutDashboard },
    { label: "User Management", href: "/dashboard/admin/users", icon: Users },
    {
      label: "Organizations",
      href: "/dashboard/admin/organizations",
      icon: Building2,
    },
    { label: "Datasets", href: "/dashboard/admin/datasets", icon: Database },
    {
      label: "Advertisements",
      href: "/dashboard/admin/advertisements",
      icon: Zap,
    },
    { label: "Record Requests", href: "/dashboard/admin/requests", icon: Send },
    { label: "Trades", href: "/dashboard/admin/trades", icon: CreditCard },
    { label: "Fund Requests", href: "/dashboard/admin/funds", icon: Wallet },
    { label: "Reports", href: "/dashboard/admin/reports", icon: FileText },
    {
      label: "Project Requests",
      href: "/dashboard/admin/projects",
      icon: Globe,
    },
    {
      label: "Finance Control",
      href: "/dashboard/admin/finance",
      icon: CreditCard,
    },
    { label: "Revenue", href: "/dashboard/admin/revenue", icon: DollarSign },
    { label: "Settings", href: "/dashboard/admin/settings", icon: Settings },
  ],
  editor: [
    { label: "Overview", href: "/dashboard/editor", icon: LayoutDashboard },
    {
      label: "Editorial Workspace",
      href: "/dashboard/editor/workspace",
      icon: PenTool,
    },
    {
      label: "Review Queue",
      href: "/dashboard/editor/reviews",
      icon: FileCheck,
    },
    {
      label: "Approvals",
      href: "/dashboard/editor/approvals",
      icon: ListChecks,
    },
    { label: "Moderation", href: "/dashboard/editor/moderation", icon: Eye },
    {
      label: "Record Requests",
      href: "/dashboard/editor/requests",
      icon: Send,
    },
    { label: "Trades", href: "/dashboard/editor/trades", icon: CreditCard },
    { label: "Fund Requests", href: "/dashboard/editor/funds", icon: Wallet },
    {
      label: "Analysis Reports",
      href: "/dashboard/editor/reports",
      icon: FileText,
    },
    {
      label: "Project Requests",
      href: "/dashboard/editor/projects",
      icon: Globe,
    },
    {
      label: "Revenue Analytics",
      href: "/dashboard/editor/analytics",
      icon: TrendingUp,
    },
    { label: "Settings", href: "/dashboard/editor/settings", icon: Settings },
  ],
  seller: [
    { label: "Overview", href: "/dashboard/seller", icon: LayoutDashboard },
    {
      label: "Add Listing",
      href: "/dashboard/seller/add-listing",
      icon: FileCheck,
    },
    { label: "My Listings", href: "/dashboard/seller/listings", icon: Package },
    {
      label: "Orders & Sales",
      href: "/dashboard/seller/pending",
      icon: FileCheck,
    },
    {
      label: "Sales Analytics",
      href: "/dashboard/seller/analytics",
      icon: BarChart3,
    },
    { label: "Inventory", href: "/dashboard/seller/inventory", icon: Database },
    { label: "Advertisements", href: "/dashboard/seller/ads", icon: Zap },
    { label: "Transactions", href: "/dashboard/seller/finance", icon: Wallet },
    {
      label: "Opportunities",
      href: "/dashboard/seller/bids",
      icon: TrendingUp,
    },
    { label: "Customer Chats", href: "/dashboard/seller/chats", icon: Users },
  ],
  buyer: [
    { label: "Overview", href: "/dashboard/buyer", icon: LayoutDashboard },
    {
      label: "My Orders",
      href: "/dashboard/buyer/purchases",
      icon: ShoppingCart,
    },
    { label: "Custom Requests", href: "/dashboard/buyer/requests", icon: Send },
    { label: "Transactions", href: "/dashboard/buyer/finance", icon: Wallet },
    { label: "Wishlist", href: "/dashboard/buyer/wishlist", icon: Heart },
    {
      label: "Recommendations",
      href: "/dashboard/buyer/recommendations",
      icon: ListChecks,
    },
    {
      label: "Budget Tracker",
      href: "/dashboard/buyer/budget",
      icon: DollarSign,
    },
  ],
  viewer: [
    { label: "Overview", href: "/dashboard/viewer", icon: LayoutDashboard },
    {
      label: "Browse Datasets",
      href: "/dashboard/viewer/browse",
      icon: Database,
    },
    {
      label: "Recommended",
      href: "/dashboard/viewer/bookmarks",
      icon: Bookmark,
    },
    { label: "View History", href: "/dashboard/viewer/history", icon: History },
    { label: "Reports", href: "/dashboard/viewer/reports", icon: FileText },
  ],
};

export const roleGroups = {
  admin: [
    { heading: "Platform", items: [0, 1, 2, 3, 4] },
    { heading: "Operations", items: [5, 6, 7, 8, 9] },
    { heading: "Finance", items: [10, 11, 12] },
  ],
  editor: [
    { heading: "Content", items: [0, 1, 2, 3, 4] },
    { heading: "Workflow", items: [5, 6, 7, 8, 9] },
    { heading: "Insights", items: [10, 11] },
  ],
  seller: [
    { heading: "Listings", items: [0, 1, 2] },
    { heading: "Sales", items: [3, 4, 5] },
    { heading: "Growth", items: [6, 7, 8, 9] },
  ],
  buyer: [
    { heading: "Shopping", items: [0, 1, 2] },
    { heading: "Finance", items: [3] },
    { heading: "Discover", items: [4, 5, 6] },
  ],
  viewer: [
    { heading: "Browse", items: [0, 1] },
    { heading: "Library", items: [2, 3, 4] },
  ],
};

export const roleAccents = {
  admin: { accent: "#5DCAA5", dim: "rgba(93,202,165,0.15)", badge: "#1D9E75" },
  editor: {
    accent: "#7F77DD",
    dim: "rgba(127,119,221,0.15)",
    badge: "#534AB7",
  },
  seller: { accent: "#EF9F27", dim: "rgba(239,159,39,0.15)", badge: "#BA7517" },
  buyer: { accent: "#85B7EB", dim: "rgba(133,183,235,0.15)", badge: "#185FA5" },
  viewer: {
    accent: "#ED93B1",
    dim: "rgba(237,147,177,0.15)",
    badge: "#993556",
  },
};

export const roleTitles = {
  admin: "Admin Dashboard",
  editor: "Editor Dashboard",
  seller: "Seller Dashboard",
  buyer: "Buyer Dashboard",
  viewer: "Viewer Dashboard",
};

/* ── Role → dashboard path (used by NavBar user menu) ────────────────────── */
export const roleDashboardPaths = {
  admin: "/dashboard/admin",
  editor: "/dashboard/editor",
  seller: "/dashboard/seller",
  buyer: "/dashboard/buyer",
  viewer: "/dashboard/viewer",
};

/* ── Routes are defined in routes.jsx to keep this file lean ─────────────── */
import _routes from "./routes.jsx";
export const routes = _routes;

/* ── Module descriptor (consumed by registry) ────────────────────────────── */
const publicModule = {
  id: "public",
  label: "Dali Data",
  basePath: "/datasets",
  apiBase: "VITE_API_BASE", // env var name
  navLinks,
  navIconColors,
  roleNavItems,
  roleGroups,
  roleAccents,
  roleTitles,
  roleDashboardPaths,
  routes: _routes, // ← consumed by App.jsx
};

export default publicModule;
