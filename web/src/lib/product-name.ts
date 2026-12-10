import { currentLocale, tr } from "./i18n";

// Названия товаров приходят из каталога Donix на смеси языков («110 💎», «60 кристаллов», «Weekly Voucher»).
// Здесь они приводятся к языку сайта: количество + единица с правильным окончанием, известные наборы — по словарю.

type Unit = "diamond" | "crystal" | "month";

/** Слово-единица с правильной формой для числа n: «1 алмаз», «3 алмаза», «5 алмазов» */
export function unitWord(unit: Unit, n: number): string {
  const forms = tr(`unit.${unit}`).split("|");
  if (forms.length === 1) return forms[0];
  const cat = new Intl.PluralRules(currentLocale()).select(n);
  if (forms.length === 2) return cat === "one" ? forms[0] : forms[1]; // en: one / other
  return cat === "one" ? forms[0] : cat === "few" ? forms[1] : forms[2]; // ru: one / few / many
}

const UNIT_PATTERNS: Array<[RegExp, Unit]> = [
  [/^(💎|алмаз|diamond|olmos|almaz)/i, "diamond"],
  [/^(кристалл|genesis|crystal|kristall)/i, "crystal"],
];

// Известные наборы и подписки (ключ — название в нижнем регистре)
const NAMED: Array<[RegExp, string]> = [
  [/^weekly lite( voucher)?$/i, "pn.weeklyLite"],
  [/^weekly voucher$/i, "pn.weekly"],
  [/^monthly voucher$/i, "pn.monthly"],
  [/^weekly diamond pass$/i, "pn.weeklyDiamondPass"],
  [/^welkin moon$/i, "pn.welkin"],
];

/** Название товара на языке сайта */
export function localizeProductName(raw: string): string {
  const name = raw.trim();
  for (const [re, key] of NAMED) if (re.test(name)) return tr(key);
  const pack = /^weekly deal pack\s*(\d+)$/i.exec(name);
  if (pack) return tr("pn.weeklyDealPack", { n: pack[1] });

  const m = /^(\d[\d\s]*)\s*(.+)$/u.exec(name);
  if (m) {
    const n = Number(m[1].replace(/\s/g, ""));
    for (const [re, unit] of UNIT_PATTERNS) if (re.test(m[2])) return `${m[1].trim()} ${unitWord(unit, n)}`;
  }
  return name; // UC, Robux, Gold и прочие игровые валюты пишутся одинаково на всех языках
}
