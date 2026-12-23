import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { prisma } from "./lib/prisma.js";
import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/products.js";
import orderRoutes from "./routes/orders.js";
import pushRoutes from "./routes/push.js";
import settingsRoutes from "./routes/settings.js";
import discountRoutes from "./routes/discounts.js";
import bannerRoutes from "./routes/banners.js";
import statsRoutes from "./routes/stats.js";
import customerRoutes from "./routes/customers.js";
import customerPushRoutes from "./routes/customerPush.js";

// Stop right away if the secret is missing. A weak secret means anyone can fake a login.
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error(
    "JWT_SECRET is missing or too short. Use at least 32 random characters.",
  );
  process.exit(1);
}

const isProd = process.env.NODE_ENV === "production";
const app = express();

// On a host like Render there is a proxy in front of the app.
// This makes sure we see each visitor's real IP address.
if (isProd) app.set("trust proxy", 1);

app.use(helmet());
app.use(
  cors({
    origin: (process.env.CLIENT_ORIGINS || "http://localhost:5173")
      .split(",")
      .map((s) => s.trim()),
  }),
);
// rawBody is kept so we can check Paystack's webhook signature
app.use(
  express.json({
    limit: "100kb",
    verify: (req, res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.get("/api/health", async (req, res) => {
  await prisma.$queryRaw`SELECT 1`; // also wakes up a sleeping database
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/push", pushRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/discounts", discountRoutes);
app.use("/api/banners", bannerRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/customer-push", customerPushRoutes);

app.use((req, res) => res.status(404).json({ message: "Not found" }));

// Every error ends up here. Visitors never see stack traces or file paths.
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid request" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Request is too large" });
  }
  const dbCode = err.code || err.errorCode;
  if (["P1001", "P1002", "P1017", "P2024"].includes(dbCode)) {
    console.error("Database not reachable:", dbCode);
    return res.status(503).json({
      message: "The server is waking up. Please try again in a few seconds.",
    });
  }
  console.error(err);
  res.status(500).json({ message: "Something went wrong. Please try again." });
});

if (!process.env.PAYSTACK_SECRET_KEY) {
  console.warn(
    "PAYSTACK_SECRET_KEY is not set. Checkout will say payments are not set up.",
  );
}

if (!process.env.RESEND_API_KEY || !process.env.ORDER_ALERT_EMAIL) {
  console.warn(
    "RESEND_API_KEY / ORDER_ALERT_EMAIL not set. Order emails are off.",
  );
}
if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) {
  console.warn("VAPID keys not set. Phone order alerts are off.");
}

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
