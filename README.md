# Kampüs Etkinlikleri — Sprint 11

Backend kurulumu, güvenli seed ve API sözleşmesi için [backend/README.md](backend/README.md).

Frontend (React / TypeScript / Vite) ve backend (Express / MongoDB) aynı depodadır. Öğrenci: Yusuf Tolungüç, 2321032005.

## Temiz klonda kurulum

Node.js 24.x ve MongoDB gereklidir. İki terminal kullanın.

Backend terminali:

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Backend .env içinde MONGODB_URI bağlantısını ve güçlü, rastgele bir JWT_SECRET değerini ayarlayın. CORS_ORIGIN=http://localhost:5173 olmalıdır. JWT_SECRET üretmek için:

```powershell
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Seed, veritabanındaki mevcut etkinlikleri ve kullanıcıları siler. Yalnızca ayrı kampus_dev veya kampus_test veritabanında, .env içinde ALLOW_SEED_RESET=true ayarlayarak çalıştırın; ardından tekrar false yapın.

```powershell
npm run seed
npm run dev
```

Frontend terminali:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev -- --port 5173 --strictPort
```

http://localhost:5173 adresini açın. API adresi yalnızca frontend/.env içindeki VITE_API_BASE_URL değerinden alınır. Değişikliklerden sonra sunucuları yeniden başlatın. CORS adresinde sonda / bulunmamalı; protokol, alan adı ve port birebir eşleşmelidir.

## Sayfalar

| Adres | İşlev |
| --- | --- |
| / | /events/upcoming üzerinden yaklaşan iki etkinlik |
| /events | API üzerinde arama ve kategori filtresi |
| /events/:id | Bağımsız API isteğiyle detay |
| /register | Gerçek kayıt ve otomatik giriş |
| /login | Gerçek giriş |
| /forgot-password | Önceki sprintten demo form; e-posta göndermez |
| /admin | Giriş gerektiren yönetim |
| /admin/new | Giriş gerektiren ekleme |
| /admin/:id/edit | Yalnızca sahibinin düzenleyebildiği form |

Tüm istekler tek Axios istemcisinden geçer. Token localStorage içinde tutulur ve isteklerde Bearer başlığıyla gönderilir. Açılışta /auth/me oturumu doğrular; 401 tokenı siler. Çıkış tokenı ve kullanıcıyı temizler. Yükleniyor, boş liste, hata ve bulunamadı durumları gösterilir.

Etkinlik kimliği _id, sahibi owner alanıdır. API tarihi GG-AA-YYYY, form tarihi YYYY-AA-GG biçimindedir. Gövdeye owner veya _id gönderilmez. Kaydetme sırasında düğme kilitlenir; state yalnızca API başarısından sonra güncellenir. Silme onay gerektirir. Başkasının etkinliği için düzenle/sil düğmeleri gösterilmez; doğrudan düzenleme adresi de kontrol edilir.

## Kontroller

```powershell
cd backend
npm test
cd ../frontend
npm run build
npm run lint
npm test
```

Testler ayrı, geçici MongoDB kullanır; kişisel .env veritabanına bağlanmaz. Frontend testleri React arayüzünü JSDOM içinde gerçek API ile çalıştırır. İlk çalıştırmada mongodb-memory-server MongoDB ikilisini indirebilir. Önce her iki klasörün bağımlılıkları kurulmalıdır.

.env dosyaları Git'e dahil edilmez; .env.example dosyaları depodadır. Backend /health yanıtındaki student değeri 2321032005'tir.

Teslim deposu: https://github.com/Yusuftlngc/web-sprint1
