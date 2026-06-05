import EditorDashboard from "../../pages/dashboard/EditorDashboard";
import EditorialWorkspace from "../../pages/editorial/EditorialWorkspace";
import ReviewsPage from "../../pages/dashboard/editor/ReviewsPage";
import ApprovalsPage from "../../pages/dashboard/editor/ApprovalsPage";
import ModerationPage from "../../pages/dashboard/editor/ModerationPage";
import TradeRequestsPage from "../../pages/dashboard/editor/TradeRequestsPage";
import NewTradeRequestPage from "../../pages/dashboard/editor/NewTradeRequestPage";
import EditTradeRequestPage from "../../pages/dashboard/editor/EditTradeRequestPage";
import EditorTradeHubPage from "../../pages/dashboard/editor/EditorTradeHubPage";
import EditorTradeListingEditorPage from "../../pages/dashboard/editor/EditorTradeListingEditorPage";
import FundRequestsPage from "../../pages/dashboard/editor/FundRequestsPage";
import NewFundRequestPage from "../../pages/dashboard/editor/NewFundRequestPage";
import EditFundRequestPage from "../../pages/dashboard/editor/EditFundRequestPage";
import EditorReportsExtensions from "../../pages/dashboard/editor/EditorReportsExtensions";
import NewReportRequestPage from "../../pages/dashboard/editor/NewReportRequestPage";
import EditReportRequestPage from "../../pages/dashboard/editor/EditReportRequestPage";
import EditorProjectAnalysisDetailPage from "../../pages/dashboard/editor/EditorProjectAnalysisDetailPage";
import ProjectRequestsPage from "../../pages/dashboard/editor/ProjectRequestsPage";
import NewProjectRequestPage from "../../pages/dashboard/editor/NewProjectRequestPage";
import EditProjectRequestPage from "../../pages/dashboard/editor/EditProjectRequestPage";
import RevenueAnalyticsPage from "../../pages/dashboard/editor/RevenueAnalyticsPage";
import SettingsPage from "../../pages/dashboard/components/SettingsPage";

const routes = [
  { path: "/dashboard/editor", element: <EditorDashboard /> },
  { path: "/dashboard/editor/workspace", element: <EditorialWorkspace /> },
  { path: "/dashboard/editor/reviews", element: <ReviewsPage /> },
  { path: "/dashboard/editor/approvals", element: <ApprovalsPage /> },
  { path: "/dashboard/editor/moderation", element: <ModerationPage /> },
  { path: "/dashboard/editor/requests", element: <ApprovalsPage /> },
  { path: "/dashboard/editor/trades", element: <EditorTradeHubPage /> },
  { path: "/dashboard/editor/trades/new", element: <NewTradeRequestPage /> },
  { path: "/dashboard/editor/trades/:id/edit", element: <EditTradeRequestPage /> },
  { path: "/dashboard/editor/trades/catalog/new", element: <EditorTradeListingEditorPage /> },
  { path: "/dashboard/editor/trades/catalog/:id", element: <EditorTradeListingEditorPage /> },
  { path: "/dashboard/editor/trades/requests", element: <TradeRequestsPage /> },
  { path: "/dashboard/editor/funds", element: <FundRequestsPage /> },
  { path: "/dashboard/editor/funds/new", element: <NewFundRequestPage /> },
  { path: "/dashboard/editor/funds/:id/edit", element: <EditFundRequestPage /> },
  { path: "/dashboard/editor/reports", element: <EditorReportsExtensions /> },
  { path: "/dashboard/editor/reports/new", element: <NewReportRequestPage /> },
  { path: "/dashboard/editor/reports/:id/edit", element: <EditReportRequestPage /> },
  { path: "/dashboard/editor/reports/:id", element: <EditorProjectAnalysisDetailPage /> },
  { path: "/dashboard/editor/projects", element: <ProjectRequestsPage /> },
  { path: "/dashboard/editor/projects/new", element: <NewProjectRequestPage /> },
  { path: "/dashboard/editor/projects/:id/edit", element: <EditProjectRequestPage /> },
  { path: "/dashboard/editor/analytics", element: <RevenueAnalyticsPage /> },
  { path: "/dashboard/editor/settings", element: <SettingsPage role="editor" /> },
];

export default routes;
