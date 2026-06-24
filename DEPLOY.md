# BOXINOW Deployment Guide

Step-by-step guide for deploying the BOXINOW smart food delivery box management platform.

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Clone and Setup](#2-clone-and-setup)
3. [Supabase Setup](#3-supabase-setup)
4. [MQTT Broker Setup](#4-mqtt-broker-setup)
5. [TURN Server Setup](#5-turn-server-setup)
6. [Ingestion Service Setup](#6-ingestion-service-setup)
7. [Frontend Setup](#7-frontend-setup)
8. [Firmware Flashing](#8-firmware-flashing)
9. [Testing the Full System](#9-testing-the-full-system)
10. [Production Deployment](#10-production-deployment)
11. [Scaling Notes](#11-scaling-notes)

---

## 1. Prerequisites

Install the following tools before proceeding:

| Tool | Version | Purpose |
|------|---------|---------|
| Node.js | 18+ | Frontend & ingestion service |
| Docker | 24+ | Containerized services |
| Docker Compose | 2.20+ | Multi-container orchestration |
| Supabase CLI | 1.112+ | Database migrations |
| PlatformIO | 6.1+ | ESP32 firmware compilation |
| Git | 2.40+ | Version control |

### Install Commands

```bash
# Windows (winget)
winget install OpenJS.NodeJS.LTS
winget install Docker.DockerDesktop
winget install Git.Git

# macOS (brew)
brew install node docker docker-compose git

# Linux (apt)
sudo apt update && sudo apt install nodejs npm docker.io docker-compose git
```

### Install PlatformIO

```bash
pip install platformio
```

### Install Supabase CLI

```bash
# macOS/Linux
brew install supabase/tap/supabase

# Windows
scoop bucket add supabase https://github.com/supabase/scoop-bucket
scoop install supabase
```

---

## 2. Clone and Setup

```bash
# Clone the repository
git clone https://github.com/your-org/boxinow.git
cd boxinow

# Copy environment variables
cp .env.example .env

# Edit .env with your configuration
# Use your preferred editor (VS Code, nano, vim, etc.)
code .env  # or: nano .env
```

---

## 3. Supabase Setup

### 3.1 Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Note your project URL and keys from Settings > API
3. Note your database password from Settings > Database

### 3.2 Configure Environment Variables

Update `.env` with Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-key
DATABASE_URL=postgresql://postgres:password@db.your-project.supabase.co:5432/postgres
```

### 3.3 Apply Database Migrations

```bash
# Link to your Supabase project
supabase link --project-ref your-project-ref

# Apply all migrations
supabase db push

# Verify migrations were applied
supabase migration list
```

### 3.4 Configure Authentication

1. Go to Authentication > Providers in Supabase dashboard
2. Enable Email/Password authentication
3. Configure any additional providers (Google, GitHub, etc.)
4. Set redirect URLs for your application

### 3.5 Create Storage Buckets

Create the following storage buckets in Supabase Storage:

```bash
# Using Supabase CLI or dashboard
# Buckets to create:
# - box-images (public read, authenticated write)
# - ota-firmware (private, authenticated read/write)
# - user-uploads (authenticated read/write)
```

### 3.6 Configure Row Level Security (RLS)

Ensure RLS policies are enabled for all tables. Apply policies from `supabase/migrations/` or use the dashboard.

---

## 4. MQTT Broker Setup

### 4.1 Start Mosquitto

```bash
cd infra

# Start Mosquitto broker
docker compose up -d mosquitto

# Verify it's running
docker compose logs mosquitto
```

### 4.2 Create MQTT Users

```bash
# Create password file
docker compose exec mosquitto mosquitto_passwd -c /mosquitto/config/passwd boxinow

# Add ingestion service user
docker compose exec mosquitto mosquitto_passwd /mosquitto/config/passwd ingestion-service

# Add dashboard user
docker compose exec mosquitto mosquitto_passwd /mosquitto/config/passwd dashboard

# Restart to apply changes
docker compose restart mosquitto
```

### 4.3 Generate TLS Certificates (Production)

```bash
# Create certificates directory
mkdir -p infra/mosquitto/certs

# Generate CA key and certificate
openssl genrsa -out infra/mosquitto/certs/ca.key 2048
openssl req -new -x509 -days 3650 -key infra/mosquitto/certs/ca.key \
  -out infra/mosquitto/certs/ca.crt -subj "/CN=BOXINOW CA"

# Generate server key and certificate
openssl genrsa -out infra/mosquitto/certs/server.key 2048
openssl req -new -key infra/mosquitto/certs/server.key \
  -out infra/mosquitto/certs/server.csr -subj "/CN=mosquitto.boxinow.com"
openssl x509 -req -in infra/mosquitto/certs/server.csr \
  -CA infra/mosquitto/certs/ca.crt \
  -CAkey infra/mosquitto/certs/ca.key \
  -CAcreateserial -out infra/mosquitto/certs/server.crt -days 3650

# Restart to apply TLS
docker compose restart mosquitto
```

### 4.4 Verify MQTT Connectivity

```bash
# Subscribe to test topic
mosquitto_sub -h localhost -t "box/+/telemetry" -v

# In another terminal, publish test message
mosquitto_pub -h localhost -t "box/test-box-001/telemetry" \
  -m '{"box_id":"test-box-001","temp":25.5,"battery":85}'
```

---

## 5. TURN Server Setup

### 5.1 Start COTURN

```bash
cd infra

# Start COTURN server
docker compose up -d coturn

# Verify it's running
docker compose logs coturn
```

### 5.2 Generate TURN Certificates (Production)

```bash
# Create certificates directory
mkdir -p infra/coturn/certs

# Generate TURN server certificate (can reuse Mosquitto CA)
openssl genrsa -out infra/coturn/certs/turn_server.key 2048
openssl req -new -key infra/coturn/certs/turn_server.key \
  -out infra/coturn/certs/turn_server.csr \
  -subj "/CN=turn.boxinow.com"

# Sign with your CA
openssl x509 -req -in infra/coturn/certs/turn_server.csr \
  -CA infra/mosquitto/certs/ca.crt \
  -CAkey infra/mosquitto/certs/ca.key \
  -CAcreateserial -out infra/coturn/certs/turn_server.crt -days 3650

# Restart COTURN
docker compose restart coturn
```

### 5.3 Update TURN Secret

Edit `infra/coturn/turnserver.conf` and replace `CHANGE_ME_IN_PRODUCTION` with a secure random string:

```bash
# Generate a secure secret
openssl rand -base64 32

# Update the secret in turnserver.conf
```

### 5.4 Verify TURN Connectivity

```bash
# Test TURN server
turnutils_uclient -T -u test -w test localhost
```

---

## 6. Ingestion Service Setup

### 6.1 Install Dependencies

```bash
cd apps/ingestion
npm install
```

### 6.2 Configure Environment

Update `.env` with ingestion service configuration:

```env
MQTT_BROKER_URL=mqtt://localhost:1883
MQTT_USERNAME=ingestion-service
MQTT_PASSWORD=your-ingestion-password
DATABASE_URL=your-supabase-database-url
SUPABASE_URL=your-supabase-url
SUPABASE_SERVICE_ROLE_KEY=your-service-key
```

### 6.3 Start Ingestion Service

```bash
# Development
npm run dev

# Production (via Docker)
cd infra
docker compose up -d boxinow-ingestion
```

### 6.4 Verify Ingestion

```bash
# Check logs
docker compose logs -f boxinow-ingestion

# Send test telemetry
mosquitto_pub -h localhost -t "box/test-box-001/telemetry" \
  -m '{"box_id":"test-box-001","temp":25.5,"battery":85,"lat":40.7128,"lng":-74.0060}'

# Check if data appears in Supabase
supabase db inspect
```

---

## 7. Frontend Setup

### 7.1 Install Dependencies

```bash
cd apps/web
npm install
```

### 7.2 Configure Environment

Update `.env` with frontend configuration:

```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_MAPTILER_KEY=your-maptiler-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 7.3 Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 7.4 Build for Production

```bash
npm run build
npm start
```

---

## 8. Firmware Flashing

### 8.1 Box Firmware (ESP32-S3)

```bash
cd firmware/box

# Configure WiFi credentials in src/config.h
# Configure MQTT broker address

# Build firmware
pio run -e production

# Flash via USB
pio run -e production -t upload

# Or flash OTA (if device is already connected)
# Use the OTA update endpoint
```

### 8.2 Helmet Firmware (ESP32)

```bash
cd firmware/helmet

# Configure WiFi credentials in src/config.h
# Configure MQTT broker address

# Build firmware
pio run -e production

# Flash via USB
pio run -e production -t upload
```

### 8.3 OTA Updates

Once devices are connected, firmware can be updated OTA:

1. Build new firmware: `pio run -e production`
2. Upload binary to Supabase Storage (`ota-firmware` bucket)
3. Send MQTT command to device: `box/{box_id}/ota`
4. Device downloads and applies update

---

## 9. Testing the Full System

### 9.1 Start All Services

```bash
cd infra
docker compose up -d
```

### 9.2 Verify All Services

```bash
# Check all containers are running
docker compose ps

# Check logs for each service
docker compose logs mosquitto
docker compose logs coturn
docker compose logs boxinow-ingestion
docker compose logs boxinow-frontend
```

### 9.3 Test MQTT Communication

```bash
# Terminal 1: Subscribe to all box telemetry
mosquitto_sub -h localhost -t "box/+/telemetry" -v

# Terminal 2: Subscribe to all box status
mosquitto_sub -h localhost -t "box/+/status" -v

# Terminal 3: Send test telemetry (simulate device)
mosquitto_pub -h localhost -t "box/box-001/telemetry" \
  -m '{"box_id":"box-001","temp":22.5,"humidity":65,"battery":92,"lat":14.5995,"lng":120.9842}'

# Terminal 4: Send test status
mosquitto_pub -h localhost -t "box/box-001/status" \
  -m '{"box_id":"box-001","online":true,"firmware_version":"1.0.0"}'
```

### 9.4 Test Dashboard

1. Open [http://localhost:3000](http://localhost:3000)
2. Sign in with your credentials
3. Navigate to the fleet dashboard
4. Verify the map shows device locations
5. Check real-time telemetry updates

### 9.5 Test WebRTC

1. Select a device from the dashboard
2. Initiate communication
3. Verify video/audio stream works
4. Check TURN server logs: `docker compose logs coturn`

---

## 10. Production Deployment

### 10.1 Vercel Deployment (Frontend)

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy to Vercel
cd apps/web
vercel --prod

# Configure environment variables in Vercel dashboard
# Set up custom domain
```

### 10.2 Managed Supabase

For production, use Supabase Pro plan or higher:

1. Enable point-in-time recovery
2. Configure connection pooling
3. Set up monitoring alerts
4. Enable backups

### 10.3 Production MQTT (EMQX)

For 10,000+ boxes, consider EMQX:

```yaml
# docker-compose.prod.yml
services:
  emqx:
    image: emqx/emqx:5.4
    ports:
      - "1883:1883"
      - "8883:8883"
      - "18083:18083"  # Dashboard
    volumes:
      - emqx-data:/opt/emqx/data
    environment:
      - EMQX_NAME=boxinow
      - EMQX_HOST=0.0.0.0
```

### 10.4 Production TURN Server

```yaml
# Use multiple COTURN instances behind load balancer
# Or use managed TURN service (Twilio, Metered, etc.)
```

### 10.5 Monitoring Setup

```bash
# Enable Supabase monitoring
# Set up Grafana dashboards for:
# - MQTT message throughput
# - Device connection count
# - API response times
# - Database query performance
```

### 10.6 SSL/TLS Certificates

```bash
# Use Let's Encrypt for production certificates
certbot certonly --dns-cloudflare \
  -d boxinow.com \
  -d *.boxinow.com \
  -d mqtt.boxinow.com \
  -d turn.boxinow.com \
  -d ota.boxinow.com
```

---

## 11. Scaling Notes

### From 10 to 1,000 Boxes

- Single Mosquitto instance handles ~10,000 connections
- Supabase Pro plan handles ~1,000 concurrent connections
- Monitor database connection pool usage
- Enable connection pooling in Supabase

### From 1,000 to 10,000 Boxes

**MQTT Layer:**
- Deploy EMQX cluster with 3+ nodes
- Use MQTT bridge for horizontal scaling
- Implement topic partitioning

**Database Layer:**
- Enable Supabase read replicas
- Partition telemetry tables by time and box_id
- Implement data retention policies
- Archive old telemetry to cold storage

**API Layer:**
- Deploy multiple ingestion service instances
- Implement message queue (Redis/NATS) for load balancing
- Use connection pooling (PgBouncer)

**TURN Server:**
- Deploy multiple COTURN instances
- Use DNS round-robin for load distribution
- Monitor relay port usage

**Frontend:**
- Deploy to Vercel (auto-scales)
- Enable edge caching
- Implement CDN for static assets

### From 10,000+ Boxes

- Consider full EMQX cluster deployment
- Use dedicated Supabase Enterprise plan
- Implement microservices architecture
- Deploy on Kubernetes for auto-scaling
- Use message queue (Kafka/NATS) for event streaming
- Implement data lake for analytics

---

## Troubleshooting

### Common Issues

| Issue | Solution |
|-------|----------|
| Mosquitto won't start | Check port availability: `netstat -an | grep 1883` |
| COTURN connection fails | Check firewall rules for ports 3478, 5349 |
| Frontend can't connect to Supabase | Verify `NEXT_PUBLIC_SUPABASE_URL` in `.env` |
| OTA updates fail | Check firmware encryption key matches |
| WebRTC won't connect | Verify TURN server is accessible from public IP |

### Logs Location

```bash
# Mosquitto logs
docker compose logs mosquitto

# COTURN logs
docker compose logs coturn

# Ingestion service logs
docker compose logs boxinow-ingestion

# Frontend logs
docker compose logs boxinow-frontend

# All logs
docker compose logs -f
```

---

## Support

For issues and questions:
- GitHub Issues: https://github.com/your-org/boxinow/issues
- Documentation: https://docs.boxinow.com
- Email: support@boxinow.com
