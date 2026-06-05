import SellerDashboard        from "../../pages/dashboard/SellerDashboard";
import SellerListingsPage       from "../../pages/dashboard/seller/ListingsPage";
import SellerSalesPendingPage   from "../../pages/dashboard/seller/SalesPendingPage";
import SellerSalesAnalyticsPage from "../../pages/dashboard/seller/SalesAnalyticsPage";
import SellerInventoryPage      from "../../pages/dashboard/seller/InventoryPage";
import SellerAdvertisementsPage from "../../pages/dashboard/seller/AdvertisementsPage";
import SellerCustomerChatsPage  from "../../pages/dashboard/seller/CustomerChatsPage";
import SellerBidsPage           from "../../pages/dashboard/seller/BidsPage";
import SellerFinancePage        from "../../pages/dashboard/seller/FinancePage";
import AddListing               from "../../pages/dashboard/seller/AddListing.jsx";

const routes = [
  { path: "/dashboard/seller",                  element: <SellerDashboard /> },
  { path: "/dashboard/seller/bids",             element: <SellerBidsPage /> },
  { path: "/dashboard/seller/finance",          element: <SellerFinancePage /> },
  { path: "/dashboard/seller/listings",         element: <SellerListingsPage /> },
  { path: "/dashboard/seller/pending",          element: <SellerSalesPendingPage /> },
  { path: "/dashboard/seller/analytics",        element: <SellerSalesAnalyticsPage /> },
  { path: "/dashboard/seller/inventory",        element: <SellerInventoryPage /> },
  { path: "/dashboard/seller/ads",              element: <SellerAdvertisementsPage /> },
  { path: "/dashboard/seller/chats",            element: <SellerCustomerChatsPage /> },
  { path: "/dashboard/seller/add-listing",      element: <AddListing /> },
];

export default routes;
