import { mkdirSync, readdirSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const [dbPath = "/opt/faapay/app/server/data/faapay.db", dir = "/opt/faapay/backups", keep = "7"] = process.argv.slice(2);

mkdirSync(dir, { recursive: true });
const target = join(dir, `faapay-${new Date().toISOString().slice(0, 10)}.db`);
try {
  unlinkSync(target);
} catch {}
new DatabaseSync(dbPath).exec(`VACUUM INTO '${target.replaceAll("'", "''")}'`);

const old = readdirSync(dir).filter((f) => /^faapay-\d{4}-\d{2}-\d{2}\.db$/.test(f)).sort().reverse().slice(Number(keep));
for (const f of old) unlinkSync(join(dir, f));
console.log(`backup: ${target}, удалено старых: ${old.length}`);
