import "dotenv/config";
import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectDatabase } from "./config/database.js";
import Event from "./models/event-model.js";
import User from "./models/user-model.js";
import { seedEvents } from "./data/seed-events.js";

try {
  // Both an explicit opt-in and a disposable database name are required.
  const uri = process.env.MONGODB_URI ?? "";
  const dbName = /^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]+)/.exec(uri)?.[1];
  if (process.env.NODE_ENV === "production" || process.env.ALLOW_SEED_RESET !== "true" ||
      !dbName || !/^kampus_(?:test|dev)(?:_[a-zA-Z0-9_-]+)?$/.test(dbName)) {
    throw new Error("SEED_SAFETY");
  }
  if (seedEvents.length !== 6) throw new Error("SEED_DATA");
  await connectDatabase();
  await User.init();
  await Event.deleteMany({});
  await User.deleteMany({});
  const user = await User.create({
    name: "Seed User",
    email: "seed@example.test",
    passwordHash: await bcrypt.hash(randomBytes(32).toString("hex"), 10),
  });
  const created = await Event.insertMany(seedEvents.map(event => ({ ...event, owner: user._id })));
  console.log(`${created.length} etkinlik ve 1 hash parolalı kullanıcı eklendi.`);
} catch {
  console.error("Seed çalıştırılamadı. Ayrı kampus_test veya kampus_dev veritabanı, ALLOW_SEED_RESET=true ve bağlantı ayarlarını kontrol edin.");
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
