import { Link } from "react-router-dom";
import { POLICIES } from "../lib/policies";
import usePageTitle from "../hooks/usePageTitle";

export default function Policy({ slug }) {
  const policy = POLICIES[slug];
  usePageTitle(policy.title);
  return (
    <main className="mx-auto max-w-2xl px-6 pt-10">
      <h1 className="font-display text-4xl font-bold md:text-5xl">
        {policy.title}
      </h1>
      <div className="mt-8 space-y-7">
        {policy.sections.map((s) => (
          <section key={s.h}>
            <h2 className="font-display text-xl font-bold">{s.h}</h2>
            {s.p.map((t, i) => (
              <p key={i} className="mt-2 leading-relaxed text-cocoa/80">
                {t}
              </p>
            ))}
          </section>
        ))}
      </div>
      <div className="mt-10 flex flex-wrap gap-4 text-sm">
        {Object.entries(POLICIES)
          .filter(([k]) => k !== slug)
          .map(([k, p]) => (
            <Link key={k} to={`/${k}`} className="underline underline-offset-4">
              {p.title}
            </Link>
          ))}
      </div>
    </main>
  );
}
