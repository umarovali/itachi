import { randomBytes } from "node:crypto";

const TTL_MS = 15 * 60_000;
const links = new Map<string, { file: string; expires: number }>();

setInterval(() => {
  const now = Date.now();
  for (const [k, v] of links) if (v.expires < now) links.delete(k);
}, 60_000).unref();

export function createReceiptLink(file: string): string {
  const token = randomBytes(24).toString("base64url");
  links.set(token, { file, expires: Date.now() + TTL_MS });
  return token;
}

export function resolveReceiptLink(token: string): string | null {
  const link = links.get(token);
  if (!link || link.expires < Date.now()) return null;
  return link.file;
}
