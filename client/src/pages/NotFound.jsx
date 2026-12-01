import { BRAND } from "../lib/brand";
import usePageTitle from "../hooks/usePageTitle";

export default function NotFound() {
  usePageTitle("Page not found");
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
      <p className="foil foil-text font-display text-7xl font-bold">404</p>
      <h1 className="mt-4 font-display text-2xl font-bold">
        We couldn't find that page
      </h1>
      <p className="mt-3 text-ivory/70">
        The link may be wrong, or the piece may no longer be available. Message{" "}
        {BRAND} on Instagram and she will help you.
      </p>
    </main>
  );
}
