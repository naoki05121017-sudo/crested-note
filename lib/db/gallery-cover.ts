import { createAdminClient } from "@/lib/supabase/admin";
import { retryOnJwtIssuedAtFuture } from "@/lib/supabase/clock-skew-fetch";
import { getOwnedAnimal } from "@/lib/db/animal-io";
import { listAlbumPhotosForAnimal } from "@/lib/db/public-gallery";
import { newId } from "@/lib/db/store";

function missingPhotosTable(message: string): boolean {
  return /animal_photos|schema cache/i.test(message);
}

export async function archiveAnimalCoverPhoto(animalId: string, url: string): Promise<void> {
  const trimmed = url.trim();
  if (!animalId || !trimmed) return;
  const album = await listAlbumPhotosForAnimal(animalId, trimmed);
  if (album.some((photo) => photo.url === trimmed && photo.source === "extra")) return;
  const client = createAdminClient();
  const { data: maxRow, error: maxError } = await retryOnJwtIssuedAtFuture(() =>
    client
      .from("animal_photos")
      .select("sort_order")
      .eq("animal_id", animalId)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle(),
  );
  if (maxError) {
    if (missingPhotosTable(maxError.message)) return;
    throw new Error(`アルバムを保存できません: ${maxError.message}`);
  }
  const nextOrder = Number(maxRow?.sort_order ?? -1) + 1;
  const { error } = await retryOnJwtIssuedAtFuture(() =>
    client.from("animal_photos").insert({
      id: newId(),
      animal_id: animalId,
      url: trimmed,
      sort_order: nextOrder,
    }),
  );
  if (error) {
    if (missingPhotosTable(error.message)) return;
    throw new Error(`アルバムを保存できません: ${error.message}`);
  }
}

export async function setOwnedGalleryCover(
  userId: string,
  animalId: string,
  photoId: string,
): Promise<void> {
  const animal = await getOwnedAnimal(userId, animalId);
  if (!animal) throw new Error("個体が見つかりません。");
  const album = await listAlbumPhotosForAnimal(animalId, animal.photoUrl);
  const photo = album.find((row) => row.id === photoId);
  if (!photo?.url) throw new Error("写真が見つかりません。");
  if (photo.url === animal.photoUrl) return;
  await archiveAnimalCoverPhoto(animalId, animal.photoUrl);
  const client = createAdminClient();
  const { data, error } = await retryOnJwtIssuedAtFuture(() =>
    client
      .from("animals")
      .update({ photo_url: photo.url, updated_at: new Date().toISOString() })
      .eq("id", animalId)
      .eq("user_id", userId)
      .select("id"),
  );
  if (error) throw new Error(`表紙写真を保存できません: ${error.message}`);
  if (!data?.length) throw new Error("個体が見つかりません。");
}
