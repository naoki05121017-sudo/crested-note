import { GalleryAnimalCard } from "@/app/components/gallery-animal-card";
import type { GalleryCard } from "@/lib/db/public-gallery";

export function PublicGalleryList({
  cards,
  signedIn,
}: {
  cards: GalleryCard[];
  signedIn: boolean;
}) {
  if (cards.length === 0) {
    return <p className="text-sm leading-6 text-white/40">まだ表示できる個体はありません。</p>;
  }
  return (
    <ul className="grid min-w-0 grid-cols-3 gap-2">
      {cards.map((card) => (
        <li key={card.id} className="min-w-0">
          <GalleryAnimalCard card={card} signedIn={signedIn} />
        </li>
      ))}
    </ul>
  );
}
