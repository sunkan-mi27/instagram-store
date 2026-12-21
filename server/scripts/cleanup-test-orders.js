// Deletes ALL orders and puts the stock back, so the shop starts fresh.
// Run from the server folder with the LIVE database address set:
//   $env:DATABASE_URL="paste-live-string-here"
//   node scripts/cleanup-test-orders.js
import "dotenv/config";
import readline from "node:readline/promises";
import { prisma } from "../src/lib/prisma.js";

try {
  const orders = await prisma.order.findMany({ include: { items: true } });
  const paid = orders.filter((o) => o.status !== "PENDING");
  console.log(
    `Found ${orders.length} orders (${paid.length} paid) in this database.`,
  );
  if (orders.length === 0) process.exit(0);

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const answer = await rl.question(
    "This deletes them ALL and restores stock. Type DELETE to continue: ",
  );
  rl.close();
  if (answer.trim() !== "DELETE") {
    console.log("Cancelled. Nothing was changed.");
    process.exit(0);
  }

  await prisma.$transaction(async (tx) => {
    // Paid orders took stock out when they were paid, so give it back
    for (const o of paid) {
      for (const i of o.items) {
        await tx.variant.updateMany({
          where: { id: i.variantId },
          data: { stock: { increment: i.quantity } },
        });
      }
    }
    await tx.orderItem.deleteMany({});
    await tx.order.deleteMany({});
  });
  console.log("Done. Orders deleted and stock restored.");
} finally {
  await prisma.$disconnect();
}
