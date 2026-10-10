import { useNavigate } from "react-router-dom";
import { authFetch } from "../lib/api";
import SellerLayout from "../components/SellerLayout";
import ProductForm from "../components/ProductForm";

export default function NewProduct() {
  const nav = useNavigate();

  async function save(data) {
    const res = await authFetch("/api/products", {
      method: "POST",
      body: JSON.stringify({
        ...data,
        description: data.description || undefined,
      }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.message || "Could not save the product");
    nav("/seller", { replace: true });
  }

  return (
    <SellerLayout title="Add a product" backTo="/seller">
      <ProductForm submitLabel="Save product" onSubmit={save} />
    </SellerLayout>
  );
}
