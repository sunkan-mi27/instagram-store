import { Routes, Route, useLocation } from "react-router-dom";
import LiveBackground from "./components/LiveBackground";
import RequireAuth from "./components/RequireAuth";
import ProductPage from "./pages/ProductPage";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import NewProduct from "./pages/NewProduct";

export default function App() {
  const { pathname } = useLocation();

  return (
    <>
      {/* Seller pages get the calm glow only. The video is for customers. */}
      <LiveBackground calm={pathname.startsWith("/seller")} />
      <Routes>
        <Route path="/p/:slug" element={<ProductPage />} />
        <Route path="/seller/login" element={<Login />} />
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
      </Routes>
    </>
  );
}
