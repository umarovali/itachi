# FaaPay

Сайт пополнения игр. Товары выполняет Donix (партнёрский API), оплату покупатель переводит через свой банк (ссылка payqr.kg)
(O!Bank / Элкарт, всегда в сомах), админ подтверждает оплату кнопкой в Telegram-боте.

```
web/     сайт (React + TypeScript + Vite)
admin/   админка (React + TypeScript + Vite)
server/  API (Node.js + TypeScript, SQLite): Donix, вебхуки, курсы, Telegram-бот, вход в админку
deploy/  файлы для VPS: systemd, nginx, бэкап, обновление
relay/   мост к Telegram на Netlify (только пересылка, без страниц)
```

## Запуск

Нужен Node.js 23.6 или новее.

```bash
npm run install:all          # один раз
cp server/.env.example server/.env   # один раз, потом заполнить
npm run dev                  # сервер (3000) + сайт (http://localhost:5173) + админка (http://localhost:5174)
```

## Настройка `server/.env`

| Что | Где взять |
|---|---|
| `TELEGRAM_BOT_TOKEN` | @BotFather → /newbot |
| `DONIX_API_KEY` | кабинет Donix → «Настройки API» → «Создать API-ключ». Пока пусто — Donix в **тестовом режиме** |
| `DONIX_WEBHOOK_SECRET` | там же, секрет вебхука |
| `DONIX_BASE_URL` | сверьте с документацией Donix (по умолчанию `https://back.donix.org/api/partner/v1`) |
| `MARKUP_PERCENT` | ваша наценка, % (меняется и в боте: `/markup 12`) |

После изменения `.env` сервер нужно перезапустить.

## Админы

- **Суперадмин — всегда один.** При первом запуске сервер печатает в консоль `/claim КОД` — отправьте это боту.
- Суперадмин добавляет админов: человек пишет боту `/start` → суперадмину приходит кнопка «➕ Сделать админом»
  (или `/addadmin ID имя`, `/deladmin ID`, `/admins`).
- **Вход в админку** — без пароля: «Войти через Telegram» → бот спрашивает «Подтвердить вход?» → «✅ Да, это я».
  Сессия живёт 7 дней. Удалённый админ теряет доступ сразу.

## Как проходит заказ

1. Покупатель выбирает пакет, вводит ID → сервер проверяет его через Donix `/validate`.
2. Сервер считает цену: `цена Donix ($) × (1 + наценка) × курс сома`, это и есть сумма к оплате.
   30 минут на оплату. Перевод находим по чеку и имени отправителя.
3. Покупатель переводит, **прикрепляет чек (скриншот или PDF)**, пишет имя отправителя, жмёт «Я оплатил» →
   бот присылает чек и карточку с кнопками ✅ / ❌ (то же самое — в админке). Чеки лежат в `server/data/receipts/`
   и доступны только админам.
4. ✅ → заказ уходит в Donix → вебхук `completed` → покупатель видит «Готово» на сайте (`/order/КОД`).
5. Ошибка Donix (нет баланса, failed, refunded) → тревога в боте, кнопки «Повторить» / «Вернул деньги».

## Тестовый режим Donix

Пока нет `DONIX_API_KEY`: тестовый каталог, тестовый баланс 50 $, заказы «выполняются» через 5 секунд.
UID, оканчивающийся на `0`, имитирует ошибку Donix (`failed`).

## Donix API

Документация: https://partner.donix.org/developer/docs

- запросы к Donix — `server/src/donix.ts`; в `/validate` и `/order` уходят `sku`, `uid`, `external_id` и `server`,
  если у товара в `/products` есть поле `server`;
- товары с `orderable: false` (выдача кодом, своя сумма) в каталог не попадают;
- если Donix начал требовать сервер у игры, где у нас нет такого поля, её товары скрываются, а в логе будет предупреждение;
- новая игра: `server/src/games.ts` (slug, название или префикс SKU, поля), тип товара в `server/src/catalog.ts`,
  `web/src/data/games.ts`, переводы в `web/src/i18n/`, название в `admin/src/api.ts`;
- адрес вебхука для кабинета: `https://ВАШ-ДОМЕН/api/webhooks/donix` (работает только на сервере с доменом, не локально).

## Команды бота

`/orders` · `/problems` · `/order КОД` · `/balance` · `/stats` · `/rates` · `/markup 12` · `/sync` ·
`/promo КОД 5 [лимит]` · `/promo_off КОД` · суперадмин: `/admins` · `/addadmin ID имя` · `/deladmin ID`

## Деплой

Всё живёт на одном VPS Jino (Ubuntu), nginx раздаёт собранные фронты и проксирует `/api` на сервер:

