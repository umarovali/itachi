#!/usr/bin/env bash
set -euo pipefail
shopt -s nullglob
trap 'echo; echo "ОШИБКА на строке $LINENO. Ничего больше не делайте, пришлите этот вывод."' ERR

OLD=/opt/itachi
NEW=/opt/faapay
SAFE=/root/faapay-migrate-$(date +%Y%m%d-%H%M%S)

[ "$(id -u)" = 0 ] || { echo "Запускать от root"; exit 1; }
[ -d "$OLD" ] || { echo "$OLD не найден — уже перенесено?"; exit 1; }
[ ! -e "$NEW" ] || { echo "$NEW уже существует"; exit 1; }
id itachi >/dev/null
! id faapay >/dev/null 2>&1 || { echo "Пользователь faapay уже существует"; exit 1; }

echo "== 1. Резервная копия в $SAFE"
mkdir -p "$SAFE"
"$OLD/node/bin/node" "$OLD/app/deploy/backup.mjs" "$OLD/app/server/data/itachi.db" "$SAFE" 100
cp -a "$OLD/app/server/data" "$SAFE/data"
cp -a "$OLD/app/server/.env" "$SAFE/env"
crontab -l > "$SAFE/crontab" 2>/dev/null || true

echo "== 2. Остановка itachi-api"
systemctl stop itachi-api
systemctl disable itachi-api
rm -f /etc/systemd/system/itachi-api.service /etc/logrotate.d/itachi-api

echo "== 3. Перенос $OLD -> $NEW, пользователь itachi -> faapay"
mv "$OLD" "$NEW"
usermod -l faapay itachi
groupmod -n faapay itachi
usermod -d "$NEW" faapay

echo "== 4. База"
cd "$NEW/app/server/data"
for ext in "" -wal -shm; do
  if [ -e "itachi.db$ext" ]; then mv "itachi.db$ext" "faapay.db$ext"; fi
done
sed -i 's#itachi\.db#faapay.db#g; s#/opt/itachi#/opt/faapay#g' "$NEW/app/server/.env"
if [ -d "$NEW/backups" ]; then
  cd "$NEW/backups"
  for f in itachi-*.db; do mv "$f" "faapay-${f#itachi-}"; done
fi

echo "== 5. Логи и cron"
mkdir -p /var/log/faapay
if [ -d /var/log/itachi ]; then
  for f in /var/log/itachi/*; do mv "$f" /var/log/faapay/; done
  rmdir /var/log/itachi || true
fi
if [ -e /var/log/itachi-backup.log ]; then mv /var/log/itachi-backup.log /var/log/faapay-backup.log; fi
if crontab -l >/dev/null 2>&1; then
  crontab -l | sed 's#/opt/itachi#/opt/faapay#g; s#itachi-backup\.log#faapay-backup.log#g' | crontab -
fi

echo "== 6. Сервис faapay-api"
cp "$NEW/app/deploy/faapay-api.service" /etc/systemd/system/faapay-api.service
systemctl daemon-reload
systemctl enable faapay-api
bash "$NEW/app/deploy/update.sh"

echo
echo "Готово. Копия данных до переноса: $SAFE"
