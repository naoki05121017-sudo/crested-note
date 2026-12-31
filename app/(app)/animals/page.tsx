import { Suspense } from "react";
import Link from "next/link";
import { AnimalsCollection } from "@/app/(app)/animals/animals-collection";
import { AnimalsFilter } from "@/app/(app)/animals/animals-filter";
import {
  CrestLinkRedeemCard,
  CrestLinkRedeemFallback,
} from "@/app/(app)/animals/crest-link-redeem";
import { requireAppUser } from "@/lib/auth/session";
import { addFeedingForAll, addWeightsForAll, deleteTodayFeedings } from "@/app/(app)/animals/actions";
import { MutationForm } from "@/app/components/mutation-form";
import { PendingSubmitButton } from "@/app/components/pending-submit-button";
import { getSettings } from "@/lib/db/queries";
import {
  listGenesForAnimals,
  listLatestFeedingsForAnimals,
  listLatestWeightsForAnimals,
  listOwnedAnimalsPage,
} from "@/lib/db/animal-io";
import { hydrateAnimal } from "@/lib/db/queries";
import type { AnimalRecord, DatabaseFile } from "@/lib/db/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "個体" };

function emptyGeneDb(records: AnimalRecord[], genes: DatabaseFile["genes"]): DatabaseFile {
  return {
    animals: records,
    genes,
    weights: [],
    breedings: [],
    clutches: [],
    eggs: [],
    projects: [],
    projectMembers: [],
    predictions: [],
    settings: {
      displayName: "",
      collectionName: "",
      prefecture: "",
      publicByDefault: false,
      feedingFoods: ["コオロギ", "レパシー", "Pangea", "クレスミックス"],
    },
    feedback: [],
    crestLinkSeq: 0,
    animalCodeSeq: 0,
    crestLinks: [],
    crestLinkTransfers: [],
  };
}

