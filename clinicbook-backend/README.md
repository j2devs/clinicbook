# ClinicBook Backend

**Fastify · PostgreSQL · Prisma · JWT**

---

## Kurulum

```bash
cd clinicbook-backend
npm install

# .env oluştur
cp .env.example .env
# .env içindeki değerleri doldur

# Prisma client üret
npm run db:generate

# Migration çalıştır (DB tabloları oluşur)
npm run db:migrate

# Seed — demo kullanıcı
npm run db:seed

# Geliştirme sunucusu
npm run dev
```

Demo giriş: `demo@clinicbook.com` / `password123`

---

## Proje Yapısı

```
src/
├── server.ts                  # Fastify başlangıç noktası
├── routes/index.ts            # Tüm route tanımları
├── controllers/
│   ├── auth.controller.ts     # Kayıt, giriş, token yenileme
│   ├── appointment.controller.ts
│   ├── patient.controller.ts
│   ├── settings.controller.ts
│   └── booking.controller.ts  # Public booking sayfası
├── middleware/
│   └── auth.ts                # JWT doğrulama
├── utils/
│   ├── prisma.ts              # Prisma client singleton
│   ├── jwt.ts                 # Token üretme / iptal
│   └── slug.ts                # Benzersiz slug üretici
└── types/
    └── schemas.ts             # Zod şemaları + TypeScript tipleri

prisma/
├── schema.prisma              # Veritabanı modelleri
└── seed.ts                    # Demo veri
```

---

## API Endpoint Listesi

### Auth
| Method | URL | Açıklama |
|--------|-----|----------|
| POST | `/api/auth/register` | Kayıt |
| POST | `/api/auth/login` | Giriş |
| POST | `/api/auth/refresh` | Token yenile |
| POST | `/api/auth/logout` | Çıkış |
| POST | `/api/auth/logout-all` | Tüm cihazlardan çıkış |
| GET  | `/api/auth/me` | Oturum bilgisi |

### Randevular (🔒 JWT)
| Method | URL | Açıklama |
|--------|-----|----------|
| GET    | `/api/appointments` | Liste (`?from=&to=&status=`) |
| POST   | `/api/appointments` | Oluştur |
| GET    | `/api/appointments/:id` | Detay |
| PUT    | `/api/appointments/:id` | Güncelle |
| DELETE | `/api/appointments/:id` | Sil |
| PATCH  | `/api/appointments/:id/status` | Durum güncelle |

### Hastalar (🔒 JWT)
| Method | URL | Açıklama |
|--------|-----|----------|
| GET    | `/api/patients` | Liste (`?search=`) |
| POST   | `/api/patients` | Oluştur |
| GET    | `/api/patients/:id` | Detay + son randevular |
| PUT    | `/api/patients/:id` | Güncelle |
| DELETE | `/api/patients/:id` | Sil |

### Ayarlar (🔒 JWT)
| Method | URL |
|--------|-----|
| PUT | `/api/settings/profile` |
| GET / PUT | `/api/settings/working-hours` |
| GET / POST | `/api/settings/blocked-dates` |
| DELETE | `/api/settings/blocked-dates/:id` |
| GET / PUT | `/api/settings/booking` |
| GET / PUT | `/api/settings/notifications` |

### Public Booking (🌐 Açık)
| Method | URL |
|--------|-----|
| GET | `/api/public/:slug/profile` |
| GET | `/api/public/:slug/availability?date=2026-03-13` |
| POST | `/api/public/:slug/book` |

---

## DigitalOcean Deployment

### 1. Droplet Kurulumu (Ubuntu 22.04)

```bash
# Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# PM2 (process manager)
npm install -g pm2

# Nginx
sudo apt-get install -y nginx
```

### 2. PostgreSQL

DigitalOcean Managed Database kullan (önerilir) veya Droplet'e kur:
```bash
sudo apt-get install -y postgresql
sudo -u postgres createdb clinicbook
```

### 3. Deploy

```bash
git clone <repo> /var/www/clinicbook-backend
cd /var/www/clinicbook-backend
npm install
npm run build
npm run db:migrate:prod

# PM2 ile başlat
pm2 start dist/server.js --name clinicbook-api
pm2 save
pm2 startup
```

### 4. Nginx config (`/etc/nginx/sites-available/clinicbook-api`)

```nginx
server {
    server_name api.clinicbook.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/clinicbook-api /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
# SSL için: sudo certbot --nginx -d api.clinicbook.com
```

---

## Frontend Bağlantısı

`clinicbook-frontend/.env` dosyasını güncelle:
```
VITE_API_URL=https://api.clinicbook.com/api
```

`auth.store.ts` içindeki geçici `isAuthenticated: true` bypass'ını kaldır:
```ts
isAuthenticated: !!localStorage.getItem('accessToken'),
```
