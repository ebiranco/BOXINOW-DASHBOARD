# BOXINOW - پلتفرم مدیریت باکس تحویل هوشمند

[![Next.js](https://img.shields.io/badge/Next.js-14-black)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-38bdf8)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Database-green)](https://supabase.com/)

---

## نصب سریع

### روش ۱: Vercel (پیشنهادی)
1. این ریپازیتوری را Fork کنید
2. در [Vercel](https://vercel.com) پروژه جدید بسازید
3. متغیرهای محیطی را تنظیم کنید
4. Deploy کنید

### روش ۲: VPS شخصی
```bash
curl -sL https://raw.githubusercontent.com/YOUR_USERNAME/boxinow/main/install.sh | sudo bash
```

### روش ۳: نصب محلی
```bash
git clone https://github.com/YOUR_USERNAME/boxinow.git
cd boxinow/frontend
npm install
npm run dev
```

---

## راهنمای فارسی

**[HELP.md](./HELP.md)** - راهنمای کامل نصب و استقرار به فارسی

---

## ساختار پروژه

```
BOXINOW/
├── frontend/              # داشبورد Next.js
│   ├── src/
│   │   ├── app/           # صفحات App Router
│   │   ├── components/    # کامپوننت‌ها
│   │   ├── lib/           # ابزارها
│   │   ├── hooks/         # هوک‌ها
│   │   └── types/         # تایپ‌ها
│   └── package.json
├── backend/
│   ├── supabase/          # مایگریشن‌ها
│   └── ingestion-service/ # سرویس MQTT
├── firmware/
│   ├── box/               # فرم‌افزار ESP32-S3
│   └── helmet/            # فرم‌افزار کلاه‌خود
├── infra/                 # Docker و زیرساخت
├── IMG/                   # تصاویر
├── install.sh             # اسکریپت نصب VPS
├── HELP.md                # راهنمای فارسی
└── DESIGN.md              # سیستم طراحی
```

---

## قابلیت‌ها

| قابلیت | توضیح |
|--------|-------|
| داشبورد فرماندهی | نمای بلادرنگ ناوگان |
| نقشه سه‌بعدی | ردیابی GPS زنده |
| شبکه LoRa Mesh | اتصال جهانی باکس‌ها |
| تماس صوتی | WebRTC بین اپراتور و راننده |
| کیفیت هوا | پایش آنلاین آلودگی |
| تبلیغات | سیستم هدفمند مکانی |
| OTA | به‌روزرسانی فرم‌افزار از راه دور |

---

## فناوری‌ها

| لایه | فناوری |
|------|--------|
| فرانت‌اند | Next.js 14, React 18, TypeScript |
| UI | Tailwind CSS, shadcn/ui |
| نقشه | MapLibre GL |
| دیتابیس | PostgreSQL (Supabase) |
| MQTT | Eclipse Mosquitto |
| WebRTC | COTURN |
| فرم‌افزار | ESP32, PlatformIO |
| استقرار | Vercel / Docker |

---

## متغیرهای محیطی

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_APP_URL=https://your-domain.com
```

---

## استقرار

### Vercel
1. Fork → Vercel → Import
2. Root Directory: `frontend`
3. Build: `npm run build`
4. Environment Variables اضافه کنید

### VPS
```bash
# یک خط نصب
curl -sL https://raw.githubusercontent.com/YOUR_USERNAME/boxinow/main/install.sh | sudo bash
```

---

## لایسنس

MIT License
