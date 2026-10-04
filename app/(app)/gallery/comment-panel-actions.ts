"use server";

import { getSessionUser } from "@/lib/auth/session";
import { listPublicComments, type PublicComment } from "@/lib/db/animal-comments";
import { getCommentableAnimalOwnerId } from "@/lib/db/public-gallery";

export async function loadGalleryComments(animalId: string): Promise<{
  error: string | null;
  comments: PublicComment[];
  canReply: boolean;
  signedIn: boolean;
}> {
  try {
    const viewer = await getSessionUser();
    const [comments, ownerId] = await Promise.all([
      listPublicComments(animalId, viewer?.id ?? null),
      getCommentableAnimalOwnerId(animalId),
    ]);
    return {
      error: null,
      comments,
      canReply: Boolean(viewer && ownerId && viewer.id === ownerId),
      signedIn: Boolean(viewer),
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "コメントを読めませんでした。",
      comments: [],
      canReply: false,
      signedIn: false,
    };
  }
}
