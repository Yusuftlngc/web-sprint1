# Kampüs Etkinlikleri API — Sprint 10

Express, Mongoose ve MongoDB ile REST API. Sprint 9 GET, CRUD doğrulamaları,
GG-AA-YYYY tarih biçimi, arama ve upcoming korunur. Sprint 10; bcrypt kullanıcıları,
JWT oturumu ve etkinlik sahipliği ekler. Öğrenci numarası: **2321032005**.

## Kurulum

Node.js 24.x ve erişilebilir MongoDB gerekir. Depo kökünden:

```powershell
cd backend
npm install
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(64).toString('hex'))"
```

Üretilen değeri yalnız yerel `.env` içindeki `JWT_SECRET` alanına koyun; paylaşmayın.
Mevcut `.env` varsa kopyalama komutuyla üzerine yazmayın. `MONGODB_URI` kendi bağlantınız,
`JWT_EXPIRES_IN=1h` olmalıdır. Secret veya süre yoksa sunucu bağlantı kurmadan kapanır.
Sabit veya yedek JWT secret yoktur. `.env.example` yalnız boş/yerel örnek değerler içerir.

```powershell
npm run dev
```

Varsayılan adres `http://localhost:3000`; izleme olmadan `npm start`.
Sunucu URI, parola veya token yazdırmaz.

## Güvenli seed

Seed **etkinlik ve kullanıcı koleksiyonlarını temizler**. Yalnız ayrılmış, gözden
çıkarılabilir geliştirme/test DB'sinde çalıştırın. Mevcut DB'yi bu amaçla kullanmayın.
Koruma için şu üç koşul birlikte gerekir:

- DB adı `kampus_test`, `kampus_dev` veya `kampus_test_...` / `kampus_dev_...` biçimindedir.
- `ALLOW_SEED_RESET=true` açıkça ayarlanmıştır.
- `NODE_ENV` değeri `production` değildir.

`.env` örneği yerel `kampus_dev` adresini ve güvenli `ALLOW_SEED_RESET=false` değerini
kullanır. Bu DB'nin boş/test amaçlı olduğundan emin olduktan sonra:

```powershell
$env:ALLOW_SEED_RESET="true"
npm run seed
Remove-Item Env:ALLOW_SEED_RESET
npm run dev
```

Seed bir kullanıcıyı rastgele, açıklanmayan parolanın bcrypt cost 10 hash'i ile oluşturur;
altı etkinliğin hepsine bu kullanıcının `_id` değerini owner olarak atar.
Tekrar çalıştırılabilir. Seed hesabı ile giriş gerekmez; `/auth/register` kullanılır.
Eski DB üzerinde otomatik silme veya sahiplik göçü yapılmaz.

## Auth sözleşmesi

| Yöntem | Yol | Girdi / sonuç |
| --- | --- | --- |
| POST | `/auth/register` | `{name,email,password}` → 201 `{_id,name,email}`; eksik/6 karakterden kısa parola 400; aynı e-posta 409 |
| POST | `/auth/login` | `{email,password}` → 200 `{token,user}`; yanlış parola ve olmayan e-posta aynı 401 `Invalid email or password` |
| GET | `/auth/me` | `Authorization: Bearer <token>` → 200 kullanıcı; yok/bozuk/Bearer öneksiz/yanlış secret/süresi dolmuş token 401 |

E-posta trim + lowercase uygulanır. Unique index aynı anda gelen kayıtlarda da 409
sağlar; sunucu istek kabulünden önce index'in hazır olmasını bekler. Parolalar bcrypt
cost **10** ile hash'lenir. bcrypt'in sessiz kısaltmasını önlemek için en fazla **72 UTF-8
bayt** kabul edilir. User JSON dönüşümü `passwordHash` ve `__v` alanlarını siler;
register/login ayrıca yalnız genel kullanıcı alanlarını seçer. JWT `sub` alanı kullanıcı
kimliğidir; HS256 imzası `jwt.verify` ile doğrulanır. Login süresi ortamdan okunur (1h).
Geçerli token'ın kullanıcısı silinmişse `/auth/me` 401 döner.

## Etkinlik sözleşmesi

| Yöntem | Yol | Başarı | Hata / erişim |
| --- | --- | --- | --- |
| GET | `/health` | 200 `{status,time,student}` | Herkese açık; öğrenci `2321032005` |
| GET | `/events` | 200 dizi | Herkese açık; `search` ve `category` birlikte kullanılabilir |
| GET | `/events/upcoming` | 200 tarih/saat sıralı dizi | Herkese açık; bugün ve sonrası |
| GET | `/events/:id` | 200 | Herkese açık; yoksa 404 |
| POST | `/events` | 201 | Token yoksa 401; geçersiz alanlar 400 |
| PATCH | `/events/:id` | 200 | 401; bulunamazsa 404; farklı owner 403; geçersiz/protected alan 400 |
| DELETE | `/events/:id` | 204 boş yanıt | 401; bulunamazsa 404; farklı owner 403 |

