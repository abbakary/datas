import AdminDashboard         from "../../pages/dashboard/AdminDashboard";
import AdminUsersPage             from "../../pages/dashboard/admin/UsersPage";
import AdminAdvertisementsPage    from "../../pages/dashboard/admin/AdvertisementsPage";
import AdminDatasetsPage          from "../../pages/dashboard/admin/DatasetsPage";
import AdminRevenueReportsPage    from "../../pages/dashboard/admin/RevenueReportsPage";
import AdminRequestsPage          from "../../pages/dashboard/admin/RequestsPage";
import AdminReportsPage           from "../../pages/dashboard/admin/ReportsPage";
import AdminProjectsPage          from "../../pages/dashboard/admin/ProjectsPage";
import AdminProjectDetailPage     from "../../pages/dashboard/admin/AdminProjectDetailPage";
import AdminTradeRequestsPage     from "../../pages/dashboard/admin/TradeRequestsPage";
import AdminTradeDetailPage       from "../../pages/dashboard/admin/AdminTradeDetailPage";
import AdminFundRequestsPage      from "../../pages/dashboard/admin/FundRequestsPage";
import AdminFundDetailPage        from "../../pages/dashboard/admin/AdminFundDetailPage";
import AdminFinanceControlPage    from "../../pages/dashboard/admin/FinanceControlPage";
import AdminOrganizationsPage     from "../../pages/dashboard/admin/OrganizationsPage";
import AdminReportDetailPage      from "../../pages/dashboard/admin/AdminReportDetailPage";
import SettingsPage               from "../../pages/dashboard/components/SettingsPage";

const routes = [
  { path: "/dashboard/admin",                   element: <AdminDashboard /> },
  { path: "/dashboard/admin/users",             element: <AdminUsersPage /> },
  { path: "/dashboard/admin/advertisements",    element: <AdminAdvertisementsPage /> },
  { path: "/dashboard/admin/organizations",     element: <AdminOrganizationsPage role="admin" /> },
  { path: "/dashboard/admin/datasets",          element: <AdminDatasetsPage /> },
  { path: "/dashboard/admin/revenue",           element: <AdminRevenueReportsPage /> },
  { path: "/dashboard/admin/requests",          element: <AdminRequestsPage /> },
  { path: "/dashboard/admin/trades",            element: <AdminTradeRequestsPage role="admin" /> },
  { path: "/dashboard/admin/trades/:tradeId",   element: <AdminTradeDetailPage /> },
  { path: "/dashboard/admin/trades/:tradeId/edit", element: <AdminTradeDetailPage /> },
  { path: "/dashboard/admin/funds",             element: <AdminFundRequestsPage role="admin" /> },
  { path: "/dashboard/admin/funds/:fundId",     element: <AdminFundDetailPage /> },
  { path: "/dashboard/admin/funds/:fundId/edit",element: <AdminFundDetailPage /> },
  { path: "/dashboard/admin/finance",           element: <AdminFinanceControlPage role="admin" /> },
  { path: "/dashboard/admin/reports",           element: <AdminReportsPage /> },
  { path: "/dashboard/admin/reports/:reportId", element: <AdminReportDetailPage /> },
  { path: "/dashboard/admin/reports/:reportId/edit", element: <AdminReportDetailPage /> },
  { path: "/dashboard/admin/projects",          element: <AdminProjectsPage /> },
  { path: "/dashboard/admin/projects/:projectId",     element: <AdminProjectDetailPage /> },
  { path: "/dashboard/admin/projects/:projectId/edit",element: <AdminProjectDetailPage /> },
  { path: "/dashboard/admin/settings",          element: <SettingsPage role="admin" /> },
];

export default routes;
