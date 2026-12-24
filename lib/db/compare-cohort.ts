import { createAdminClient } from "@/lib/supabase/admin";
import { ageInMonths } from "@/lib/stats/math";

export async function fetchCompareCohortWide(options: {
  excludeAnimalId: string;
  sex: string;
  morphKey: string;
  ageMonths: number | null;
}) {
  const client = createAdminClient();
  const { data: animals } = await client
    .from("animals")
    .select("id, sex, hatch_date, stats_morph_key, status")
    .neq("id", options.excludeAnimalId);
  const rows = (animals ?? []).filter((a) => a.status !== "deceased");
  const ids = rows.map((a) => String(a.id));
  const { data: weights } = await client
    .from("weight_logs")
    .select("animal_id, weighed_on, weight_g")
    .in("animal_id", ids)
    .order("weighed_on", { ascending: false });
  const latest = new Map<string, { weighedOn: string; weightG: number }>();
  for (const w of weights ?? []) {
    const id = String(w.animal_id);
    if (!latest.has(id)) latest.set(id, { weighedOn: String(w.weighed_on), weightG: Number(w.weight_g) });
  }
  const withWeight = rows.filter((a) => latest.has(String(a.id)));
  const ageOf = (a: (typeof rows)[number]) => {
    const l = latest.get(String(a.id));
    return l ? ageInMonths(String(a.hatch_date ?? ""), l.weighedOn) : null;
  };
  const nearAge = (a: (typeof rows)[number], span: number) => {
    if (options.ageMonths === null) return true;
    const age = ageOf(a);
    return age !== null && Math.abs(age - options.ageMonths) <= span;
  };
  const tiers: { label: string; rows: typeof rows }[] = [
    { label: "同じモルフ・同じ性別・近い月齢", rows: withWeight.filter((a) => a.sex === options.sex && String(a.stats_morph_key ?? "") === options.morphKey && nearAge(a, 3)) },
    { label: "同じ性別・近い月齢", rows: withWeight.filter((a) => a.sex === options.sex && nearAge(a, 3)) },
    { label: "近い月齢", rows: withWeight.filter((a) => nearAge(a, 6)) },
    { label: "全国の全個体", rows: withWeight },
  ];
  const tier = tiers.find((t) => t.rows.length >= 3) ?? tiers[tiers.length - 1];
  const values = tier.rows.map((a) => latest.get(String(a.id))!.weightG).sort((x, y) => x - y);
  const average = values.length ? values.reduce((s, v) => s + v, 0) / values.length : null;
  return {
    sampleSize: values.length,
    average,
    curve: [] as { month: number; weightG: number }[],
    tierLabel: tier.label,
    min: values[0] ?? null,
    max: values[values.length - 1] ?? null,
    median: values.length ? values[Math.floor(values.length / 2)] : null,
  };
}
