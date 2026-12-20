import { Link } from "react-router-dom";
import Tilt from "./Tilt";

export default function ProductCard({ product, arch = false }) {
  return (
    <Tilt max={6}>
      <Link to={`/p/${product.slug}`} className="group block">
        <div
          className={`relative overflow-hidden bg-sand shadow-lg shadow-cocoa/10 ${
            arch
              ? "aspect-[3/4] rounded-b-2xl rounded-t-[999px]"
              : "aspect-[4/5] rounded-2xl"
          }`}
        >
          {product.images?.[0] && (
            <img
              src={product.images[0]}
              alt={product.name}
              loading="lazy"
              className={`h-full w-full object-cover transition duration-700 group-hover:scale-105 ${
                product.soldOut ? "grayscale" : ""
              }`}
            />
          )}
          {product.soldOut && (
            <span
              className={`absolute rounded-full bg-cocoa px-3 py-1 text-xs text-cream ${arch ? "bottom-3 left-1/2 -translate-x-1/2" : "left-3 top-3"}`}
            >
              Sold out
            </span>
          )}
        </div>
        <p className={`mt-3 truncate font-medium ${arch ? "text-center" : ""}`}>
          {product.name}
        </p>
        <p
          className={`font-display text-lg font-bold text-tan ${arch ? "text-center" : ""}`}
        >
          ₦{product.price.toLocaleString()}
        </p>
      </Link>
    </Tilt>
  );
}
