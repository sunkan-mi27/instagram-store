import jwt from "jsonwebtoken";

export function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Please log in" });
  }
  try {
    const payload = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
    req.sellerId = payload.id;
    next();
  } catch {
    res.status(401).json({ message: "Session expired, log in again" });
  }
}
