import { createAdminClient } from "@/lib/supabase/admin";
import { ageInMonths } from "@/lib/stats/math";

const BUCKETS = [
  { id: "0-3", label: "0〜3ヶ月", min: 0, max: 3 },
  { id: "3-6", label: "3〜6ヶ月", min: 3, max: 6 },
  { id: "6-12", label: "6〜12ヶ月", min: 6, max: 12 },
  { id: "12-24", label: "1〜2年", min: 12, max: 24 },
  { id: "24+", label: "2年以上", min: 24, max: Infinity },
];

export async function fetchJapanStatsDirect() {
  const client = createAdminClient();
  const { data: animals } = await client.from("animals").select("id, sex, status, hatch_date, morph_label");
  const rows = animals ?? [];
  const ids = rows.map((a) => String(a.id));
  const { data: weights } = await client.from("weight_logs").select("animal_id, weighed_on, weight_g").in("animal_id", ids).order("weighed_on", { ascending: false });
  const latest = new Map<string, { weighedOn: string; weightG: number }>();
  for (const w of weights ?? []) {
    const id = String(w.animal_id);
    if (!latest.has(id)) latest.set(id, { weighedOn: String(w.weighed_on), weightG: Number(w.weight_g) });
  }
  const values = [...latest.values()].map((v) => v.weightG);
  const morphCounts = new Map<string, number>();
  for (const a of rows) {
    const label = String(a.morph_label ?? "").trim();
    if (label) morphCounts.set(label, (morphCounts.get(label) ?? 0) + 1);
  }
  return {
    registered: rows.length,
    living: rows.filter((a) => a.status !== "deceased" && a.status !== "sold").length,
    bySex: {
      male: rows.filter((a) => a.sex === "male").length,
      female: rows.filter((a) => a.sex === "female").length,
      unknown: rows.filter((a) => a.sex !== "male" && a.sex !== "female").length,
    },
    morphs: [...morphCounts.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count).slice(0, 10),
    meanLatestWeight: values.length ? values.reduce((s, v) => s + v, 0) / values.length : null,
    weightSample: values.length,
    buckets: BUCKETS.map((b) => {
      const inBucket = rows.flatMap((a) => {
        const l = latest.get(String(a.id));
        if (!l) return [];
        const age = ageInMonths(String(a.hatch_date ?? ""), l.weighedOn);
        return age !== null && age >= b.min && age < b.max ? [l.weightG] : [];
      });
      return { id: b.id, label: b.label, n: inBucket.length, average: inBucket.length ? inBucket.reduce((s, v) => s + v, 0) / inBucket.length : null };
    }),
  };
}
