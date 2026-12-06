#!/usr/bin/env bash
set -euo pipefail
export PATH=/opt/itachi/node/bin:$PATH
sudo -u itachi git -C /opt/itachi/app pull --ff-only
sudo -u itachi env PATH="$PATH" npm --prefix /opt/itachi/app/server ci --omit=dev
mkdir -p /var/log/itachi
cp /opt/itachi/app/deploy/logrotate-itachi /etc/logrotate.d/itachi-api
cp /opt/itachi/app/deploy/itachi-api.service /etc/systemd/system/itachi-api.service
systemctl daemon-reload
systemctl restart itachi-api
sleep 2
systemctl --no-pager --lines=0 status itachi-api
echo
tail -n 15 /var/log/itachi/api.log || true
