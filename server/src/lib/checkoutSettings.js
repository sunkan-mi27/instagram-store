import { prisma } from "./prisma.js";

// Is a customer account compulsory at checkout? (Off by default: guests can buy.)
export async function loadCheckout() {
  const row = await prisma.setting.findUnique({ where: { key: "checkout" } });
  return { requireAccount: row?.value?.requireAccount === true };
}