```
https://faapay.shop         web/    → /var/www/faapay/web    (www.faapay.shop → сюда же)
https://admin.faapay.shop   admin/  → /var/www/faapay/admin
https://faapay.shop/api/…   server/ → 127.0.0.1:3100
```

Фронты ходят на `/api/...` у себя же, поэтому не нужен CORS и куки админки работают как на одном домене.

### 1. Домен (панель Jino → faapay.shop)

Привязать к **VPS** сам домен `faapay.shop` и поддомены `www` и `admin` (вкладка «Поддомены» → «Добавить
поддомен», привязка VPS). DNS-записи Jino ставит сам. HTTPS делает прокси Jino: сертификаты выпускаются
сами за 5–10 минут, на VPS приходит обычный HTTP на порт 80, certbot не нужен.

### 2. Сервер (по SSH, от root)

На сервере уже работают другие проекты (системная Node 22, nginx, pm2), их не трогаем.
Для FaaPay ставится отдельная Node 24 в `/opt/faapay/node`. API слушает порт 3100.

Первая установка:

```bash
useradd --system --create-home --home-dir /opt/faapay --shell /usr/sbin/nologin faapay
sudo -u faapay git clone https://github.com/umarovali/itachi.git /opt/faapay/app
bash /opt/faapay/app/deploy/install-node.sh
sudo -u faapay cp /opt/faapay/app/server/.env.example /opt/faapay/app/server/.env
nano /opt/faapay/app/server/.env
```

В `.env` на сервере:

```
PORT=3100
PUBLIC_SITE_URL=https://faapay.shop
TRUST_PROXY=2
TELEGRAM_BOT_TOKEN=...
DONIX_API_KEY=...
DONIX_WEBHOOK_SECRET=...
SUPERADMIN_TG_ID=...
```

```bash
cp /opt/faapay/app/deploy/faapay-api.service /etc/systemd/system/
systemctl daemon-reload && systemctl enable faapay-api
bash /opt/faapay/app/deploy/update.sh        # соберёт сайт и админку, запустит API

cp /opt/faapay/app/deploy/nginx-faapay.conf /etc/nginx/conf.d/faapay.conf
nginx -t && systemctl reload nginx
curl https://faapay.shop/api/health
```

Диск маленький — ограничить логи и включить ежедневный бэкап базы (хранятся 7 последних):

```bash
sed -i 's/^#\?SystemMaxUse=.*/SystemMaxUse=100M/' /etc/systemd/journald.conf && systemctl restart systemd-journald
(crontab -l 2>/dev/null; echo "30 3 * * * /opt/faapay/node/bin/node /opt/faapay/app/deploy/backup.mjs >> /var/log/faapay-backup.log 2>&1") | crontab -
```

Бэкапы лежат на том же диске — время от времени скачивайте `/opt/faapay/backups/` к себе.

### Обновление после `git push`

```bash
bash /opt/faapay/app/deploy/update.sh
```

Скрипт забирает код, обновляет зависимости сервера, собирает `web` и `admin`, подменяет файлы в `/var/www/faapay`
(без простоя), удаляет `node_modules` фронтов, чтобы не занимать диск, и перезапускает API. В конце печатает
свободное место на диске. Если поменялся `deploy/nginx-faapay.conf` — скопировать его заново и `nginx -t && systemctl reload nginx`.

### Telegram (мост через Netlify)

С серверов Jino Telegram и Cloudflare Workers недоступны (таймаут), а Netlify доступен. Поэтому бот ходит в Telegram
через Netlify-проект из папки `relay/`: там нет страниц, только пересылка `/<TG_RELAY_PATH>/*` → `api.telegram.org`
и `/api/tg-file/*` → сайт (по этим ссылкам Telegram забирает чеки).

1. Netlify → проект (сейчас `faapay-admin`) → Project configuration → Build & deploy → Base directory: `relay`.
2. Environment variables: `TG_RELAY_PATH` — случайная строка не короче 16 символов (латиница, цифры, `_`, `-`).
   Необязательно: `SITE_ORIGIN` (по умолчанию `https://admin.faapay.shop`).
3. Deploys → Trigger deploy. Без `TG_RELAY_PATH` сборка падает — так и задумано.
4. В `server/.env`: `TELEGRAM_API_BASE=https://<проект>.netlify.app/<TG_RELAY_PATH>` и `systemctl restart faapay-api`.

Без `TELEGRAM_API_BASE` бот ходит прямо в `api.telegram.org`.

### После запуска

- В кабинете Donix вебхук: `https://faapay.shop/api/webhooks/donix`.
- Проверить, что в логах при входе в админку виден ваш настоящий IP, а не IP прокси Jino
  (от этого зависят лимиты запросов). Если виден чужой IP — поправить `TRUST_PROXY`.
