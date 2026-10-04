"use server";

import { actionError, revalidateApp } from "@/app/components/action-result";
import { requireAppUser } from "@/lib/auth/session";
import { toggleLivingAnimalLike } from "@/lib/db/animal-likes";

export async function toggleAnimalLike(animalId: string): Promise<{
  error: string | null;
  liked?: boolean;
  likeCount?: number;
}> {
  try {
    const user = await requireAppUser();
    const result = await toggleLivingAnimalLike(animalId, user.id);
    revalidateApp("/gallery");
    return { error: null, liked: result.liked, likeCount: result.likeCount };
  } catch (error) {
    return actionError(error, "いいねできませんでした。");
  }
}
