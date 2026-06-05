import BuyerDashboard         from "../../pages/dashboard/BuyerDashboard";
import BuyerPurchasesPage       from "../../pages/dashboard/buyer/PurchasesPage";
import BuyerWishlistPage        from "../../pages/dashboard/buyer/WishlistPage";
import BuyerRecommendationsPage from "../../pages/dashboard/buyer/RecommendationsPage";
import BuyerBudgetTrackerPage   from "../../pages/dashboard/buyer/BudgetTrackerPage";
import BuyerRequestsPage        from "../../pages/dashboard/buyer/RequestsPage";
import BuyerFinancePage         from "../../pages/dashboard/buyer/FinancePage";

const routes = [
  { path: "/dashboard/buyer",                   element: <BuyerDashboard /> },
  { path: "/dashboard/buyer/requests",          element: <BuyerRequestsPage /> },
  { path: "/dashboard/buyer/finance",           element: <BuyerFinancePage /> },
  { path: "/dashboard/buyer/purchases",         element: <BuyerPurchasesPage /> },
  { path: "/dashboard/buyer/wishlist",          element: <BuyerWishlistPage /> },
  { path: "/dashboard/buyer/recommendations",   element: <BuyerRecommendationsPage /> },
  { path: "/dashboard/buyer/budget",            element: <BuyerBudgetTrackerPage /> },
];

export default routes;
