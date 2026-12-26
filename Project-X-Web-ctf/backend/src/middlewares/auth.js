// src/middlewares/auth.js
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET;

// A built-in fallback would let anyone sign their own admin token
if (!JWT_SECRET) throw new Error("JWT_SECRET is not set");

/**
 * Authenticate using ONLY cookie "token"
 */
export function authenticate(req, res, next) {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({ error: "Authentication cookie missing" });
    }

    const decoded = jwt.verify(token, JWT_SECRET);

    const userId = decoded.userId || decoded.id;
    if (!userId) {
      return res.status(401).json({ error: "Invalid token: missing user ID" });
    }

    req.user = {
      id: userId,
      username: decoded.username || null,
      role: decoded.role || "user",
    };

    next();
  } catch (err) {
    console.error("Authentication error:", err.message || err);
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

/** For public routes that show admins more: a bad or missing cookie means "visitor" */
export function optionalAuth(req, res, next) {
  try {
    const decoded = jwt.verify(req.cookies?.token ?? "", JWT_SECRET);
    const id = decoded.userId || decoded.id;
    if (id) req.user = { id, username: decoded.username || null, role: decoded.role || "user" };
  } catch {
    // not signed in
  }
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ error: "Access denied: admin only" });
  }
  next();
}

export default { authenticate, optionalAuth, requireAdmin };
