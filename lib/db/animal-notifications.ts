import { createAdminClient } from "@/lib/supabase/admin";
import { retryOnJwtIssuedAtFuture } from "@/lib/supabase/clock-skew-fetch";
import { livePublicNickname } from "@/lib/community/album-comments";
import { newId } from "@/lib/db/store";

export const NOTIFICATION_TYPES = ["like", "comment", "reply"] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export type AnimalNotification = {
  id: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: string;
  actorName: string;
  animalName: string;
  href: string;
};

export function shouldNotifyRecipient(recipientId: string, actorId: string): boolean {
  return Boolean(recipientId && actorId && recipientId !== actorId);
}

export function notificationMessage(
  type: NotificationType,
  actorName: string,
  animalName: string,
): string {
  const who = actorName.trim() || "ユーザー";
  const pet = animalName.trim() || "個体";
  if (type === "like") return `${who}さんが『${pet}』にいいねしました♡`;
  if (type === "comment") return `${who}さんが『${pet}』にコメントしました💬`;
  return `${who}さんがあなたのコメントに返信しました💬`;
}

export function notificationHref(input: {
  type: NotificationType;
  animalId: string;
  commentId: string | null;
  isPublic: boolean;
  shareSlug: string;
  recipientIsOwner: boolean;
}): string {
  const hash =
    input.type === "like"
      ? ""
      : input.commentId
        ? `#comment-${input.commentId}`
        : "#comments";
  const slug = input.shareSlug.trim();
  if (input.isPublic && slug) return `/p/${slug}${hash}`;
  if (input.recipientIsOwner) return `/animals/${input.animalId}`;
  return "/gallery";
}

function missingTable(message: string): boolean {
  return /animal_notifications|schema cache/i.test(message);
}

function asType(value: unknown): NotificationType {
  return NOTIFICATION_TYPES.includes(value as NotificationType)
    ? (value as NotificationType)
    : "comment";
}

export async function insertAnimalNotification(options: {
  recipientId: string;
  actorId: string;
  animalId: string;
  type: NotificationType;
  commentId?: string | null;
}): Promise<void> {
  if (!shouldNotifyRecipient(options.recipientId, options.actorId)) return;
  const client = createAdminClient();
  if (options.type === "like") {
    const { data: existing, error: existingError } = await retryOnJwtIssuedAtFuture(() =>
      client
        .from("animal_notifications")
        .select("id")
        .eq("user_id", options.recipientId)
        .eq("actor_user_id", options.actorId)
        .eq("animal_id", options.animalId)
        .eq("type", "like")
        .maybeSingle(),
    );
    if (existingError) {
      if (missingTable(existingError.message)) return;
      return;
    }
    if (existing) return;
  }
  const { error } = await retryOnJwtIssuedAtFuture(() =>
    client.from("animal_notifications").insert({
      id: newId(),
      user_id: options.recipientId,
      actor_user_id: options.actorId,
      animal_id: options.animalId,
      comment_id: options.commentId ?? null,
      type: options.type,
      is_read: false,
    }),
  );
  if (error) {
    if (missingTable(error.message)) return;
    if (error.code === "23505" || /duplicate/i.test(error.message)) return;
  }
}

