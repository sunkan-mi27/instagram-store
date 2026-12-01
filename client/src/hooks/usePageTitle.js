import { useEffect } from "react";
import { BRAND } from "../lib/brand";

// Sets the browser tab title. Pass nothing to show just the brand name.
export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ${BRAND}` : BRAND;
  }, [title]);
}
