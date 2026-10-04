import { PageHeader } from "@/app/components/ui";
import { PublicGalleryList } from "@/app/components/public-gallery-list";
import { listPublicGalleryPage, parseGalleryFilters } from "@/lib/db/public-gallery";
import { getSessionUser } from "@/lib/auth/session";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const metadata = { title: "みんなのクレス" };

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters = parseGalleryFilters(params);
  const viewer = await getSessionUser();
  const listed = await listPublicGalleryPage(filters, viewer?.id ?? null);
  const pageCount = Math.max(1, Math.ceil(listed.total / listed.pageSize));

  return (
    <div className="flex min-w-0 max-w-full flex-col gap-8">
      <PageHeader
        kicker="GALLERY"
        title="みんなのクレス"
        description="いまのこの子を、そっと見せ合う場所。公開個体は詳細も見られます。"
        actions={
          viewer ? (
            <Link href="/notifications" className="nc-btn-ghost min-h-11">
              通知
            </Link>
          ) : null
        }
      />
      {viewer ? null : (
        <Link href="/signup" className="nc-btn inline-flex min-h-12 w-full sm:w-auto">
          無料ではじめる
        </Link>
      )}
      <PublicGalleryList cards={listed.cards} signedIn={Boolean(viewer)} />
      {pageCount > 1 ? (
        <nav className="flex items-center justify-between text-sm text-white/45" aria-label="ページ">
          {listed.page > 1 ? (
            <Link href={`/gallery?page=${listed.page - 1}`} className="underline-offset-2 hover:underline">
              前へ
            </Link>
          ) : (
            <span />
          )}
          <span>
            {listed.page} / {pageCount}
          </span>
          {listed.page < pageCount ? (
            <Link href={`/gallery?page=${listed.page + 1}`} className="underline-offset-2 hover:underline">
              次へ
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </div>
  );
}
