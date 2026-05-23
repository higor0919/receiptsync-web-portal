#!/bin/bash
# Run this AFTER adding DNS A record: app.receiptsync.net -> 67.217.247.72
# Wait for DNS propagation first: dig +short app.receiptsync.net

set -e

echo "Checking DNS resolution..."
IP=$(dig +short app.receiptsync.net)
if [ -z "$IP" ]; then
  echo "ERROR: app.receiptsync.net does not resolve yet. Add A record first."
  exit 1
fi
echo "DNS resolves to: $IP"

echo "Obtaining SSL certificate..."
certbot certonly --nginx -d app.receiptsync.net --non-interactive --agree-tos --email receiptsync@gmail.com

echo "Updating nginx config for SSL..."
cat > /etc/nginx/sites-available/receiptsync-portal << 'NGINX'
server {
    listen 443 ssl;
    listen [::]:443 ssl;
    server_name app.receiptsync.net;

    ssl_certificate /etc/letsencrypt/live/app.receiptsync.net/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/app.receiptsync.net/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}

server {
    listen 80;
    listen [::]:80;
    server_name app.receiptsync.net;
    return 301 https://$host$request_uri;
}
NGINX

echo "Testing nginx config..."
nginx -t

echo "Reloading nginx..."
systemctl reload nginx

echo "Done! Portal is live at https://app.receiptsync.net"
