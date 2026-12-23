import { Routes, Route } from "react-router-dom";
import LiveBackground from "./components/LiveBackground";
import RequireAuth from "./components/RequireAuth";
import ProductPage from "./pages/ProductPage";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import NewProduct from "./pages/NewProduct";
import EditProduct from "./pages/EditProduct";
import NotFound from "./pages/NotFound";
import OrderComplete from "./pages/OrderComplete";
import Orders from "./pages/Orders";
import Home from "./pages/Home";
import Shop from "./pages/Shop";
import SiteLayout from "./components/SiteLayout";
import Settings from "./pages/Settings";
import Policy from "./pages/Policy";
import Discounts from "./pages/Discounts";
import Banners from "./pages/Banners";
import Account from "./pages/Account";
import Notify from "./pages/Notify";
import Customers from "./pages/Customers";

export default function App() {
  return (
    <>
      <LiveBackground />
      <Routes>
        {/* Customer pages share the header, footer and chat button */}
        <Route element={<SiteLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/account" element={<Account />} />
          <Route path="/delivery" element={<Policy slug="delivery" />} />
          <Route path="/returns" element={<Policy slug="returns" />} />
          <Route path="/privacy" element={<Policy slug="privacy" />} />
          <Route path="/terms" element={<Policy slug="terms" />} />
          <Route path="/p/:slug" element={<ProductPage />} />
          <Route path="/order/complete" element={<OrderComplete />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="/seller/login" element={<Login />} />
        <Route
          path="/seller/discounts"
          element={
            <RequireAuth>
              <Discounts />
            </RequireAuth>
          }
        />
        <Route
          path="/seller/notify"
          element={
            <RequireAuth>
              <Notify />
            </RequireAuth>
          }
        />
        <Route
          path="/seller/customers"
          element={
            <RequireAuth>
              <Customers />
            </RequireAuth>
          }
        />
        <Route
          path="/seller/banners"
          element={
            <RequireAuth>
              <Banners />
            </RequireAuth>
          }
        />
        <Route
          path="/seller/settings"
          element={
            <RequireAuth>
              <Settings />
            </RequireAuth>
          }
        />
        <Route
          path="/seller/orders"
          element={
            <RequireAuth>
              <Orders />
            </RequireAuth>
          }
        />
        <Route
          path="/seller"
          element={
            <RequireAuth>
              <Dashboard />
            </RequireAuth>
          }
        />
        <Route
          path="/seller/new"
          element={
            <RequireAuth>
              <NewProduct />
            </RequireAuth>
          }
        />
        <Route
          path="/seller/edit/:id"
          element={
            <RequireAuth>
              <EditProduct />
            </RequireAuth>
          }
        />
      </Routes>
    </>
  );
}
