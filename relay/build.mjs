import { mkdirSync, writeFileSync } from "node:fs";

const secret = (process.env.TG_RELAY_PATH ?? "").trim();
const site = (process.env.SITE_ORIGIN ?? "https://admin.faapay.shop").trim().replace(/\/$/, "");

if (!/^[A-Za-z0-9_-]{16,}$/.test(secret)) {
  console.error("TG_RELAY_PATH: только латиница, цифры, _ и -, не короче 16 символов");
  process.exit(1);
}

mkdirSync("dist", { recursive: true });
writeFileSync(
  "dist/_redirects",
  [`/${secret}/*  https://api.telegram.org/:splat  200`, `/api/tg-file/*  ${site}/api/tg-file/:splat  200`, ""].join("\n"),
);
writeFileSync("dist/404.html", "Not found\n");
console.log(`relay: Telegram + чеки → ${site}`);
