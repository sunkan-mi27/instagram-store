import { Link } from "react-router-dom";
import Tilt from "./Tilt";

export default function ProductCard({ product }) {
  return (
    <Tilt max={6}>
      <Link to={`/p/${product.slug}`} className="group block">
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-sand shadow-lg shadow-cocoa/10">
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
            <span className="absolute left-3 top-3 rounded-full bg-cocoa px-3 py-1 text-xs text-cream">
              Sold out
            </span>
          )}
        </div>
        <p className="mt-3 truncate font-medium">{product.name}</p>
        <p className="font-display text-lg font-bold text-tan">
          ₦{product.price.toLocaleString()}
        </p>
      </Link>
    </Tilt>
  );
}
