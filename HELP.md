# راهنمای کامل نصب و استقرار پروژه BOXINOW

## فهرست مطالب
1. [معرفی پروژه](#1-معرفی-پروژه)
2. [ساختار پروژه](#2-ساختار-پروژه)
3. [آپلود در GitHub](#3-آپلود-در-github)
4. [استقرار در Vercel](#4-استقرار-در-vercel)
5. [نصب روی VPS شخصی](#5-نصب-روی-vps-شخصی)
6. [تنظیم دامنه](#6-تنظیم-دامنه)
7. [راه‌اندازی دیتابیس Supabase](#7-راه‌اندازی-دیتابیس-supabase)
8. [สร้างตาราง‌های دیتابیس](#8-สร้าง-表格‌های-دیتابیس)
9. [یک خط نصب](#9-یک-خط-نصب)
10. [عیب‌یابی](#10-عیب‌یابی)

---

## 1. معرفی پروژه

BOXINOW یک پلتفرم مدیریت باکس‌های تحویل هوشمند با قابلیت‌های زیر است:
- داشبورد فرماندهی بلادرنگ
- ردیابی ناوگان روی نقشه سه‌بعدی
- شبکه LoRa Mesh جهانی
- تماس صوتی WebRTC
- پایش کیفیت هوا
- سیستم تبلیغات هدفمند

---

## 2. ساختار پروژه

```
BOXINOW/
├── frontend/          # داشبورد Next.js (اصلی‌ترین بخش)
│   ├── src/           # کد منبع
│   ├── public/        # فایل‌های استاتیک
│   ├── package.json   # وابستگی‌ها
│   └── next.config.js # تنظیمات Next.js
├── backend/           # بک‌اند
│   ├── supabase/      # مایگریشن‌ها و Edge Functions
│   └── ingestion-service/ # سرویس MQTT
├── firmware/          # فرم‌افزار ESP32
│   ├── box/           # فرم‌افزار باکس
│   └── helmet/        # فرم‌افزار کلاه‌خود
├── infra/             # زیرساخت Docker
├── IMG/               # تصاویر و آیکون‌ها
├── install.sh         # اسکریپت نصب یک خطی
├── DESIGN.md          # سیستم طراحی
├── DEPLOY.md          # راهنمای استقرار
└── README.md          # معرفی پروژه
```

### فایل‌هایی که نباید آپلود شوند:
- `node_modules/` (594 MB)
- `.next/` (376 MB)
- `.env` و `.env.local`
- `*.log`
- `.DS_Store`

---

## 3. آپلود در GitHub

### مرحله ۱: ایجاد Repository در GitHub
1. به https://github.com/new بروید
2. نام Repository: `boxinow`
3. گزینه Public را انتخاب کنید
4. Add README file را تیک بزنید
5. روی Create repository کلیک کنید

### مرحله ۲: آپلود فایل‌ها
```bash
# وارد شدن به پوشه پروژه
cd D:\PROJECT CODING ALL PROJECT\DASHBORD BOXINOW\BOXINOW

# ایجاد Git repository
git init
git add .
git commit -m "Initial commit: BOXINOW MVP"

# اتصال به GitHub
git remote add origin https://github.com/YOUR_USERNAME/boxinow.git
git branch -M main
git push -u origin main
```

### نکته مهم:
فایل `.gitignore` از آپلود فایل‌های غیرضروری جلوگیری می‌کند.

---

## 4. استقرار در Vercel

### مرحله ۱: اتصال GitHub به Vercel
1. به https://vercel.com بروید
2. با GitHub وارد شوید
3. روی "Add New Project" کلیک کنید
4. ریپازیتوری `boxinow` را انتخاب کنید

### مرحله ۲: تنظیمات Build
```
Framework Preset: Next.js
Root Directory: frontend
Build Command: npm run build
Output Directory: .next
Install Command: npm install
```

### مرحله ۳: متغیرهای محیطی
در بخش Environment Variables مقادیر زیر را اضافه کنید:
```
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
NEXT_PUBLIC_APP_URL=https://your-domain.vercel.app
```

### مرحله ۴: استقرار
روی "Deploy" کلیک کنید. پس از 2-3 دقیقه پروژه آماده است.

### دامنه سفارشی در Vercel:
1. در پنل Vercel به Settings > Domains بروید
2. دامنه خود را اضافه کنید
3. DNS را تنظیم کنید:
   - Type: A
   - Name: @
   - Value: 76.76.21.21
   - Type: CNAME
   - Name: www
   - Value: cname.vercel-dns.com

---

## 5. نصب روی VPS شخصی

### پیش‌نیازها:
- سرور Ubuntu 22.04 LTS
- حداقل 2GB RAM
- دسترسی Root
- دامنه متصل به IP سرور

### روش ۱: نصب با یک خط دستور
```bash
curl -sL https://raw.githubusercontent.com/YOUR_USERNAME/boxinow/main/install.sh | sudo bash
```

### روش ۲: نصب دستی
```bash
# ۱. آپدیت سیستم
sudo apt update && sudo apt upgrade -y

# ۲. نصب Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# ۳. نصب Nginx
sudo apt install -y nginx

# ۴. نصب Certbot (SSL)
sudo apt install -y certbot python3-certbot-nginx

# ۵. کلون کردن پروژه
cd /var/www
sudo git clone https://github.com/YOUR_USERNAME/boxinow.git
cd boxinow/frontend

# ۶. نصب وابستگی‌ها
sudo npm install

# ۷. ایجاد فایل محیطی
sudo nano .env.local
# محتوا:
# NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
# NEXT_PUBLIC_SUPABASE_ANON_KEY=your_key
# NEXT_PUBLIC_APP_URL=https://your-domain.com

# ۸. بیلد پروژه
sudo npm run build

# ۹. تنظیم Nginx
sudo nano /etc/nginx/sites-available/boxinow
# محتوا:
# server {
#     listen 80;
#     server_name your-domain.com;
#     location / {
#         proxy_pass http://localhost:3000;
#         proxy_http_version 1.1;
#         proxy_set_header Upgrade $http_upgrade;
#         proxy_set_header Connection 'upgrade';
#         proxy_set_header Host $host;
#         proxy_set_header X-Real-IP $remote_addr;
#         proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
#         proxy_set_header X-Forwarded-Proto $scheme;
#     }
# }

sudo ln -sf /etc/nginx/sites-available/boxinow /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx

# ۱۰. تنظیم SSL
sudo certbot --nginx -d your-domain.com

# ۱۱. ایجاد سرویس systemd
sudo nano /etc/systemd/system/boxinow.service
# محتوا:
# [Unit]
# Description=BOXINOW Dashboard
# After=network.target
# [Service]
# Type=simple
# User=root
# WorkingDirectory=/var/www/boxinow/frontend
# ExecStart=/usr/bin/npm start
# Restart=on-failure
# RestartSec=10
# Environment=NODE_ENV=production
# Environment=PORT=3000
# [Install]
# WantedBy=multi-user.target

sudo systemctl daemon-reload
sudo systemctl enable boxinow
sudo systemctl start boxinow
```

---

## 6. تنظیم دامنه

### تنظیم DNS در Registrar (مثلاً Namecheap, GoDaddy):
```
Type    Name    Value
A       @       YOUR_SERVER_IP
CNAME   www     YOUR_SERVER_IP
```

### بررسی DNS:
```bash
dig your-domain.com
nslookup your-domain.com
```

### تنظیم SSL با Let's Encrypt:
```bash
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
```

### تمدید خودکار SSL:
```bash
sudo certbot renew --dry-run
```

---

## 7. راه‌اندازی دیتابیس Supabase

### مرحله ۱: ایجاد پروژه در Supabase
1. به https://supabase.com بروید
2. Sign up با GitHub
3. روی "New Project" کلیک کنید
4. نام پروژه: `boxinow`
5. رمز عبور دیتابیس را یادداشت کنید
6. منطقه: را نزدیک‌ترین به کاربران انتخاب کنید

### مرحله ۲: دریافت API Keys
در پنل Supabase به Settings > API بروید:
- `Project URL`: `https://xxxx.supabase.co`
- `anon public key`: `eyJhbGciOi...`

### مرحله ۳: اتصال از طریق SQL Editor
1. در پنل Supabase به SQL Editor بروید
2. فایل مایگریشن را کپی و اجرا کنید:

```sql
-- اجرای محتوای فایل backend/supabase/migrations/001_initial_schema.sql
-- اجرای محتوای فایل backend/supabase/migrations/002_functions.sql
```

### مرحله ۴: فعال‌سازی Realtime
1. در پنل Supabase به Database > Replication بروید
2. جداول زیر را فعال کنید:
   - `boxes`
   - `orders`
   - `drivers`
   - `telemetry`

### مرحله ۵: فعال‌سازی Storage
1. به Storage بروید
2. Bucket جدید ایجاد کنید: `avatars`
3. Bucket جدید ایجاد کنید: `advertisements`

---

## 8. ایجاد جداول دیتابیس

### جدول boxes (باکس‌ها)
```sql
CREATE TABLE boxes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  device_id TEXT UNIQUE NOT NULL,
  status TEXT DEFAULT 'offline',
  battery_level INTEGER DEFAULT 100,
  cold_zone_temp DECIMAL(5,2) DEFAULT 0,
  hot_zone_temp DECIMAL(5,2) DEFAULT 0,
  current_lat DECIMAL(10,8),
  current_lng DECIMAL(11,8),
  speed DECIMAL(5,2) DEFAULT 0,
  heading DECIMAL(5,2) DEFAULT 0,
  signal_strength INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- فعال‌سازی RLS
ALTER TABLE boxes ENABLE ROW LEVEL SECURITY;

-- سیاست دسترسی
CREATE POLICY "Allow authenticated read" ON boxes
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow service role all" ON boxes
  FOR ALL USING (auth.role() = 'service_role');
```

### جدول drivers (رانندگان)
```sql
CREATE TABLE drivers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  status TEXT DEFAULT 'offline',
  rating DECIMAL(3,2) DEFAULT 5.0,
  total_trips INTEGER DEFAULT 0,
  box_id UUID REFERENCES boxes(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;
```

### جدول orders (سفارشات)
```sql
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT UNIQUE NOT NULL,
  customer_name TEXT,
  customer_phone TEXT,
  status TEXT DEFAULT 'pending',
  driver_id UUID REFERENCES drivers(id),
  box_id UUID REFERENCES boxes(id),
  pickup_lat DECIMAL(10,8),
  pickup_lng DECIMAL(11,8),
  delivery_lat DECIMAL(10,8),
  delivery_lng DECIMAL(11,8),
  amount DECIMAL(10,2),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
```

### جدول telemetry (تلمتری)
```sql
CREATE TABLE telemetry (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  box_id UUID REFERENCES boxes(id),
  temperature DECIMAL(5,2),
  humidity DECIMAL(5,2),
  battery_level INTEGER,
  signal_strength INTEGER,
  latitude DECIMAL(10,8),
  longitude DECIMAL(11,8),
  speed DECIMAL(5,2),
  heading DECIMAL(5,2),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE telemetry ENABLE ROW LEVEL SECURITY;

-- ایندکس برای عملکرد بهتر
CREATE INDEX idx_telemetry_box_id ON telemetry(box_id);
CREATE INDEX idx_telemetry_created_at ON telemetry(created_at DESC);
```

### جدول advertisements (تبلیغات)
```sql
CREATE TABLE advertisements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT,
  image_url TEXT,
  target_lat DECIMAL(10,8),
  target_lng DECIMAL(11,8),
  radius_km DECIMAL(5,2) DEFAULT 5,
  is_active BOOLEAN DEFAULT true,
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE advertisements ENABLE ROW LEVEL SECURITY;
```

### جدول mesh_network (شبکه Mesh)
```sql
CREATE TABLE mesh_network (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_box_id UUID REFERENCES boxes(id),
  target_box_id UUID REFERENCES boxes(id),
  signal_strength INTEGER,
  latency_ms INTEGER,
  is_active BOOLEAN DEFAULT true,
  last_seen TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE mesh_network ENABLE ROW LEVEL SECURITY;
```

---

## 9. یک خط نصب

### روی VPS (Ubuntu 22.04):
```bash
curl -sL https://raw.githubusercontent.com/YOUR_USERNAME/boxinow/main/install.sh | sudo bash
```

### یا با اطلاعات از پیش تنظیم شده:
```bash
DOMAIN=boxinow.yourdomain.com \
SUPABASE_URL=https://xxxx.supabase.co \
SUPABASE_KEY=eyJhbGciOi... \
REPO_URL=https://github.com/YOUR_USERNAME/boxinow.git \
bash install.sh
```

---

## 10. عیب‌یابی

### مشکل: پورت 3000 اشغال است
```bash
sudo lsof -i :3000
sudo kill -9 PID
```

### مشکل: Nginx 502 Bad Gateway
```bash
sudo systemctl status boxinow
sudo journalctl -u boxinow -f
```

### مشکل: SSL Certificate
```bash
sudo certbot renew
sudo systemctl reload nginx
```

### مشکل: دیتابیس متصل نمی‌شود
1. بررسی کنید URL و Key درست هستند
2. بررسی کنید RLS فعال است
3. بررسی کنید جداول ساخته شده‌اند

### دستورات مفید:
```bash
# وضعیت سرویس
sudo systemctl status boxinow

# ریستارت سرویس
sudo systemctl restart boxinow

# لاگ‌ها
sudo journalctl -u boxinow -f

# تست Nginx
sudo nginx -t

# تمدید SSL
sudo certbot renew
```

---

## اطلاعات تماس

- **GitHub Issues**: https://github.com/YOUR_USERNAME/boxinow/issues
- **Email**: your-email@example.com

---

## لایسنس

MIT License - استفاده آزاد
