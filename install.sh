#!/bin/bash
# ============================================
# BOXINOW - One-Line VPS Installer
# ============================================
# Usage: curl -sL https://raw.githubusercontent.com/YOUR_USERNAME/boxinow/main/install.sh | bash
# ============================================

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${CYAN}"
echo "=========================================="
echo "   BOXINOW - Smart Delivery Box Platform"
echo "   VPS Installer v1.0"
echo "=========================================="
echo -e "${NC}"

# Check root
if [ "$EUID" -ne 0 ]; then
  echo -e "${RED}[ERROR] Please run as root: sudo bash install.sh${NC}"
  exit 1
fi

# Collect inputs
read -p "$(echo -e ${YELLOW}Domain name [boxinow.yourdomain.com]: ${NC})" DOMAIN
DOMAIN=${DOMAIN:-boxinow.yourdomain.com}

read -p "$(echo -e ${YELLOW}Supabase URL: ${NC})" SUPABASE_URL
read -p "$(echo -e ${YELLOW}Supabase Anon Key: ${NC})" SUPABASE_KEY
read -p "$(echo -e ${YELLOW}GitHub Repo URL [https://github.com/YOUR_USER/boxinow]: ${NC})" REPO_URL
REPO_URL=${REPO_URL:-https://github.com/YOUR_USER/boxinow}

echo -e "${GREEN}[1/8] Installing system dependencies...${NC}"
apt update -qq
apt install -y -qq curl git nginx certbot python3-certbot-nginx nodejs npm

echo -e "${GREEN}[2/8] Installing Node.js 18.x...${NC}"
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt install -y -qq nodejs

echo -e "${GREEN}[3/8] Cloning repository...${NC}"
cd /var/www
rm -rf boxinow
git clone $REPO_URL boxinow
cd boxinow/frontend

echo -e "${GREEN}[4/8] Installing frontend dependencies...${NC}"
npm install --production=false

echo -e "${GREEN}[5/8] Creating environment file...${NC}"
cat > .env.local << EOF
NEXT_PUBLIC_SUPABASE_URL=$SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=$SUPABASE_KEY
NEXT_PUBLIC_APP_URL=https://$DOMAIN
EOF

echo -e "${GREEN}[6/8] Building frontend...${NC}"
npm run build

echo -e "${GREEN}[7/8] Configuring Nginx...${NC}"
cat > /etc/nginx/sites-available/boxinow << EOF
server {
    listen 80;
    server_name $DOMAIN;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }
}
EOF

ln -sf /etc/nginx/sites-available/boxinow /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

echo -e "${GREEN}[8/8] Setting up SSL with Let's Encrypt...${NC}"
certbot --nginx -d $DOMAIN --non-interactive --agree-tos --email admin@$DOMAIN || true

echo -e "${GREEN}[9/9] Creating systemd service...${NC}"
cat > /etc/systemd/system/boxinow.service << EOF
[Unit]
Description=BOXINOW Dashboard
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=/var/www/boxinow/frontend
ExecStart=/usr/bin/npm start
Restart=on-failure
RestartSec=10
Environment=NODE_ENV=production
Environment=PORT=3000

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable boxinow
systemctl start boxinow

echo -e "${CYAN}"
echo "=========================================="
echo -e "${GREEN}Installation Complete!${NC}"
echo "=========================================="
echo ""
echo -e "Dashboard: ${CYAN}https://$DOMAIN${NC}"
echo -e "Status:    ${CYAN}systemctl status boxinow${NC}"
echo -e "Logs:      ${CYAN}journalctl -u boxinow -f${NC}"
echo -e "Restart:   ${CYAN}systemctl restart boxinow${NC}"
echo ""
echo -e "${YELLOW}Note: Update DNS A record for $DOMAIN to point to this server IP${NC}"
echo "=========================================="
