import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { authFetch } from "../lib/api";
import SellerLayout from "../components/SellerLayout";
import ProductForm from "../components/ProductForm";

export default function EditProduct() {
  const { id } = useParams();
  const nav = useNavigate();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    authFetch(`/api/products/${id}`)
      .then((r) => {
        if (!r.ok) {
          throw new Error(
            r.status === 404
              ? "We couldn't find that product."
              : "Could not load the product.",
          );
        }
        return r.json();
      })
      .then(setProduct)
      .catch((e) => setError(e.message));
  }, [id]);

  async function save(data) {
    const res = await authFetch(`/api/products/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ ...data, description: data.description || null }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.message || "Could not save your changes");
    nav("/seller", { replace: true });
  }

  return (
    <SellerLayout title="Edit product" backTo="/seller">
      {error && (
        <p className="rounded-2xl bg-paper/80 p-4 text-rose">{error}</p>
      )}
      {!product && !error && <p className="text-cocoa/60">Loading...</p>}
      {product && (
        <ProductForm
          initial={product}
          submitLabel="Save changes"
          onSubmit={save}
        />
      )}
    </SellerLayout>
  );
}