`owner` zorunlu ObjectId ve `User` referansıdır. POST owner'ı token'dan alır; body'deki
owner yok sayılır. PATCH ve DELETE önce kaydı bulur, sonra ObjectId `.equals` ile
sahibini kontrol eder. PATCH `owner`, `_id`, `createdAt`, `updatedAt`, `__v` alanlarını
ve izinli liste dışındaki alanları reddeder; tüm model doğrulamaları çalışır.

`title` 3–100 karakter; `category` Seminer/Atölye/Söyleşi/Yarışma; `capacity` en az 0;
`description` en fazla 500 karakter; `date` geçerli **GG-AA-YYYY** biçimindedir.
Tarih DB'de Date, yanıtta aynı biçimde metindir. Timestamps otomatik üretilir.

```json
{
  "title": "Git Geçmişi Atölyesi",
  "category": "Atölye",
  "date": "10-12-2026",
  "capacity": 28,
  "time": "14:00",
  "location": "B-204",
  "description": "Eşli kod inceleme çalışması."
}
```

Hatalar `{ "error": { "message": "..." } }` şeklindedir. Bozuk JSON 400 döner.

## Tekrarlanabilir testler

```powershell
npm test
npm run test:postman
```

Her iki komut kendi geçici MongoDB sürecini açar; geliştiricinin `.env` dosyasındaki
Atlas DB'sine bağlanmaz. İlk kullanımda MongoDB test ikilisi indirilebilir.
`npm test` gerçek HTTP ve MongoDB üzerinde kayıt yarışı, hash, JWT süresi, farklı
secret, expired/değiştirilmiş/Bearer öneksiz token, sahiplik, Sprint 9 GET/doğrulamaları,
seed güvenliği ve secret olmadan kapanmayı denetler.

`npm run test:postman` seed + geçici sunucu + **yerel** A/B Postman koleksiyonunu
Newman ile çalıştırır. `requests/sprint10-summary.json` yalnız toplam/başarısız kontrol
sayılarını içerir; istek, yanıt, parola, token ve değişkenleri dışa aktarmak yasaktır.

Postman'a `requests/sprint10-local.postman_collection.json` dosyasını içe aktarın.
Ayrı test DB'sinde çalışan sunucuya `baseUrl` ayarlayın. İlk istek A/B e-postalarını
ve geçici parolayı üretir; login istekleri `pm.collectionVariables.set` ile `tokenA`
ve `tokenB` kaydeder. Diğer istekler Authorization → Bearer Token ile bu değişkenleri
kullanır. A oluşturur; B PATCH/DELETE 403; A PATCH 200/DELETE 204; bozulan token me 401.
Collection Runner çalıştırması veya isteklerin UI'da tek tek gönderilmesi ayrıca
belgelenmelidir. Otomatik Newman çalışması manuel UI testi olarak sayılmaz.

## Resmî koleksiyon ve teslim durumu

- `https://webdersi.vercel.app/test.json` 2 Aralık 2026 kontrolünde kendini **Kampüs API · Sprint 9** olarak tanımlıyor; auth istekleri içermiyor. Sprint 10 olarak kullanılmadı.
- Resmî Sprint 10 koleksiyon URL'si henüz doğrulanamadı. Yerel koleksiyon resmî değildir.
- Önceki konuşmadan son 10 görsel okunabildi (Adım 6–9, hatalar, güvenlik, dosya yapısı, puanlama, iki kontrol listesi). İlk 10 görsele erişilemedi; tüm 20 görselin denetlendiği iddia edilmez.
- Ders sitesi giriş istiyor; erişilen oturumda teslim kutuları işaretlenmedi.
- Yerel testlerin geçmesi öğretmenin resmî puanlandırması anlamına gelmez.

## Güvenlik ve bağımlılıklar

`.env`, gerçek MongoDB URI, JWT secret, canlı token/parola ve ham auth raporları Git'e
alınmaz. Koleksiyonda tüm oturum değişkenleri başlangıçta boştur; test sırasında üretilir.
`requests/kampus-api.json` ve eski `run-results.json` Sprint 9'a ait tarihsel dosyalardır.
Sprint 10 raporu yalnız beyaz listeyle seçilmiş sayılardan oluşur.

`npm audit --omit=dev` çalışma zamanı bağımlılıklarında 0 açık bildirdi.
Newman'ın mevcut geliştirme bağımlılık zincirinde `npm audit` 19 bildirim (6 orta,
12 yüksek, 1 kritik) veriyor. Newman yalnız yerel güvenilir koleksiyon/test DB için
kullanılır; üretim kurulumu `npm install --omit=dev` ile test araçlarını dışarıda bırakır.

Frontend dosyaları bu sprintte değiştirilmemiştir.
