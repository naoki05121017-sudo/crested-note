import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { galleryReplyAllowed } from "@/lib/db/animal-comments";
import { mergeAlbumPhotos } from "@/lib/community/album-comments";
import { toGalleryCard } from "@/lib/db/public-gallery";

describe("gallery likes", () => {
  it("binds likes to animals.id, not photos", () => {
    const sql = readFileSync("supabase/migrations/20261004_animal_likes.sql", "utf8");
    expect(sql).toContain("create table if not exists public.animal_likes");
    expect(sql).toContain("animal_id uuid not null references public.animals (id)");
    expect(sql).toContain("primary key (animal_id, user_id)");
    expect(sql).not.toContain("photo_id");
    expect(sql).not.toContain("alter table public.animals");
    expect(sql).toContain("user_id = auth.uid()");
  });
});

describe("gallery comments reuse", () => {
  it("allows replies only from the owner and only one level", () => {
    expect(galleryReplyAllowed("owner", "owner", undefined)).toBe(true);
    expect(galleryReplyAllowed("guest", "owner", undefined)).toBe(true);
    expect(galleryReplyAllowed("owner", "owner", "comment-1")).toBe(true);
    expect(galleryReplyAllowed("guest", "owner", "comment-1")).toBe(false);
    const comments = readFileSync("lib/db/animal-comments.ts", "utf8");
    expect(comments).toContain("getCommentableAnimalOwnerId");
    expect(comments).toContain("parent.parent_id");
    expect(comments).toContain("galleryReplyAllowed");
  });
});

describe("gallery cover", () => {
  it("keeps extras when a new cover is chosen", () => {
    const album = mergeAlbumPhotos("https://a/today.jpg", [
      { id: "old", url: "https://a/welcome.jpg", sortOrder: 0 },
    ]);
    expect(album.map((photo) => photo.url)).toEqual([
      "https://a/today.jpg",
      "https://a/welcome.jpg",
    ]);
    const actions = readFileSync("app/(app)/animals/actions.ts", "utf8");
    const updateFn = actions.slice(
      actions.indexOf("export async function updateAnimal"),
      actions.indexOf("export async function deleteAnimal"),
    );
    expect(updateFn).toContain("archiveAnimalCoverPhoto");
    expect(updateFn).not.toContain("discardPreviousAnimalPhoto");
    const cover = readFileSync("lib/db/gallery-cover.ts", "utf8");
    expect(cover).toContain("photo_url: photo.url");
    expect(cover).not.toContain("removeManagedAnimalPhoto");
  });
});

describe("gallery sns card", () => {
  it("keeps likes and comments on the animal card without owner nickname", () => {
    const card = toGalleryCard({
      id: "guilty",
      isPublic: true,
      name: "ギルティ",
      sex: "female",
      morphLabel: "リリー",
      photoUrl: "https://example.com/cover-a.jpg",
      shareSlug: "guilty",
      nickname: "飼い主",
      weightG: 24,
      likeCount: 24,
      commentCount: 3,
    });
    expect(card.likeCount).toBe(24);
    expect(card.commentCount).toBe(3);
    expect(card.nickname).toBe("");
    const sameLikes = toGalleryCard({
      id: "guilty",
      isPublic: true,
      name: "ギルティ",
      sex: "female",
      morphLabel: "リリー",
      photoUrl: "https://example.com/cover-b.jpg",
      shareSlug: "guilty",
      nickname: "飼い主",
      weightG: 24,
      likeCount: 24,
      commentCount: 3,
    });
    expect(sameLikes.likeCount).toBe(24);
    expect(sameLikes.commentCount).toBe(3);
  });
});

describe("growth chart readability", () => {
  it("labels this animal, measured average, and reference without color names", () => {
    const src = readFileSync("app/components/growth-chart.tsx", "utf8");
    expect(src).toContain("この子");
    expect(src).toContain("クレスノート実測平均");
    expect(src).toContain("参考目安");
    expect(src).not.toContain("黒：");
    expect(src).not.toContain("橙：");
    expect(src).not.toContain("緑：");
    const detail = readFileSync("app/(app)/animals/animal-detail-deferred.tsx", "utf8");
    expect(detail).toContain("この子の成長");
    expect(detail).toContain("growthGuideSeries");
  });
});
