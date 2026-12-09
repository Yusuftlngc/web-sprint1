import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { getAuthConfig } from "../config/auth.js";

export default function auth(req, res, next) {
  const match = /^Bearer ([^\s]+)$/i.exec(req.get("Authorization") ?? "");
  if (!match) return res.status(401).json({ error: { message: "Unauthorized" } });
  const { secret } = getAuthConfig();
  try {
    const payload = jwt.verify(match[1], secret, { algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || !mongoose.isObjectIdOrHexString(payload.sub)) {
      return res.status(401).json({ error: { message: "Unauthorized" } });
    }
    req.user = { id: payload.sub };
    return next();
  } catch {
    return res.status(401).json({ error: { message: "Unauthorized" } });
  }
}
