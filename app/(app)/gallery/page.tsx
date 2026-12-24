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
        description="写真をタップでいいね。名前をタップで詳細。"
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
      {viewer ? (
        <div className="nc-panel px-4 py-3 text-sm">
          <p className="font-bold">写真の載せ方</p>
          <p className="mt-1 text-muted">個体ページで写真を変えて「公開」にすると、ここに出ます。次の写真は、体重を記録した日や脱皮のあとがおすすめ。</p>
          <Link href="/animals" className="mt-2 inline-block font-bold text-[#c96c33]">自分の個体へ →</Link>
        </div>
      ) : null}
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
