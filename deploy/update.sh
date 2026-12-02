#!/usr/bin/env bash
set -euo pipefail
sudo -u itachi git -C /opt/itachi pull --ff-only
sudo -u itachi npm --prefix /opt/itachi/server ci --omit=dev
systemctl restart itachi-api
sleep 2
systemctl --no-pager --lines=15 status itachi-api
