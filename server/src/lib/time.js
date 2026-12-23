// Midnight in Lagos (UTC+1, no daylight saving) as a real Date, so "today" matches her day
export function lagosMidnight(d = new Date()) {
  const ymd = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
  }).format(d);
  return new Date(`${ymd}T00:00:00+01:00`);
}
