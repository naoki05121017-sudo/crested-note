import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  notificationHref,
  notificationMessage,
  shouldNotifyRecipient,
} from "./animal-notifications";

describe("in-app notification copy", () => {
  it("notifies only other users", () => {
    expect(shouldNotifyRecipient("owner", "guest")).toBe(true);
    expect(shouldNotifyRecipient("owner", "owner")).toBe(false);
    expect(shouldNotifyRecipient("", "guest")).toBe(false);
  });

  it("writes like, comment, and reply lines", () => {
    expect(notificationMessage("like", "レオ", "アルファード")).toBe(
      "レオさんが『アルファード』にいいねしました♡",
    );
    expect(notificationMessage("comment", "レオ", "アルファード")).toBe(
      "レオさんが『アルファード』にコメントしました💬",
    );
    expect(notificationMessage("reply", "レオ", "アルファード")).toBe(
      "レオさんがあなたのコメントに返信しました💬",
    );
  });

  it("opens public comments and keeps private animals on the owner page", () => {
    expect(
      notificationHref({
        type: "comment",
        animalId: "a1",
        commentId: "c1",
        isPublic: true,
        shareSlug: "alpha",
        recipientIsOwner: true,
      }),
    ).toBe("/p/alpha#comment-c1");
    expect(
      notificationHref({
        type: "like",
        animalId: "a1",
        commentId: null,
        isPublic: false,
        shareSlug: "secret",
        recipientIsOwner: true,
      }),
    ).toBe("/animals/a1");
    expect(
      notificationHref({
        type: "reply",
        animalId: "a1",
        commentId: "c1",
        isPublic: false,
        shareSlug: "secret",
        recipientIsOwner: false,
      }),
    ).toBe("/gallery");
  });
});

describe("notification migration and wiring", () => {
  it("adds animal_notifications with own-row RLS and like uniqueness", () => {
    const sql = readFileSync("supabase/migrations/20261005_animal_notifications.sql", "utf8");
    expect(sql).toContain("create table if not exists public.animal_notifications");
    expect(sql).toContain("user_id uuid not null");
    expect(sql).toContain("actor_user_id uuid not null");
    expect(sql).toContain("animal_id uuid not null");
    expect(sql).toContain("comment_id uuid");
    expect(sql).toContain("type text not null check (type in ('like', 'comment', 'reply'))");
    expect(sql).toContain("is_read boolean not null default false");
    expect(sql).toContain("animal_notifications_like_unique");
    expect(sql).toContain("where type = 'like'");
    expect(sql).toContain("user_id = auth.uid()");
    expect(sql).toContain("animal_notification_is_read_only");
    expect(sql).not.toContain("for insert");
    expect(sql).not.toContain("for delete");
    expect(sql).not.toContain("alter table public.animals");
    expect(sql).not.toContain("alter table public.animal_likes");
    expect(sql).not.toContain("alter table public.animal_comments");
  });

  it("creates like and comment notifications without self-notify, and does not fetch them on boot", () => {
    const likes = readFileSync("lib/db/animal-likes.ts", "utf8");
    const comments = readFileSync("lib/db/animal-comments.ts", "utf8");
    const layout = readFileSync("app/(app)/layout.tsx", "utf8");
    const home = readFileSync("app/(app)/page.tsx", "utf8");
    const nav = readFileSync("app/components/mobile-app-nav.tsx", "utf8");
    const press = readFileSync("app/components/press-root.tsx", "utf8");
    expect(likes).toContain('type: "like"');
    expect(likes).toContain("insertAnimalNotification");
    expect(comments).toContain('type: "comment"');
    expect(comments).toContain('type: "reply"');
    expect(layout).not.toContain("listOwnNotifications");
    expect(layout).not.toContain("countUnreadNotifications");
    expect(home).not.toContain("listOwnNotifications");
    expect(nav).not.toContain("/notifications");
    expect(press).not.toContain("notification");
  });
});
