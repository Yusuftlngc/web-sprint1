
import express from "express";
import cors from "cors";
import eventRoutes from "./routes/event-routes.js";
import authRoutes from "./routes/auth-routes.js";

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || false }));
app.use(express.json());

// Sunucu sağlık kontrolü
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    time: new Date().toISOString(),
    student: "2321032005",
  });
});

// Etkinlik API adresleri
app.use("/events", eventRoutes);
app.use("/auth", authRoutes);

// Bulunamayan adresler
app.use((req, res) => {
  res.status(404).json({
    error: {
      message: "Route not found",
    },
  });
});

// Beklenmeyen sunucu hataları
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: { message: "Invalid JSON body" } });
  }
  // Never log request bodies, tokens or database error details.
  console.error("Request failed:", err.name || "Error");

  res.status(500).json({
    error: {
      message: "Server error",
    },
  });
});

export default app;
