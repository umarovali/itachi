#!/usr/bin/env bash
set -euo pipefail
export PATH=/opt/itachi/node/bin:$PATH
sudo -u itachi git -C /opt/itachi/app pull --ff-only
sudo -u itachi env PATH="$PATH" npm --prefix /opt/itachi/app/server ci --omit=dev
systemctl restart itachi-api
sleep 2
systemctl --no-pager --lines=15 status itachi-api