export default async function AnimalsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const sex = typeof params.sex === "string" ? params.sex : "";
  const status = typeof params.status === "string" ? params.status : "";
  const page = Number.parseInt(typeof params.page === "string" ? params.page : "1", 10);
  const user = await requireAppUser();
  const listed = await listOwnedAnimalsPage(user.id, {
    q,
    sex,
    status,
    page: Number.isFinite(page) ? page : 1,
  });
  const ids = listed.records.map((row) => row.id);
  const [genes, latestRows, feedingRows, settings] = await Promise.all([
    listGenesForAnimals(ids),
    listLatestWeightsForAnimals(ids),
    listLatestFeedingsForAnimals(ids),
    getSettings(),
  ]);
  const db = emptyGeneDb(listed.records, genes);
  const animals = listed.records.map((record) => hydrateAnimal(db, record));
  const latestById: Record<string, { weightG: number } | undefined> = {};
  for (const row of latestRows) {
    latestById[row.animalId] = { weightG: row.weightG };
  }
  const fedById: Record<string, string | undefined> = {};
  for (const row of feedingRows) fedById[row.animalId] = row.fedOn;
  animals.sort((a, b) => (fedById[a.id] ?? "").localeCompare(fedById[b.id] ?? ""));
  const todayJst = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
  const pageCount = Math.max(1, Math.ceil(listed.total / listed.pageSize));
  const query = new URLSearchParams();
  if (q) query.set("q", q);
  if (sex) query.set("sex", sex);
  if (status) query.set("status", status);
  function pageHref(target: number) {
    const next = new URLSearchParams(query);
    if (target > 1) next.set("page", String(target));
    const text = next.toString();
    return text ? `/animals?${text}` : "/animals";
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <h1 className="text-[1.65rem] font-semibold leading-tight tracking-tight text-white sm:text-3xl">
          個体
        </h1>
        <Link href="/animals/new" className="nc-btn h-10 min-h-10 px-4 text-sm">
          新規登録
        </Link>
      </div>
      <AnimalsFilter q={q} sex={sex} status={status} />

      {listed.total > 0 ? (
        <details className="nc-panel px-4 py-3">
          <summary className="cursor-pointer text-sm font-bold">給餌を一括記録</summary>
          <MutationForm action={addFeedingForAll} className="mt-3 flex flex-col gap-2 text-ink">
            <label className="flex items-center justify-between gap-3 text-sm font-semibold">
              <span>餌をあげた日</span>
              <input type="date" name="fedOn" defaultValue={todayJst} max={todayJst} className="nc-input w-40 min-w-0" />
            </label>
            <p className="text-xs text-muted">記録を忘れてた分は、日付を戻して記録できます。</p>
            {animals.filter((a) => a.status !== "sold" && a.status !== "deceased").map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-3 text-sm font-semibold">
                <span className="min-w-0 truncate">{a.name}</span>
                <span className="flex shrink-0 gap-1">
                  {settings.feedingFoods.map((food) => (
                    <label key={food} className="cursor-pointer">
                      <input type="radio" name={`food_${a.id}`} value={food} className="peer sr-only" />
                      <span className="block rounded-full border border-line bg-white px-2.5 py-1.5 text-xs font-medium shadow-sm peer-checked:bg-[#2f5d45] peer-checked:text-white">{food}</span>
                    </label>
                  ))}
                </span>
              </div>
            ))}
            <PendingSubmitButton pendingLabel="記録しています…" className="nc-btn w-full">
              選んだ子だけ記録
            </PendingSubmitButton>
          </MutationForm>
          <MutationForm action={deleteTodayFeedings} className="mt-2 flex items-center gap-2">
            <input type="date" name="fedOn" defaultValue={todayJst} max={todayJst} aria-label="消す給餌記録の日付" className="nc-input w-40 min-w-0 shrink-0" />
            <button type="submit" className="nc-btn-ghost min-h-10 flex-1 px-4 text-sm">この日の給餌記録を全部消す</button>
          </MutationForm>
        </details>
      ) : null}

      {animals.length === 0 ? (
        <section className="nc-panel px-5 py-10 text-center text-ink sm:p-12">
          <p className="text-lg font-semibold">まずクレスを登録しましょう</p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
            写真・体重・成長を残せます。
          </p>
          <Link href="/animals/new" className="nc-btn mt-6 min-h-12">
            個体を登録
          </Link>
        </section>
      ) : (
        <>
        <details className="nc-panel px-4 py-3">
        <summary className="cursor-pointer text-sm font-bold">体重を一括記録</summary>
        <MutationForm action={addWeightsForAll} className="mt-3 flex flex-col gap-2">
          {animals.filter((a) => a.status !== "sold" && a.status !== "deceased").map((a) => (
            <label key={a.id} className="flex items-center justify-between gap-3 text-sm font-semibold">
              <span className="min-w-0 truncate">{a.name}</span>
              <span className="flex shrink-0 items-center gap-1">
                <input name={`weight_${a.id}`} inputMode="decimal" placeholder={latestById[a.id] ? String(latestById[a.id]?.weightG) : ""} className="nc-input w-24 px-3 py-2 text-right" />
                g
              </span>
            </label>
          ))}
          <button type="submit" className="nc-btn min-h-11 w-full">入れた子だけ記録</button>
        </MutationForm>
      </details>
      <AnimalsCollection animals={animals} latestById={latestById} fedById={fedById} />
        </>
      )}

      {listed.total > listed.pageSize ? (
        <nav className="flex flex-wrap items-center justify-between gap-3 text-sm text-white/70">
          <p>
            {listed.total}件中 {(listed.page - 1) * listed.pageSize + 1}–
            {Math.min(listed.page * listed.pageSize, listed.total)}件
          </p>
          <div className="flex gap-2">
            {listed.page > 1 ? (
              <Link href={pageHref(listed.page - 1)} className="nc-btn-ghost">
                前へ
              </Link>
            ) : null}
            {listed.page < pageCount ? (
              <Link href={pageHref(listed.page + 1)} className="nc-btn-ghost">
                次へ
              </Link>
            ) : null}
          </div>
        </nav>
      ) : null}

      <Suspense fallback={<CrestLinkRedeemFallback />}>
        <CrestLinkRedeemCard />
      </Suspense>
    </div>
  );
}
