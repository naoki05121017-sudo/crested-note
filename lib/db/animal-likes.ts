import { createAdminClient } from "@/lib/supabase/admin";
import { retryOnJwtIssuedAtFuture } from "@/lib/supabase/clock-skew-fetch";
import { chunkIds } from "@/lib/db/supabase-page";
import { insertAnimalNotification } from "@/lib/db/animal-notifications";

const LIVING_STATUSES = ["active", "breeding"] as const;

function missingLikesTable(message: string): boolean {
  return /animal_likes|schema cache/i.test(message);
}

export async function likeCountsByAnimal(
  animalIds: string[],
): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (animalIds.length === 0) return map;
  const client = createAdminClient();
  const rows = (
    await Promise.all(
      chunkIds(animalIds).map((part) =>
        retryOnJwtIssuedAtFuture(() =>
          client.from("animal_likes").select("animal_id").in("animal_id", part),
        ),
      ),
    )
  ).flatMap((result) => {
    if (result.error) {
      if (missingLikesTable(result.error.message)) return [];
      throw new Error(`いいねを読めません: ${result.error.message}`);
    }
    return result.data ?? [];
  });
  for (const row of rows) {
    const id = String(row.animal_id);
    map.set(id, (map.get(id) ?? 0) + 1);
  }
  return map;
}

export async function likedAnimalIds(
  animalIds: string[],
  viewerId: string | null | undefined,
): Promise<Set<string>> {
  const liked = new Set<string>();
  if (!viewerId || animalIds.length === 0) return liked;
  const client = createAdminClient();
  const rows = (
    await Promise.all(
      chunkIds(animalIds).map((part) =>
        retryOnJwtIssuedAtFuture(() =>
          client
            .from("animal_likes")
            .select("animal_id")
            .eq("user_id", viewerId)
            .in("animal_id", part),
        ),
      ),
    )
  ).flatMap((result) => {
    if (result.error) {
      if (missingLikesTable(result.error.message)) return [];
      throw new Error(`いいねを読めません: ${result.error.message}`);
    }
    return result.data ?? [];
  });
  for (const row of rows) liked.add(String(row.animal_id));
  return liked;
}

export async function toggleLivingAnimalLike(
  animalId: string,
  userId: string,
): Promise<{ liked: boolean; likeCount: number }> {
  if (!animalId || !userId) throw new Error("いいねできません。");
  const client = createAdminClient();
  const { data: animal, error: animalError } = await retryOnJwtIssuedAtFuture(() =>
    client.from("animals").select("id, status, user_id").eq("id", animalId).maybeSingle(),
  );
  if (animalError) throw new Error(`個体を読めません: ${animalError.message}`);
  if (!animal || !LIVING_STATUSES.includes(animal.status as (typeof LIVING_STATUSES)[number])) {
    throw new Error("この個体にはいいねできません。");
  }

  const { data: existing, error: existingError } = await retryOnJwtIssuedAtFuture(() =>
    client
      .from("animal_likes")
      .select("animal_id")
      .eq("animal_id", animalId)
      .eq("user_id", userId)
      .maybeSingle(),
  );
  if (existingError) {
    if (missingLikesTable(existingError.message)) {
      throw new Error("いいね機能の準備中です。");
    }
    throw new Error(`いいねを保存できません: ${existingError.message}`);
  }

  if (existing) {
    const { error } = await retryOnJwtIssuedAtFuture(() =>
      client.from("animal_likes").delete().eq("animal_id", animalId).eq("user_id", userId),
    );
    if (error) throw new Error(`いいねを取り消せません: ${error.message}`);
  } else {
    const { error } = await retryOnJwtIssuedAtFuture(() =>
      client.from("animal_likes").insert({ animal_id: animalId, user_id: userId }),
    );
    if (error) {
      if (missingLikesTable(error.message)) throw new Error("いいね機能の準備中です。");
      throw new Error(`いいねを保存できません: ${error.message}`);
    }
    await insertAnimalNotification({
      recipientId: String(animal.user_id),
      actorId: userId,
      animalId,
      type: "like",
    }).catch(() => undefined);
  }

  const counts = await likeCountsByAnimal([animalId]);
  return { liked: !existing, likeCount: counts.get(animalId) ?? 0 };
}
