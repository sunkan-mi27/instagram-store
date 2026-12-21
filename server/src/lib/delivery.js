// Delivery fees. Pure functions only, so they are easy to test.
export const STATES = [
  "Abia",
  "Adamawa",
  "Akwa Ibom",
  "Anambra",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Delta",
  "Ebonyi",
  "Edo",
  "Ekiti",
  "Enugu",
  "FCT (Abuja)",
  "Gombe",
  "Imo",
  "Jigawa",
  "Kaduna",
  "Kano",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Lagos",
  "Nasarawa",
  "Niger",
  "Ogun",
  "Ondo",
  "Osun",
  "Oyo",
  "Plateau",
  "Rivers",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
];

const LAGOS_FEE = 2000;
const OTHER_FEE = 5000; // "5k upward": she can change each state in her dashboard

export function defaultDelivery() {
  return {
    fees: Object.fromEntries(
      STATES.map((s) => [s, s === "Lagos" ? LAGOS_FEE : OTHER_FEE]),
    ),
    freeAbove: 0, // 0 means delivery is never free
    pickupEnabled: true,
    pickupAddress: "",
  };
}

// Whatever is saved wins; anything missing falls back to the defaults
export function mergeDelivery(saved) {
  const base = defaultDelivery();
  const s = saved && typeof saved === "object" ? saved : {};
  return {
    fees: {
      ...base.fees,
      ...(s.fees && typeof s.fees === "object" ? s.fees : {}),
    },
    freeAbove: Number.isInteger(s.freeAbove) ? s.freeAbove : base.freeAbove,
    pickupEnabled:
      typeof s.pickupEnabled === "boolean"
        ? s.pickupEnabled
        : base.pickupEnabled,
    pickupAddress:
      typeof s.pickupAddress === "string"
        ? s.pickupAddress
        : base.pickupAddress,
  };
}

// Returns the fee in naira, or null when it cannot be offered
export function deliveryFee(settings, method, state, subtotal) {
  if (method === "PICKUP") return settings.pickupEnabled ? 0 : null;
  if (!STATES.includes(state)) return null;
  if (settings.freeAbove > 0 && subtotal >= settings.freeAbove) return 0;
  const fee = settings.fees[state];
  return Number.isInteger(fee) ? fee : null;
}
