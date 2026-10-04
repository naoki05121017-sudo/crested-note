"use client";

import { useState, useTransition } from "react";
import { loadGalleryComments } from "@/app/(app)/gallery/comment-panel-actions";
import { PublicCommentList } from "@/app/components/public-comment-list";
import type { PublicComment } from "@/lib/db/animal-comments";

export function GalleryComments({
  animalId,
  commentCount,
  canReply,
  signedIn,
}: {
  animalId: string;
  commentCount: number;
  canReply: boolean;
  signedIn: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [comments, setComments] = useState<PublicComment[] | null>(null);
  const [reply, setReply] = useState(canReply);
  const [inSession, setInSession] = useState(signedIn);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function openPanel() {
    setOpen(true);
    if (comments) return;
    startTransition(async () => {
      const result = await loadGalleryComments(animalId);
      if (result.error) {
        setError(result.error);
        return;
      }
      setComments(result.comments);
      setReply(result.canReply);
      setInSession(result.signedIn);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={openPanel}
        aria-expanded={open}
        className="min-h-11 min-w-11 text-left text-white/55"
      >
        💬 {commentCount}
      </button>
      {open ? (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/45 p-3 sm:items-center"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-label="コメント"
            className="nc-panel max-h-[80dvh] w-full max-w-lg overflow-y-auto p-5 text-ink"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-base font-semibold">コメント</p>
              <button type="button" className="nc-btn-ghost h-9 min-h-9 px-3 text-xs" onClick={() => setOpen(false)}>
                閉じる
              </button>
            </div>
            {error ? <p className="mt-4 text-sm text-[var(--danger)]">{error}</p> : null}
            {pending && !comments ? (
              <p className="mt-4 text-sm text-muted">読み込み中…</p>
            ) : (
              <PublicCommentList
                animalId={animalId}
                slug=""
                comments={comments ?? []}
                signedIn={inSession}
                canReply={reply}
                compact
              />
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
