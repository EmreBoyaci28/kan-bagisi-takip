# Kan Bağışı Gönüllü Takip Sistemi

Gönüllü kan bağışçılarını, bağış noktalarını ve bağış kayıtlarını rol tabanlı yetkilendirmeyle yönetmek için geliştirilmiş tam yığın (full-stack) web uygulaması.

## Özellikler

- **Kimlik Doğrulama & Yetkilendirme:** JWT tabanlı giriş/kayıt, `bcryptjs` şifreleme ve `admin` / `user` rolleriyle sahiplik kontrolü.
- **Genel Bakış Paneli:** Toplam/aktif bağışçı, bağış kaydı, toplanan kan hacmi (ml/litre), bağış noktaları özeti; kan grubu, durum ve şehir dağılımları ile son 5 bağış kaydı.
- **Bağışçı Yönetimi:** Arama, kan grubu / şehir / aktiflik filtreleme, sıralama, sayfalama, ekleme-düzenleme modalı ve bağış geçmişi detay görünümü.
- **Bağış Noktaları:** Kart tabanlı liste, metin/şehir/durum filtreleri ve yönetici CRUD işlemleri.
- **Bağış Kayıtları:** Bağışçı, nokta, durum ve tarih aralığı filtreleri, sayfalama, tek tıkla `tamamlandi` güncelleme (`PATCH`) ve yönetici CRUD işlemleri.
- **Dokümantasyon & Test:** OpenAPI 3.0.3 (Swagger UI) arayüzü ve Jest + Supertest ile otomatik API test paketi.

## Kullanılan Teknolojiler

- **Backend:** Node.js, Express, PostgreSQL (`pg`), JSON Web Token, `bcryptjs`, Swagger UI (`swagger-ui-express`)
- **Test:** Jest, Supertest
- **Frontend:** React, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), Axios, React Router DOM, Lucide React

## Proje Yapısı

```text
kan-bagisi-takip/
├── database/
│   ├── schema.sql
│   └── seed.sql
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js
│   │   │   └── swagger.js
│   │   ├── controllers/
│   │   │   ├── bagisKaydiController.js
│   │   │   ├── bagisNoktasiController.js
│   │   │   ├── bagisciController.js
│   │   │   └── istatistikController.js
│   │   ├── scripts/
│   │   │   └── seedUsers.js
│   │   └── app.js
│   ├── tests/
│   │   └── api.test.js
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── api/
    │   │   └── client.js
    │   ├── components/
    │   │   ├── Layout.jsx
    │   │   └── ProtectedRoute.jsx
    │   ├── context/
    │   │   └── AuthContext.jsx
    │   ├── pages/
    │   │   ├── LoginPage.jsx
    │   │   ├── RegisterPage.jsx
    │   │   ├── DashboardPage.jsx
    │   │   ├── BagiscilarPage.jsx
    │   │   ├── BagisNoktalariPage.jsx
    │   │   └── BagisKayitlariPage.jsx
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── .env.example
    ├── index.html
    ├── vite.config.js
    └── package.json
```

## Veritabanı Şeması (`public`)

| Tablo | Sütunlar |
| :--- | :--- |
| `users` | `id`, `ad_soyad`, `email`, `password_hash`, `role`, `created_at` |
| `kan_gruplari` | `id`, `kod`, `aciklama` |
| `bagis_noktalari` | `id`, `ad`, `sehir`, `ilce`, `adres`, `telefon`, `calisma_saatleri`, `aktif`, `created_at` |
| `bagiscilar` | `id`, `user_id`, `ad_soyad`, `email`, `telefon`, `dogum_tarihi`, `sehir`, `kan_grubu_id`, `aktif`, `notlar`, `created_at`, `updated_at` |
| `bagis_kayitlari` | `id`, `bagisci_id`, `bagis_noktasi_id`, `bagis_tarihi`, `miktar_ml`, `durum`, `aciklama`, `created_at` |

## Kurulum ve Çalıştırma

### 1. Veritabanı
PostgreSQL üzerinde proje veritabanını oluşturup sırasıyla şema ve başlangıç verilerini çalıştırın:

- `database/schema.sql`
- `database/seed.sql`

### 2. Backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

