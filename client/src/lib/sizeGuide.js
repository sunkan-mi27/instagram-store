// The seller types the chart as lines of comma-separated values; the first line is the header
export function parseSizeGuide(text) {
  return String(text || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 30)
    .map((line) =>
      line
        .split(",")
        .map((cell) => cell.trim())
        .slice(0, 8),
    );
}
