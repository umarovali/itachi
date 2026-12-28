import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { games, type Game } from "../data/games";
import { useI18n } from "../lib/i18n";
import { useGames } from "../lib/store";

const MIN_CHARS = 3;

// Как игры пишут на разных языках: латиница (en, uz) и кириллица (ru, ky, kk), включая частые варианты написания
const ALIASES: Record<string, string[]> = {
  "free-fire": ["free fire", "free fire max", "фри фаер", "фри файр", "фри фаир", "фри фаэр", "фри фейр"],
  pubg: ["pubg mobile", "pabg", "пубг", "пабг", "пабж", "пубж", "пубг мобайл", "пабг мобайл", "пубг мобил"],
  "mobile-legends": ["mobile legends", "mobile legends bang bang", "mlbb", "млбб", "мобайл легендс", "мобайл ледженс", "мобил легендс", "мобайл легенд", "мобла"],
  roblox: ["roblox", "роблокс", "роблох", "роблакс"],
  "genshin-impact": ["genshin impact", "геншин импакт", "геншин", "генщин"],
  "standoff-2": ["standoff 2", "standoff", "стандофф", "стандоф", "стендофф", "стендоф", "стэндофф"],
  "lords-mobile": ["lords mobile", "лордс мобайл", "лордс", "лорд мобайл"],
  steam: ["steam", "стим", "стим кошелек", "steam wallet"],
  telegram: ["telegram", "телеграм", "телеграмм", "тг", "stars", "старс", "звезды", "premium", "премиум"],
  "honkai-star-rail": ["hsr", "хонкай", "хонкай стар рейл", "хонкай стар рейлл", "хср", "стар рейл", "старрейл"],
  "zenless-zone-zero": ["zzz", "зенлесс", "зенлес зон зеро", "ззз"],
  "magic-chess": ["mcgg", "мэджик чесс", "меджик чесс", "мэджик чес", "магик чесс", "магическии шахматы"],
  "where-winds-meet": ["wwm", "веа виндс мит", "вэа виндс мит", "где встречаются ветра", "ветра"],
  "whiteout-survival": ["wos", "ваитаут", "вайтаут сурвайвал", "вайтаут"],
  "love-and-deepspace": ["lads", "лав энд дипспейс", "лав анд дипспейс", "дипспейс", "любовь и глубокий космос"],
  "oxide-survival-island": ["оксид", "оксайд", "оксид сурвайвал", "оксайд сурвайвал айленд"],
  "super-sus": ["supersus", "супер сус", "суперсас", "супер сас"],
  grandmobile: ["grandmobile", "grand mobile", "гранд мобайл", "грандмобайл", "гранд мобаил", "гранд"],
  "watcher-of-realms": ["wor", "вотчер оф реалмс", "вочер оф реалмс", "хранитель миров"],
  zepeto: ["зепето", "зепетто", "zems"],
};

/** Нижний регистр, ё→е, без пробелов, дефисов и апострофов: «Фри-фаер» = «фрифаер» */
const norm = (s: string) => s.toLowerCase().replace(/ё/g, "е").replace(/[^\p{L}\p{N}]+/gu, "");

// для каждого названия — целиком и по отдельным словам: ищем совпадение с начала слова («leg» → Legends, но «gen» не находит Legends)
const keysOf = (name: string) => [norm(name), ...name.split(/[\s-]+/).map(norm)].filter(Boolean);
const INDEX = games.map((g) => ({ game: g, keys: [g.title, g.shortTitle, g.slug, ...(ALIASES[g.slug] ?? [])].flatMap(keysOf) }));

export function searchGames(query: string): Game[] {
  const q = norm(query);
  if (q.length < MIN_CHARS) return [];
  return INDEX.filter((x) => x.keys.some((k) => k.startsWith(q))).map((x) => x.game);
}

/** Поиск игры по названию: от 3 букв, на любом языке сайта */
export default function GameSearch({ className = "", onPick }: { className?: string; onPick?: () => void }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const available = useGames();
  const results = useMemo(() => searchGames(query).filter((g) => available.includes(g)), [query, available]);
  const ready = norm(query).length >= MIN_CHARS;

  useEffect(() => setActive(0), [query]);
  useEffect(() => { setOpen(false); setQuery(""); }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const pick = (g: Game) => {
    setOpen(false);
    setQuery("");
    onPick?.();
    navigate(`/${g.slug}`);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { setOpen(false); return; }
    if (!results.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((i) => (i + 1) % results.length); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => (i - 1 + results.length) % results.length); }
    if (e.key === "Enter") { e.preventDefault(); pick(results[active]); }
  };

  const showList = open && query.trim().length > 0;

  return (
    <div className={`game-search ${showList ? "game-search--open" : ""} ${className}`} ref={root}>
      <svg className="game-search__icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        type="search"
        className="game-search__input"
        placeholder={t("search.ph")}
        aria-label={t("search.ph")}
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && results.length ? `${listId}-${active}` : undefined}
        autoComplete="off"
        spellCheck={false}
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKey}
      />
      {showList && (
        <div className="game-search__drop" id={listId} role="listbox">
          {!ready && <p className="game-search__note">{t("search.hint")}</p>}
          {ready && !results.length && <p className="game-search__note">{t("search.empty")}</p>}
          {results.map((g, i) => (
            <button
              key={g.slug}
              id={`${listId}-${i}`}
              type="button"
              role="option"
              aria-selected={i === active}
              className={`game-search__item ${i === active ? "is-active" : ""}`}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(g)}
            >
              <img src={g.iconUrl} alt="" width={36} height={36} loading="lazy" />
              <span>{g.title}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
