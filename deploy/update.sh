#!/usr/bin/env bash
set -euo pipefail
export PATH=/opt/itachi/node/bin:$PATH
APP=/opt/itachi/app
WWW=/var/www/faapay

sudo -u itachi git -C "$APP" pull --ff-only
sudo -u itachi env PATH="$PATH" npm --prefix "$APP/server" ci --omit=dev --no-audit --no-fund

for site in web admin; do
  sudo -u itachi env PATH="$PATH" npm --prefix "$APP/$site" ci --no-audit --no-fund
  sudo -u itachi env PATH="$PATH" NODE_OPTIONS=--max-old-space-size=512 npm --prefix "$APP/$site" run build
  mkdir -p "$WWW"
  rm -rf "$WWW/$site.new"
  cp -r "$APP/$site/dist" "$WWW/$site.new"
  chmod -R a+rX "$WWW/$site.new"
  rm -rf "$WWW/$site.old"
  if [ -d "$WWW/$site" ]; then mv "$WWW/$site" "$WWW/$site.old"; fi
  mv "$WWW/$site.new" "$WWW/$site"
  rm -rf "$WWW/$site.old" "$APP/$site/node_modules"
done
sudo -u itachi env PATH="$PATH" npm cache clean --force >/dev/null 2>&1 || true

mkdir -p /var/log/itachi
cp "$APP/deploy/logrotate-itachi" /etc/logrotate.d/itachi-api
cp "$APP/deploy/itachi-api.service" /etc/systemd/system/itachi-api.service
systemctl daemon-reload
systemctl restart itachi-api
sleep 2
systemctl --no-pager --lines=0 status itachi-api
echo
tail -n 15 /var/log/itachi/api.log || true
df -h / | tail -n 1
