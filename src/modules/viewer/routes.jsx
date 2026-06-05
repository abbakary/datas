import ViewerDashboard        from "../../pages/dashboard/ViewerDashboard";
import ViewerBookmarksPage    from "../../pages/dashboard/viewer/BookmarksPage";
import ViewerBrowsePage       from "../../pages/dashboard/viewer/BrowsePage";
import ViewerHistoryPage      from "../../pages/dashboard/viewer/HistoryPage";
import ViewerReportsPage      from "../../pages/dashboard/viewer/ReportsPage";

const routes = [
  { path: "/dashboard/viewer",                  element: <ViewerDashboard /> },
  { path: "/dashboard/viewer/bookmarks",        element: <ViewerBookmarksPage /> },
  { path: "/dashboard/viewer/browse",           element: <ViewerBrowsePage /> },
  { path: "/dashboard/viewer/history",          element: <ViewerHistoryPage /> },
  { path: "/dashboard/viewer/reports",          element: <ViewerReportsPage /> },
];

export default routes;
