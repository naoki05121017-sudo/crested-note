import {
  compareAgeFilterMonths,
  presentComparison,
  visualMorphKey,
} from "@/lib/stats/compare";
import { fetchCompareCohortWide } from "@/lib/db/compare-cohort";
import { listAnimalsForParents, weightsByAnimal } from "@/lib/db/queries";
import { GrowthChart } from "@/app/components/growth-chart";
import { Card, EmptyState, PageHeader, Stat } from "@/app/components/ui";
import { animalTitle } from "@/lib/db/labels";
import { PendingSubmitButton } from "@/app/components/pending-submit-button";
import { SoftNavForm } from "@/app/components/soft-nav-form";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const metadata = { title: "全国個体比較" };

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const animals = await listAnimalsForParents();
  const selectedId =
    typeof params.animalId === "string" ? params.animalId : animals[0]?.id ?? "";
  const animal = animals.find((row) => row.id === selectedId);
  const byWeights = await weightsByAnimal(animal ? [animal.id] : []);
  const logs = animal ? byWeights.get(animal.id) ?? [] : [];
  const cohort = animal
    ? await fetchCompareCohortWide({
        excludeAnimalId: animal.id,
        sex: animal.sex,
        morphKey: visualMorphKey(animal),
        ageMonths: compareAgeFilterMonths(animal, logs),
      })
    : null;
  const comparison =
    animal && cohort
      ? presentComparison({
          animal,
          logs,
          sampleSize: cohort.sampleSize,
          average: cohort.average,
          averageCurve: cohort.curve,
        })
      : null;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        kicker="COMPARE"
        title="全国個体比較"
        description="近い条件の平均体重と比べます。順位は出しません。"
      />

      {animals.length === 0 ? (
        <EmptyState
          title="先に個体を登録してください"
          body="体重を記録した個体があると、日本国内の近い条件の平均と比べられます。ランキングではありません。"
          action={
            <Link href="/animals/new" className="nc-btn">
              個体を登録
            </Link>
          }
        />
      ) : (
        <SoftNavForm
          className="nc-lift grid max-w-xl gap-3 rounded-[2rem] bg-gradient-to-br from-[#fff8fb] to-[#eef6fb] p-5 text-ink sm:grid-cols-[1fr_auto] sm:items-end sm:p-6"
          action="/compare"
        >
          <label className="grid min-w-0 flex-1 gap-1 text-sm">
            <span>比較する個体</span>
            <select name="animalId" defaultValue={selectedId} className="nc-input min-h-12">
              {animals.map((row) => (
                <option key={row.id} value={row.id}>
                  {animalTitle(row)}
                </option>
              ))}
            </select>
          </label>
          <PendingSubmitButton pendingLabel="表示しています…" className="nc-btn min-h-12 w-full sm:w-auto">
            見る
          </PendingSubmitButton>
        </SoftNavForm>
      )}

      {animals.length > 0 ? (
        <p className="text-sm leading-6 text-white/40">
          公開・非公開を問わない匿名集計です。海外データは含めません。条件を広げて集計します。
        </p>
      ) : null}

      {animal && comparison && cohort ? (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <Stat
              label="あなたの個体"
              value={
                comparison.mineWeight === null
                  ? "—"
                  : `${comparison.mineWeight.toFixed(1)}g`
              }
              tone="blush"
            />
            <Stat
              label="同条件の平均"
              value={
                comparison.comparable && comparison.average !== null
                  ? `${comparison.average.toFixed(1)}g`
                  : "—"
              }
              hint={
                comparison.comparable
                  ? `n=${comparison.sampleSize}`
                  : comparison.tone
              }
              tone="mist"
            />
            <Stat
              label="平均との差"
              value={comparison.vsAverage ?? "—"}
              hint={comparison.comparable ? comparison.tone : "件数不足"}
              tone="sage"
            />
          </div>
          <p className="text-sm text-white/55">
            条件：{cohort.tierLabel}（{cohort.sampleSize}匹）/ 月齢 {comparison.ageMonths ?? "不明"}ヶ月前後
          </p>
          {cohort.min !== null && cohort.max !== null && comparison.mineWeight !== null && cohort.max > cohort.min ? (
            <div className="nc-panel px-4 py-4">
              <div className="flex justify-between text-xs text-muted"><span>最小 {cohort.min.toFixed(1)}g</span><span>中央 {cohort.median?.toFixed(1)}g</span><span>最大 {cohort.max.toFixed(1)}g</span></div>
              <div className="relative mt-3 h-3 rounded-full bg-[#e3ecdf]">
                <div className="absolute top-1/2 h-6 w-1.5 -translate-y-1/2 rounded bg-[#d97a3f]" style={{ left: `${Math.min(98, Math.max(0, ((comparison.mineWeight - cohort.min) / (cohort.max - cohort.min)) * 100))}%` }} />
              </div>
              <p className="mt-2 text-sm font-bold">オレンジがあなたの個体（{comparison.mineWeight.toFixed(1)}g）</p>
            </div>
          ) : null}
          <Card>
            <GrowthChart
              mine={comparison.mineCurve}
              average={comparison.averageCurve}
              currentG={comparison.mineCurve[comparison.mineCurve.length - 1]?.weightG ?? null}
            />
          </Card>
          <Link href={`/animals/${animal.id}`} className="nc-btn-ghost w-fit">
            個体の体重を追加する
          </Link>
        </>
      ) : null}
    </div>
  );
}
