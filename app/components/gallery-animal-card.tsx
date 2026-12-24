"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { AnimalPhoto } from "@/app/components/animal-photo";
import { GalleryComments } from "@/app/components/gallery-comments";
import { toggleAnimalLike } from "@/app/(app)/gallery/like-actions";
import type { GalleryCard } from "@/lib/db/public-gallery";
import { SEX_LABEL } from "@/lib/db/labels";

const DOUBLE_TAP_MS = 320;

export function GalleryAnimalCard({
  card,
  signedIn,
}: {
  card: GalleryCard;
  signedIn: boolean;
}) {
  const [liked, setLiked] = useState(card.likedByMe);
  const [likeCount, setLikeCount] = useState(card.likeCount);
  const [burst, setBurst] = useState(0);
  const lastTap = useRef(0);
  const [, startTransition] = useTransition();

  function likeOnly() {
    if (!signedIn) {
      window.location.href = "/login";
      return;
    }
    setBurst((n) => n + 1);
    if (liked) return;
    const nextCount = likeCount + 1;
    setLiked(true);
    setLikeCount(nextCount);
    startTransition(async () => {
      const result = await toggleAnimalLike(card.id);
      if (result.error) {
        setLiked(false);
        setLikeCount(likeCount);
        return;
      }
      if (result.liked != null) setLiked(result.liked);
      if (result.likeCount != null) setLikeCount(result.likeCount);
    });
  }

  function toggleLike() {
    if (!signedIn) {
      window.location.href = "/login";
      return;
    }
    const nextLiked = !liked;
    const nextCount = Math.max(0, likeCount + (nextLiked ? 1 : -1));
    setLiked(nextLiked);
    setLikeCount(nextCount);
    if (nextLiked) setBurst((n) => n + 1);
    startTransition(async () => {
      const result = await toggleAnimalLike(card.id);
      if (result.error) {
        setLiked(liked);
        setLikeCount(likeCount);
        return;
      }
      if (result.liked != null) setLiked(result.liked);
      if (result.likeCount != null) setLikeCount(result.likeCount);
    });
  }

  function onPhotoPointerUp() {
    const now = Date.now();
    if (now - lastTap.current < DOUBLE_TAP_MS) {
      lastTap.current = 0;
      likeOnly();
      return;
    }
    lastTap.current = now;
  }

  const meta = [SEX_LABEL[card.sex], card.morphLabel].filter(Boolean).join(" / ");

  return (
    <article className="min-w-0">
      <div className="relative overflow-hidden rounded-[1.25rem] bg-[#efeaf0]">
        <div
          className="relative aspect-square bg-[#efeaf0]"
          onPointerUp={onPhotoPointerUp}
        >
          {card.photoUrl ? (
            <AnimalPhoto
              src={card.photoUrl}
              alt=""
              loading="lazy"
              className="pointer-events-none h-full w-full object-cover"
            />
          ) : null}
          {burst > 0 ? (
            <span key={burst} className="nc-like-burst" aria-hidden>
              ♡
            </span>
          ) : null}
        </div>
      </div>
      <div className="px-0.5 pt-1.5">
        {card.href ? (
          <Link href={card.href} className="block min-w-0 active:opacity-90">
            <p className="truncate text-sm font-bold text-white">
              {card.name}
            </p>
          </Link>
        ) : (
          <p className="truncate text-sm font-bold text-white">
            {card.name}
          </p>
        )}
        
        {card.weightG != null ? (
          <p className="text-sm font-bold tabular-nums nc-tone-mint">
            {card.weightG}g
          </p>
        ) : null}
        <div className="flex items-center gap-2 text-xs tabular-nums">
          <button
            type="button"
            onClick={toggleLike}
            aria-pressed={liked}
            aria-label="いいね"
            className={`min-h-11 min-w-11 text-left ${liked ? "nc-tone-blush" : "text-white/55"}`}
          >
            ♡ {likeCount}
          </button>
          <GalleryComments
            animalId={card.id}
            commentCount={card.commentCount}
            canReply={card.canReply}
            signedIn={signedIn}
          />
        </div>
      </div>
    </article>
  );
}
