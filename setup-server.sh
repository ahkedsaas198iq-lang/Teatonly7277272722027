#!/bin/bash
# سكربت إعداد السيرفر - شغله مرة وحدة بس على الـ VPS
set -e

echo "=== بدء إعداد السيرفر ==="

# تحديث النظام
apt update && apt upgrade -y

# تثبيت الأدوات الأساسية
apt install -y git nginx curl ufw

# إعداد جدار الحماية
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable

# إنشاء مجلد المشروع
mkdir -p /var/www/calculator
cd /var/www/calculator
git clone https://github.com/ahkedsaas198iq-lang/Teatonly7277272722027.git . || git pull

# إعداد Nginx
cat > /etc/nginx/sites-available/calculator << 'EOF'
server {
    listen 80 default_server;
    listen [::]:80 default_server;

    root /var/www/calculator;
    index index.html;

    server_name _;

    location / {
        try_files $uri $uri/ =404;
    }
}
EOF

# تفعيل الموقع
ln -sf /etc/nginx/sites-available/calculator /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx
systemctl enable nginx

echo "=== الإعداد اكتمل! ==="
echo "الموقع شغال على: http://$(curl -s ifconfig.me)"
