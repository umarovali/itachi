import { Navigate, useParams } from "react-router-dom";
import GameStore from "../components/GameStore";
import { findGame } from "../data/games";
import { useStore } from "../lib/store";

export default function GamePage() {
  const { slug } = useParams();
  const { catalog } = useStore();
  const game = findGame(slug);
  if (!game || (catalog && !catalog.products.some((p) => p.game === game.slug))) return <Navigate to="/" replace />;
  return (
    <div className={`page--${game.slug}`} key={game.slug}>
      <GameStore game={game} />
    </div>
  );
}
