import Link from "next/link";
import { AnimalPhoto } from "@/app/components/animal-photo";
import type { ReactNode } from "react";
import { Dela_Gothic_One } from "next/font/google";
import { CrestPhoto, TitleCrown } from "@/app/components/crest-photo";
import { HomeAnimalPreview } from "@/app/components/home-animal-preview";
import { HomeSectionTitle } from "@/app/components/home-section-title";
import { PhotoAlbumGrid, type PhotoAlbumItem } from "@/app/components/photo-album-grid";
import { HomeCheckList } from "@/app/components/home-check-list";
import { HOME_PHOTO_PREVIEW } from "@/lib/db/animal-search";
import { averageCollectionCopy } from "@/lib/stats/japan";
import type { CrestCheckItem } from "@/lib/care/crest-check-list";
import type { Animal, WeightLogRecord } from "@/lib/db/types";

const crestTitle = Dela_Gothic_One({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  adjustFontFallback: false,
});

export type HomeCompareCard = {
  name: string;
  href: string;
  mineWeight: number | null;
  average: number | null;
  sampleSize: number;
  comparable: boolean;
  vsAverage: string | null;
  tone: string;
} | null;

export function HomeJapanFallback() {
  return (
    <section className="mt-8 min-w-0" aria-hidden>
      <HomeSectionTitle kicker="JAPAN" title="自分と全国" tone="blush" href="/compare" action="比較" />
      <div className="nc-skel h-24 w-full rounded-[1rem]" />
    </section>
  );
}

export function HomeJapanBlock({
  compare,
  japanRegistered,
  japanLiving,
  japanMeanWeight,
  japanWeightSample,
}: {
  compare: HomeCompareCard;
  japanRegistered: number;
  japanLiving: number;
  japanMeanWeight: number | null;
  japanWeightSample: number;
}) {
  const japanMeanCopy = averageCollectionCopy(japanWeightSample);
  return (
    <section className="nc-panel mt-3 min-w-0 px-4 py-4">
      <HomeSectionTitle kicker="JAPAN" title="自分と全国" tone="blush" href="/compare" action="比較" />
      {compare ? (
        <div className="min-w-0">
          <p className="truncate text-[11px] text-white/32">{compare.name}</p>
          <div className="mt-2.5 grid grid-cols-2 gap-3">
            <div className="min-w-0 border-r border-white/10 pr-3">
              <p className="text-[1.7rem] font-semibold tabular-nums leading-none nc-tone-mint">
                {compare.mineWeight === null ? "—" : `${compare.mineWeight.toFixed(1)}g`}
              </p>
              <p className="mt-2 text-[11px] leading-4 text-white/40">この子</p>
            </div>
            <div className="min-w-0">
              <p className="text-[1.7rem] font-semibold tabular-nums leading-none text-white/75">
                {compare.comparable && compare.average !== null
                  ? `${compare.average.toFixed(1)}g`
                  : "—"}
              </p>
              <p className="mt-2 text-[11px] leading-4 text-white/40">近い条件の平均</p>
            </div>
          </div>
          <p className="mt-3 text-sm text-white/35">{compare.tone}</p>
        </div>
      ) : (
        <p className="text-sm leading-6 text-white/40">
          体重を記録した個体があると、近い条件の平均と比べられます。
        </p>
      )}
      <p className="mt-5 text-[11px] text-white/28">
        登録 {japanRegistered} ・飼育中 {japanLiving}
        {japanMeanCopy
          ? ` ・${japanMeanCopy.title}`
          : japanMeanWeight != null
            ? ` ・平均 ${japanMeanWeight.toFixed(1)}g`
            : ""}
      </p>
      <Link href="/stats" className="mt-2 inline-block text-sm text-white/32 underline-offset-2 hover:underline">
        日本のクレス統計
      </Link>
    </section>
  );
}