export async function countUnreadNotifications(userId: string): Promise<number> {
  if (!userId) return 0;
  const client = createAdminClient();
  const { count, error } = await retryOnJwtIssuedAtFuture(() =>
    client
      .from("animal_notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("is_read", false),
  );
  if (error) {
    if (missingTable(error.message)) return 0;
    throw new Error(`通知を読めません: ${error.message}`);
  }
  return count ?? 0;
}

export async function listOwnNotifications(userId: string): Promise<AnimalNotification[]> {
  if (!userId) return [];
  const client = createAdminClient();
  const { data, error } = await retryOnJwtIssuedAtFuture(() =>
    client
      .from("animal_notifications")
      .select("id, type, is_read, created_at, actor_user_id, animal_id, comment_id")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(80),
  );
  if (error) {
    if (missingTable(error.message)) return [];
    throw new Error(`通知を読めません: ${error.message}`);
  }
  const rows = data ?? [];
  const actorIds = [...new Set(rows.map((row) => String(row.actor_user_id)))];
  const animalIds = [...new Set(rows.map((row) => String(row.animal_id)))];
  const [actors, animals] = await Promise.all([
    nicknamesByIds(actorIds),
    animalsByIds(animalIds),
  ]);
  return rows.map((row) => {
    const animal = animals.get(String(row.animal_id));
    const type = asType(row.type);
    return {
      id: String(row.id),
      type,
      isRead: Boolean(row.is_read),
      createdAt: String(row.created_at ?? ""),
      actorName: actors.get(String(row.actor_user_id)) ?? "ユーザー",
      animalName: animal?.name ?? "個体",
      href: notificationHref({
        type,
        animalId: String(row.animal_id),
        commentId: row.comment_id ? String(row.comment_id) : null,
        isPublic: Boolean(animal?.isPublic),
        shareSlug: animal?.shareSlug ?? "",
        recipientIsOwner: animal?.ownerId === userId,
      }),
    };
  });
}

export async function markNotificationRead(userId: string, notificationId: string): Promise<string> {
  if (!userId || !notificationId) throw new Error("通知が見つかりません。");
  const client = createAdminClient();
  const { data, error } = await retryOnJwtIssuedAtFuture(() =>
    client
      .from("animal_notifications")
      .select("id, type, actor_user_id, animal_id, comment_id")
      .eq("id", notificationId)
      .eq("user_id", userId)
      .maybeSingle(),
  );
  if (error) {
    if (missingTable(error.message)) throw new Error("通知機能の準備中です。");
    throw new Error(`通知を読めません: ${error.message}`);
  }
  if (!data) throw new Error("通知が見つかりません。");
  await setRead(userId, notificationId);
  const animals = await animalsByIds([String(data.animal_id)]);
  const animal = animals.get(String(data.animal_id));
  return notificationHref({
    type: asType(data.type),
    animalId: String(data.animal_id),
    commentId: data.comment_id ? String(data.comment_id) : null,
    isPublic: Boolean(animal?.isPublic),
    shareSlug: animal?.shareSlug ?? "",
    recipientIsOwner: animal?.ownerId === userId,
  });
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  await setRead(userId);
}

async function setRead(userId: string, notificationId?: string): Promise<void> {
  const client = createAdminClient();
  let query = client
    .from("animal_notifications")
    .update({ is_read: true })
    .eq("user_id", userId)
    .eq("is_read", false);
  if (notificationId) query = query.eq("id", notificationId);
  const { error } = await retryOnJwtIssuedAtFuture(() => query);
  if (error) {
    if (missingTable(error.message)) return;
    throw new Error(`通知を更新できません: ${error.message}`);
  }
}

async function nicknamesByIds(userIds: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (userIds.length === 0) return map;
  const client = createAdminClient();
  const { data, error } = await retryOnJwtIssuedAtFuture(() =>
    client.from("profiles").select("id, display_name").in("id", userIds),
  );
  if (error) throw new Error(`profiles を読めません: ${error.message}`);
  for (const row of data ?? []) {
    map.set(String(row.id), livePublicNickname(String(row.display_name ?? "")));
  }
  return map;
}

async function animalsByIds(animalIds: string[]): Promise<
  Map<string, { name: string; isPublic: boolean; shareSlug: string; ownerId: string }>
> {
  const map = new Map<string, { name: string; isPublic: boolean; shareSlug: string; ownerId: string }>();
  if (animalIds.length === 0) return map;
  const client = createAdminClient();
  const { data, error } = await retryOnJwtIssuedAtFuture(() =>
    client
      .from("animals")
      .select("id, name, is_public, share_slug, user_id")
      .in("id", animalIds),
  );
  if (error) throw new Error(`個体を読めません: ${error.message}`);
  for (const row of data ?? []) {
    map.set(String(row.id), {
      name: String(row.name ?? ""),
      isPublic: Boolean(row.is_public),
      shareSlug: String(row.share_slug ?? ""),
      ownerId: String(row.user_id),
    });
  }
  return map;
}
