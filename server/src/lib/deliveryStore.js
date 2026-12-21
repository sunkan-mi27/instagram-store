import { prisma } from "./prisma.js";
import { mergeDelivery } from "./delivery.js";

export async function loadDelivery() {
  const row = await prisma.setting.findUnique({ where: { key: "delivery" } });
  return mergeDelivery(row?.value);
}
