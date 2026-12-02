# Itachi Store

Сайт пополнения игр. Товары выполняет Donix (партнёрский API), оплату покупатель переводит через свой банк (ссылка payqr.kg)
(O!Bank / Элкарт, всегда в сомах), админ подтверждает оплату кнопкой в Telegram-боте.

```
web/     сайт (React + TypeScript + Vite)
admin/   админка (React + TypeScript + Vite)
server/  API (Node.js + TypeScript, SQLite): Donix, вебхуки, курсы, Telegram-бот, вход в админку
deploy/  файлы для VPS: systemd, nginx, бэкап, обновление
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

## Подключение настоящего Donix — проверить по документации в кабинете

Формат запросов взят с публичной страницы donix.org/api, в ней нет всех деталей. Когда будет доступ:

- базовый адрес API → `DONIX_BASE_URL`;
- поля запроса `/validate` и `/order` (сейчас отправляем `sku`, `uid`, `server`/`zone`, `external_id`) —
  `server/src/donix.ts`;
- как называются SKU игр в `/products` — префиксы в `server/src/games.ts`;
- адрес вебхука для кабинета: `https://ВАШ-ДОМЕН/api/webhooks/donix` (работает только на сервере с доменом, не локально).

## Команды бота

`/orders` · `/problems` · `/order КОД` · `/balance` · `/stats` · `/rates` · `/markup 12` · `/sync` ·
`/promo КОД 5 [лимит]` · `/promo_off КОД` · суперадмин: `/admins` · `/addadmin ID имя` · `/deladmin ID`

## Деплой

```
https://faapay-shop.netlify.app   web/    → Netlify
https://faapay-admin.netlify.app  admin/  → Netlify
https://itachi-api.bilimnuru.com  server/ → VPS Jino (Ubuntu)
```

Фронты ходят на `/api/...` у себя же, а Netlify проксирует это на API (файл `_redirects` создаётся при сборке
из переменной `API_ORIGIN`). Поэтому не нужен CORS, и куки админки работают как на одном домене.

### 1. Поддомен (панель Jino → домен bilimnuru.com)

«Поддомены» → «Добавить поддомен» → `itachi-api`, привязка **VPS**. DNS уже покрыт записью `*.bilimnuru.com`.
HTTPS делает прокси Jino: сертификат для поддомена он выпускает сам за 5–10 минут. На VPS приходит
обычный HTTP на порт 80, поэтому certbot на сервере не нужен.

### 2. Сервер (по SSH, от root)

На сервере уже работают другие проекты (системная Node 22, nginx, pm2), их не трогаем.
Для Itachi ставится отдельная Node 24 в `/opt/itachi/node`. API слушает порт 3100.

```bash
useradd --system --create-home --home-dir /opt/itachi --shell /usr/sbin/nologin itachi
sudo -u itachi git clone https://github.com/umarovali/itachi.git /opt/itachi/app
bash /opt/itachi/app/deploy/install-node.sh
sudo -u itachi env PATH=/opt/itachi/node/bin:$PATH npm --prefix /opt/itachi/app/server ci --omit=dev
sudo -u itachi cp /opt/itachi/app/server/.env.example /opt/itachi/app/server/.env
nano /opt/itachi/app/server/.env
```

В `.env` на сервере:

```
PORT=3100
PUBLIC_SITE_URL=https://faapay-shop.netlify.app
TRUST_PROXY=2
TELEGRAM_BOT_TOKEN=...
DONIX_API_KEY=...
DONIX_WEBHOOK_SECRET=...
SUPERADMIN_TG_ID=...
```

```bash
cp /opt/itachi/app/deploy/itachi-api.service /etc/systemd/system/
systemctl daemon-reload && systemctl enable --now itachi-api
journalctl -u itachi-api -f          # логи, здесь же /claim КОД

cp /opt/itachi/app/deploy/nginx-itachi-api.conf /etc/nginx/conf.d/itachi-api.conf
nginx -t && systemctl reload nginx
curl https://itachi-api.bilimnuru.com/api/health
```

Диск маленький — ограничить логи и включить ежедневный бэкап базы (хранятся 7 последних):

```bash
sed -i 's/^#\?SystemMaxUse=.*/SystemMaxUse=100M/' /etc/systemd/journald.conf && systemctl restart systemd-journald
(crontab -l 2>/dev/null; echo "30 3 * * * /opt/itachi/node/bin/node /opt/itachi/app/deploy/backup.mjs >> /var/log/itachi-backup.log 2>&1") | crontab -
```

Бэкапы лежат на том же диске — время от времени скачивайте `/opt/itachi/backups/` к себе.
Перенести локальную базу: остановить сервис, загрузить `itachi.db` в `/opt/itachi/app/server/data/`
(владелец `itachi`), запустить.

Обновление после `git push`: `bash /opt/itachi/app/deploy/update.sh`.

### 3. Netlify (два сайта из одного репозитория)

Add new site → Import from Git → этот репозиторий:

| Project name | Base directory | Переменные окружения |
|---|---|---|
| `faapay-shop` | `web` | `API_ORIGIN=https://itachi-api.bilimnuru.com` |
| `faapay-admin` | `admin` | `API_ORIGIN=https://itachi-api.bilimnuru.com` |

Остальное Netlify возьмёт из `netlify.toml`. Без `API_ORIGIN` сборка на Netlify падает с ошибкой — так и задумано.

### Telegram с сервера Jino заблокирован

Бот ходит в Telegram через Netlify: в проекте `faapay-admin` задана переменная `TG_RELAY_PATH` (секретный путь,
не короче 16 символов), а на сервере в `.env` — `TELEGRAM_API_BASE=https://faapay-admin.netlify.app/<TG_RELAY_PATH>`.
Без `TELEGRAM_API_BASE` бот ходит напрямую в api.telegram.org.

### 4. После запуска

- В кабинете Donix вебхук: `https://itachi-api.bilimnuru.com/api/webhooks/donix`.
- Проверить, что в логах при входе в админку виден ваш настоящий IP, а не IP Netlify
  (от этого зависят лимиты запросов). Если виден IP Netlify — написать, поправим `TRUST_PROXY`.
