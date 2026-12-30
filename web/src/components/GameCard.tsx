import { Link } from "react-router-dom";
import type { Game } from "../data/games";
import { trText, useI18n } from "../lib/i18n";
import { IconArrow } from "./Icons";

export default function GameCard({ game }: { game: Game }) {
  useI18n(); // перерисовка при смене языка
  return (
    <Link className={`game-card game-card--${game.accent}${game.noCover ? "" : " game-card--cover"}`} to={`/${game.slug}`} title={trText(game.description)}>
      {game.noCover ? (
        <span className="game-card__icon">
          <img src={game.iconUrl} alt={game.title} loading="lazy" />
        </span>
      ) : (
        <img className="game-card__cover" src={`/covers/${game.slug}.webp`} alt="" loading="lazy" decoding="async" />
      )}
      <span className="game-card__foot">
        <strong>{game.title}</strong>
        <span className="game-card__arrow" aria-hidden="true"><IconArrow size={16} /></span>
      </span>
    </Link>
  );
}
