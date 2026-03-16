# ClinicBook Frontend

**React 19 · Vite · Zustand · Vanilla CSS**

---

## Kurulum

```bash
cd clinicbook-frontend
npm install

# .env oluştur
# VITE_API_URL=http://localhost:3000/api
cp .env.example .env

# Uygulamayı çalıştır
npm run dev
```

---

## Proje Yapısı

```
src/
├── components/
│   ├── layout/       # AppLayout, Sidebar vb.
│   ├── shared/       # Ortak kullanılan Modal, Input vb.
│   └── ui/           # Temel UI bileşenleri
├── pages/            # Dashboard, Calendar, Patients vb.
├── store/            # Zustand store tanımları (Auth, Appointment, Patient)
├── services/         # Axios instance ve API servisleri
├── hooks/            # Custom React hooklar
├── utils/            # Hata yönetimi, formatlama vb.
├── types/            # TypeScript interface tanımları
└── styles/           # Global CSS ve Tema değişkenleri
```

---

## Hata Yönetimi

Tüm API hataları `src/utils/error.ts` içindeki `getErrorMessage` fonksiyonu ile yakalanır. Bu fonksiyon hem backend'den gelen spesifik hata mesajlarını (`{ message: '...' }`) hem de Zod doğrulama hatalarını kullanıcı dostu mesajlara dönüştürür.

Örnek kullanım:
```ts
try {
  await someApiCall();
} catch (err) {
  toast.error(getErrorMessage(err));
}
```

---

## Tema Sistemi

Renkler ve genel stil ayarları `src/styles/theme.css` içinde CSS Custom Properties (değişkenler) olarak tanımlanmıştır. Dark/Light mod desteği bu değişkenler üzerinden yönetilir.
