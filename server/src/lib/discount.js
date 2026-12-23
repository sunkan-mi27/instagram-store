// Works out what a discount code takes off an order. Pure, so it can be tested.
export function evaluateDiscount(d, subtotal, now = new Date()) {
  if (!d || !d.isActive)
    return { ok: false, message: "That code is not valid" };
  if (d.expiresAt && d.expiresAt < now)
    return { ok: false, message: "That code has expired" };
  if (d.maxUses != null && d.usedCount >= d.maxUses)
    return { ok: false, message: "That code has been used up" };
  if (subtotal < d.minSubtotal) {
    return {
      ok: false,
      message: `Spend ₦${d.minSubtotal.toLocaleString("en-NG")} or more to use this code`,
    };
  }
  const raw =
    d.type === "PERCENT" ? Math.floor((subtotal * d.value) / 100) : d.value;
  // Never take the order below ₦100: Paystack cannot charge nothing
  const amount = Math.max(0, Math.min(raw, subtotal - 100));
  return amount > 0
    ? { ok: true, amount }
    : { ok: false, message: "That code does not apply to this order" };
}
