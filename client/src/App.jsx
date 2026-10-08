import { Routes, Route } from "react-router-dom";
import ProductPage from "./pages/ProductPage";
import LiveBackground from "./components/LiveBackground";

export default function App() {
  return (
    <>
      <LiveBackground />
      <Routes>
        <Route path="/p/:slug" element={<ProductPage />} />
      </Routes>
    </>
  );
}
