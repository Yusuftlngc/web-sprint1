import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/user-model.js";
import { getAuthConfig } from "../config/auth.js";

const invalidCredentials = { error: { message: "Invalid email or password" } };
const publicUser = (user) => ({ _id: user._id, name: user.name, email: user.email });

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body ?? {};
    if (typeof name !== "string" || !name.trim() ||
        typeof email !== "string" || !email.trim() ||
        typeof password !== "string" || password.length < 6 || Buffer.byteLength(password, "utf8") > 72) {
      return res.status(400).json({ error: { message: "name, email and password (6 characters minimum, 72 bytes maximum) are required" } });
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail })) {
      return res.status(409).json({ error: { message: "Email already registered" } });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name: name.trim(), email: normalizedEmail, passwordHash });
    return res.status(201).json(publicUser(user));
  } catch (err) {
    // The unique index also covers concurrent registrations of the same email.
    if (err.code === 11000) {
      return res.status(409).json({ error: { message: "Email already registered" } });
    }
    if (err.name === "ValidationError") {
      return res.status(400).json({ error: { message: "Invalid registration data" } });
    }
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body ?? {};
    if (typeof email !== "string" || typeof password !== "string" || Buffer.byteLength(password, "utf8") > 72) {
      return res.status(401).json(invalidCredentials);
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json(invalidCredentials);
    }
    const { secret, expiresIn } = getAuthConfig();
    const token = jwt.sign({ sub: user._id.toString() }, secret, { expiresIn, algorithm: "HS256" });
    return res.status(200).json({ token, user: publicUser(user) });
  } catch (err) {
    next(err);
  }
}

export async function me(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(401).json({ error: { message: "Unauthorized" } });
    return res.json(user);
  } catch (err) {
    next(err);
  }
}
