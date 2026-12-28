import { currentLocale, tr } from "./i18n";

// Названия товаров приходят из каталога Donix на смеси языков («110 💎», «60 кристаллов», «Weekly Voucher»).
// Здесь они приводятся к языку сайта: количество + единица с правильным окончанием, известные наборы — по словарю.

type Unit = "diamond" | "crystal" | "plainCrystal" | "month";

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
  [/^(кристалл|genesis|kristall)/i, "crystal"],
  [/^crystal/i, "plainCrystal"],
];

// Известные наборы и подписки (ключ — название в нижнем регистре)
const NAMED: Array<[RegExp, string]> = [
  [/^weekly lite( voucher)?$/i, "pn.weeklyLite"],
  [/^weekly voucher$/i, "pn.weekly"],
  [/^monthly voucher$/i, "pn.monthly"],
  [/^weekly diamond pass$/i, "pn.weeklyDiamondPass"],
  [/^(blessing of the )?welkin moon$/i, "pn.welkin"],
  [/\(weekly lite\)$/i, "pn.weeklyLite"],
  [/\(weekly membership\)$/i, "pn.weekly"],
  [/\(monthly membership\)$/i, "pn.monthly"],
  [/\(weekly pass\)$/i, "pn.weeklyPass"],
  [/\(twilight pass\)$/i, "pn.twilightPass"],
];

/** Название товара на языке сайта */
export function localizeProductName(raw: string): string {
  const name = raw.trim();
  for (const [re, key] of NAMED) if (re.test(name)) return tr(key);
  const pack = /^weekly deal pack\s*(\d+)$/i.exec(name);
  if (pack) return tr("pn.weeklyDealPack", { n: pack[1] });

  const first = /^(.+?)\s*\(бонус за первое пополнение\)$/i.exec(name);
  if (first) return `${localizeProductName(first[1])} (${tr("pn.firstBonus")})`;

  const sum = /^(\d+)\s*\+\s*(\d+)\s*(\D.*)$/u.exec(name);
  if (sum) for (const [re, unit] of UNIT_PATTERNS) if (re.test(sum[3])) return `${sum[1]} + ${sum[2]} ${unitWord(unit, Number(sum[2]))}`;

  const m = /^(\d[\d\s]*)\s*(.+)$/u.exec(name);
  if (m) {
    const n = Number(m[1].replace(/\s/g, ""));
    for (const [re, unit] of UNIT_PATTERNS) if (re.test(m[2])) return `${m[1].trim()} ${unitWord(unit, n)}`;
  }
  return name; // UC, Robux, Gold и прочие игровые валюты пишутся одинаково на всех языках
}
