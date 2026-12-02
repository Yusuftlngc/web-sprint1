
import "dotenv/config";
import app from "./app.js";
import { connectDatabase } from "./config/database.js";
import { getAuthConfig } from "./config/auth.js";
import User from "./models/user-model.js";

const PORT = process.env.PORT || 3000;

try {
  getAuthConfig();
  await connectDatabase();
  await User.init();

  app.listen(PORT, () => {
    console.log(
      `Kampüs API http://localhost:${PORT} adresinde çalışıyor.`
    );
  });
} catch (error) {
  console.error("Sunucu başlatılamadı. JWT ve veritabanı yapılandırmasını kontrol edin.");
  process.exit(1);
}