`backend/.env` dosyasındaki `PORT`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`, `JWT_EXPIRES_IN` ve `CORS_ORIGIN` değerlerini yerel PostgreSQL ayarlarınıza göre doldurun. Ardından demo kullanıcıları ekleyip sunucuyu başlatın:

```powershell
npm run seed:users
npm run dev
```

- API adresi: `http://localhost:5000/api`
- Swagger UI: `http://localhost:5000/api-docs`
- OpenAPI şeması: `http://localhost:5000/api-docs.json`

### 3. Frontend

Ayrı bir terminalde çalıştırın:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
```

`frontend/.env` içinde aşağıdaki satırın bulunduğunu doğrulayın:

```env
VITE_API_URL=http://localhost:5000/api
```

Geliştirme sunucusunu veya production derlemesini çalıştırın:

```powershell
npm run dev
npm run build
```

- Arayüz adresi: `http://localhost:5173`

## Demo Hesapları

`npm run seed:users` çalıştırıldıktan sonra aşağıdaki hesaplarla giriş yapılabilir:

| Rol | E-posta | Şifre |
| :--- | :--- | :--- |
| Yönetici (`admin`) | `admin@kanbagisi.local` | `Admin123!` |
| Standart Kullanıcı (`user`) | `user@kanbagisi.local` | `User123!` |

## Yetkilendirme Özeti

- **Standart Kullanıcı (`user`):** Tüm listeleme ve istatistik uç noktalarını görüntüler, yeni bağışçı ekler ve yalnızca kendi eklediği bağışçı kaydını (`user_id`) günceller.
- **Yönetici (`admin`):** Tüm bağışçı, bağış noktası ve bağış kayıtları üzerinde tam CRUD (ekleme, güncelleme, silme) yetkisine sahiptir.

## API Endpoint Özeti

| Kaynak | Uç Noktalar |
| :--- | :--- |
| Sistem | `GET /api/health`, `GET /api-docs`, `GET /api-docs.json` |
| Kimlik Doğrulama | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Kan Grupları | `GET /api/kan-gruplari` |
| Bağış Noktaları | `GET /api/bagis-noktalari`, `POST /api/bagis-noktalari`, `PUT /api/bagis-noktalari/:id`, `DELETE /api/bagis-noktalari/:id` |
| Bağışçılar | `GET /api/bagiscilar`, `GET /api/bagiscilar/:id`, `POST /api/bagiscilar`, `PUT /api/bagiscilar/:id`, `DELETE /api/bagiscilar/:id` |
| Bağış Kayıtları | `GET /api/bagis-kayitlari`, `POST /api/bagis-kayitlari`, `PATCH /api/bagis-kayitlari/:id`, `DELETE /api/bagis-kayitlari/:id` |
| İstatistikler | `GET /api/istatistikler` |

## Otomatik Testler

PostgreSQL servisi çalışırken `backend` klasöründe:

```powershell
npm test
```

`tests/api.test.js` dosyası sağlık kontrolü, OpenAPI şeması, kimlik doğrulama, yetkilendirme (401/403), doğrulama (400), çakışma (409), arama/sayfalama, istatistikler ve temizlik adımlarını kapsayan 12 testi çalıştırır.



## Ekran Görüntüleri

| Giriş Ekranı | Genel Bakış (Dashboard) |
| :---: | :---: |
| ![Giriş Ekranı](docs/screenshots/login.png) | ![Genel Bakış](docs/screenshots/dashboard.png) |

| Bağışçılar | Bağış Kayıtları |
| :---: | :---: |
| ![Bağışçılar](docs/screenshots/bagiscilar.png) | ![Bağış Kayıtları](docs/screenshots/bagis-kayitlari.png) |

| OpenAPI (Swagger UI) |
| :---: |
| ![Swagger UI](docs/screenshots/swagger.png) |

## Yapay Zekâ Aracı Kullanımı

Bu projenin geliştirilmesi sürecinde Gemini yapay zekâ aracından; proje iskeletinin planlanması, Express ve React bileşen taslaklarının oluşturulması, veritabanı/import hatalarının ayıklanması, Jest test kurgusunun hazırlanması ve `README.md` dokümantasyonunun düzenlenmesi aşamalarında destek alınmıştır. Eklenen tüm kodlar yerel PostgreSQL ortamında çalıştırılarak, Swagger UI ve otomatik testlerle doğrulanarak projeye dahil edilmiştir.