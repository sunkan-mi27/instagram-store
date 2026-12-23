import crypto from "node:crypto";
import jwt from "jsonwebtoken";

// Customers get their own signing key, made from the main secret. A customer token can
// never open the seller dashboard, and the seller's token is not a customer login either.
const secret = () =>
  crypto
    .createHmac("sha256", process.env.JWT_SECRET)
    .update("customer-v1")
    .digest("hex");

export const signCustomer = (id) =>
  jwt.sign({ sub: String(id), role: "customer" }, secret(), {
    expiresIn: "30d",
    algorithm: "HS256",
  });

export function customerIdFromRequest(req) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return null;
  try {
    const p = jwt.verify(header.slice(7), secret(), { algorithms: ["HS256"] });
    return p.role === "customer" ? Number(p.sub) : null;
  } catch {
    return null;
  }
}

export function requireCustomer(req, res, next) {
  const id = customerIdFromRequest(req);
  if (!id) return res.status(401).json({ message: "Please sign in" });
  req.customerId = id;
  next();
}

// For routes that work for guests too, but know who you are when you are signed in
export function optionalCustomer(req, res, next) {
  req.customerId = customerIdFromRequest(req);
  next();
}