export function HomeBreedingBlock({
  activeBreedings,
  incubatingEggs,
  projectCount,
  upcomingHatches,
}: {
  activeBreedings: number;
  incubatingEggs: number;
  projectCount: number;
  upcomingHatches: { egg: { id: string; expectedHatchOn: string }; breedingId: string }[];
}) {
  const showBreeding =
    activeBreedings > 0 ||
    incubatingEggs > 0 ||
    projectCount > 0 ||
    upcomingHatches.length > 0;
  if (!showBreeding) return null;
  return (
    <section className="nc-panel mt-3 min-w-0 px-4 py-4">
      <HomeSectionTitle kicker="BREED" title="進行中のブリード" tone="lilac" href="/breedings" />
      <div className="grid grid-cols-3 gap-3 text-sm">
        <Link href="/breedings" className="min-w-0">
          <p className="text-[11px] text-white/32">ペア</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-white/75">{activeBreedings}</p>
        </Link>
        <Link href="/breedings" className="min-w-0">
          <p className="text-[11px] text-white/32">孵化待ち</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-white/75">{incubatingEggs}</p>
        </Link>
        <Link href="/projects" className="min-w-0">
          <p className="text-[11px] text-white/32">プロジェクト</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-white/75">{projectCount}</p>
        </Link>
      </div>
      {upcomingHatches.length > 0 ? (
        <ul className="mt-2">
          {upcomingHatches.map(({ egg, breedingId }) => (
            <li
              key={egg.id}
              className="flex min-h-11 min-w-0 items-center justify-between gap-2 border-b border-white/8 py-2 last:border-0"
            >
              <span className="tabular-nums text-white/75">{egg.expectedHatchOn}</span>
              <Link href={`/breedings/${breedingId}`} className="text-sm text-white/35">
                ペアを見る
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export function HomeBelowFoldFallback() {
  return (
    <div className="mt-8" aria-hidden>
      <div className="nc-skel h-28 w-full rounded-[1rem]" />
    </div>
  );
}

export function HomeCareAlbumBlocks({
  photoAnimals,
  checks,
  checkTotal,
  unsetCadenceGuide,
  latestWeights,
}: {
  photoAnimals: PhotoAlbumItem[];
  checks: CrestCheckItem[];
  checkTotal: number;
  unsetCadenceGuide: { id: string; name: string; more: number } | null;
  latestWeights: Record<string, { weightG: number; weighedOn: string } | null>;
}) {
  const careItems = checks.slice(0, 3);
  const careLine = unsetCadenceGuide ? (
    <p className="mt-2 text-sm leading-6 text-white/38">
      今日のケアは未設定です。
      <Link
        href={`/animals/${unsetCadenceGuide.id}#check-cadence`}
        className="ml-1 underline-offset-2 hover:underline"
      >
        間隔を決める
      </Link>
      {unsetCadenceGuide.more > 0 ? (
        <span className="text-white/26"> ・ほか{unsetCadenceGuide.more}匹</span>
      ) : null}
    </p>
  ) : null;

  return (
    <>
      {careItems.length > 0 ? (
        <section className="nc-panel mt-3 min-w-0 px-4 py-4">
          <HomeSectionTitle
            kicker="CARE"
            title="今日のケア"
            tone="care"
            href={checkTotal > careItems.length ? "/checks" : undefined}
          />
          <HomeCheckList items={careItems} compact />
          {careLine}
        </section>
      ) : careLine ? (
        <div className="mt-8">{careLine}</div>
      ) : null}

    </>
  );
}

export function HomeDashboard({
  collectionName: _collectionName,
  animalCount: _animalCount,
  animals,
  recentWeights,
  latestWeights,
  careAlbumSection,
  japanSection,
  breedingSection,
}: {
  collectionName: string;
  animalCount: number;
  animals: Animal[];
  recentWeights: { animal: Animal; log: WeightLogRecord }[];
  latestWeights: Record<string, { weightG: number; weighedOn: string } | null>;
  careAlbumSection: ReactNode;
  japanSection: ReactNode;
  breedingSection: ReactNode;
}) {
  const emptyCollection = animals.length === 0;
  const latestLogs = recentWeights.slice(0, 2);
  const growthAnimal = latestLogs[0]?.animal ?? animals[0];

  return (
    <div className="flex min-w-0 max-w-full flex-col">
      {emptyCollection ? (
        <section className="nc-hero nc-crest-stage nc-home-title">
          <CrestPhoto />
          <div className="nc-home-title-copy">
            <div className="nc-home-title-brand">
              <TitleCrown />
              <h1 className={`nc-home-title-word ${crestTitle.className}`}>
                クレスノート
              </h1>
              <p className="nc-hero-kicker nc-home-title-by">by N.crest</p>
            </div>
            <p className="nc-hero-copy mt-4 max-w-[16.5rem] text-[15px] leading-7 sm:max-w-sm">
              クレスの飼育・成長・繁殖をまとめて管理
            </p>
            <Link href="/animals/new" className="nc-btn mt-5 w-full min-h-12 sm:w-auto">
              まずクレスを登録
            </Link>
          </div>
        </section>
      ) : (
        <><div className="relative -mx-4 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="data:image/jpeg;base64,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" alt="クレスノート by N.CREST" className="aspect-[3/1] w-full object-cover object-center" />
          </div>
        <section className="nc-panel nc-today mt-3 px-4 py-4">
          <p className="text-xs font-bold tracking-[0.14em] text-[#e08a4c]">TODAY</p>
          <h1 className="mt-1 text-2xl font-extrabold">今日のクレス</h1>
          <p className="mt-1 text-sm text-muted">{animals.length}匹を飼育中</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link href="/animals" className="nc-btn min-h-12">全員に給餌</Link>
            <Link href="/animals" className="nc-btn-ghost min-h-12">体重を記録</Link>
            <Link href="/gallery" className="nc-btn-ghost min-h-12">みんなのクレス</Link>
            <Link href="/compare" className="nc-btn-ghost min-h-12">全国比較</Link>
          </div>
        </section></>
      )}

      <div className="mt-3 flex flex-col gap-3">
      <section className="nc-panel min-w-0 px-4 py-4">
        <HomeSectionTitle kicker="WEIGHT" title="最新の体重" tone="mint" />
        {latestLogs.length === 0 ? (
          <p className="text-sm leading-6 text-white/40">
            {emptyCollection ? (
              "登録したあと、ここに体重が並びます。"
            ) : (
              <>
                最初の体重を記録しましょう。{" "}
                <Link
                  href={`/animals/${animals[0].id}#weight`}
                  className="underline underline-offset-2 hover:underline"
                >
                  記録する
                </Link>
              </>
            )}
          </p>
        ) : (
          <ul>
            {latestLogs.map(({ animal, log }) => (
              <li key={log.id} className="border-b border-white/8 last:border-0">
                <Link
                  href={`/animals/${animal.id}`}
                  className="flex min-h-12 min-w-0 items-center justify-between gap-3 py-2.5 active:opacity-70"
                >
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold text-white/90">{animal.name}</p>
                    <p className="mt-0.5 text-xs text-white/32">{log.weighedOn}</p>
                  </div>
                  <p className="shrink-0 text-[1.65rem] font-semibold tabular-nums leading-none nc-tone-mint">
                    {log.weightG}g
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="nc-panel min-w-0 px-4 py-4">
        <HomeSectionTitle kicker="GROWTH" title="成長" tone="lilac" compact />
        {growthAnimal ? (
          <Link
            href={`/animals/${growthAnimal.id}`}
            className="flex min-h-9 items-center justify-between gap-3 py-0 active:opacity-70"
          >
            <p className="min-w-0 truncate text-base font-bold text-white/90">{growthAnimal.name}</p>
            <p className="shrink-0 text-sm text-white/38">グラフを見る →</p>
          </Link>
        ) : (
          <p className="text-sm leading-6 text-white/40">登録したあと、成長グラフが見えます。</p>
        )}
      </section>
      </div>

      {careAlbumSection}
      {japanSection}
      {breedingSection}
    </div>
  );
}
