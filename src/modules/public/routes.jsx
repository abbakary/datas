import { Navigate } from "react-router-dom";

/* -- Public pages ----------------------------------------------------------- */
import DatasetsPage           from "../../pages/public/dataset/DatasetsPage.jsx";
import DatasetInfo            from "../../pages/public/dataset/DatasetInfo.jsx";
import TradePage              from "../../pages/public/trade/TradePage.jsx";
import TradeInfo              from "../../pages/public/trade/TradeInfo.jsx";
import RequestPage            from "../../pages/public/request/RequestPage.jsx";
import OrderAnyData           from "../../pages/public/request/OrderAnyData.jsx";
import SubscriptionPage       from "../../pages/public/subscription/SubscriptionPage.jsx";
import ProjectPage            from "../../pages/public/project/ProjectPage.jsx";
import ProjectInfo            from "../../pages/public/project/ProjectInfo.jsx";
import FundsPage              from "../../pages/public/funds/FundsPage.jsx";
import FundInfo               from "../../pages/public/funds/FundInfo.jsx";
import ReportPage             from "../../pages/public/reports/ReportsPage.jsx";
import ReportInfo             from "../../pages/public/reports/ReportInfo.jsx";
import ImapPage                 from "../../pages/public/Imap/ImapPage.jsx";
import ImapInfo                 from "../../pages/public/Imap/ImapInfo.jsx";

import adminRoutes from "../admin/routes.jsx";
import buyerRoutes from "../buyer/routes.jsx";
import sellerRoutes from "../seller/routes.jsx";
import editorRoutes from "../editor/routes.jsx";
import viewerRoutes from "../viewer/routes.jsx";

const publicRoutes = [
  { path: "/datasets",                          element: <DatasetsPage /> },
  { path: "/datasets/:id",                      element: <DatasetInfo /> },
  { path: "/public/trade",                      element: <TradePage /> },
  { path: "/public/trade/:id",                  element: <TradeInfo /> },
  { path: "/public/subscription",               element: <SubscriptionPage /> },
  { path: "/public/budget",                     element: <Navigate to="/public/subscription" replace /> },
  { path: "/public/project",                    element: <ProjectPage /> },
  { path: "/public/project/:id",                element: <ProjectInfo /> },
  { path: "/public/funds",                      element: <FundsPage /> },
  { path: "/public/funds/:id",                  element: <FundInfo /> },
  { path: "/public/reports",                    element: <ReportPage /> },
  { path: "/public/reports/:id",                element: <ReportInfo /> },
  { path: "/public/imap",                       element: <ImapPage /> },
  { path: "/public/imap/:category/:id",        element: <ImapInfo /> },
  { path: "/public/request",                    element: <RequestPage /> },
  { path: "/public/request/order-any-data",     element: <OrderAnyData /> },
];

const routes = [
  ...publicRoutes,
  ...buyerRoutes,
  ...sellerRoutes,
  ...editorRoutes,
  ...adminRoutes,
  ...viewerRoutes,
];

export default routes;
