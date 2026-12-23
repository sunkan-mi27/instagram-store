import { useEffect } from "react";

const TIPS = [
  ["Bust", "Around the fullest part of your chest, keeping the tape level."],
  ["Waist", "Around the narrowest part of your waist."],
  ["Hips", "Around the fullest part of your hips."],
];

export default function SizeGuide({ rows, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const [head, ...body] = rows;
  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-cocoa/50 backdrop-blur-sm md:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Size guide"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88vh] w-full max-w-md overflow-y-auto rounded-t-[2rem] bg-paper p-6 md:rounded-[2rem]"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold">Size guide</h2>
          <button onClick={onClose} className="text-sm text-cocoa/60 underline">
            Close
          </button>
        </div>

        <div className="mt-4 overflow-x-auto rounded-2xl border border-cocoa/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-sand/70">
              <tr>
                {head.map((c, i) => (
                  <th
                    key={i}
                    className="whitespace-nowrap px-3 py-2 font-semibold"
                  >
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {body.map((r, ri) => (
                <tr key={ri} className="border-t border-cocoa/10">
                  {r.map((c, ci) => (
                    <td
                      key={ci}
                      className={`whitespace-nowrap px-3 py-2 ${ci === 0 ? "font-semibold" : ""}`}
                    >
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-6 text-sm font-medium">How to measure</p>
        <ul className="mt-2 space-y-1 text-sm text-cocoa/75">
          {TIPS.map(([h, t]) => (
            <li key={h}>
              <strong>{h}:</strong> {t}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-cocoa/50">
          Between two sizes? Message us on WhatsApp and we will help you choose.
        </p>
      </div>
    </div>
  );
}
