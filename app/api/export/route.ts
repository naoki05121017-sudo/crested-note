import { requireAppUser } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";

function csv(rows: (string | number | null | undefined)[][]) {
  return rows.map((r) => r.map((v) => `"${String(v ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
}

export async function GET() {
  const user = await requireAppUser();
  const client = createAdminClient();
  const { data: animals } = await client.from("animals").select("id,name,sex,status").eq("user_id", user.id);
  const list = animals ?? [];
  const ids = list.map((a) => String(a.id));
  const nameById = new Map(list.map((a) => [String(a.id), String(a.name ?? "")]));
  const [{ data: weights }, { data: feedings }] = await Promise.all([
    client.from("weight_logs").select("animal_id,weighed_on,weight_g,notes").in("animal_id", ids),
    client.from("feeding_logs").select("animal_id,fed_at,food_name,notes").in("animal_id", ids),
  ]);
  const text = [
    "個体", csv([["名前", "性別", "状態"], ...list.map((a) => [a.name, a.sex, a.status])]),
    "", "体重", csv([["名前", "日付", "体重g", "メモ"], ...(weights ?? []).map((w) => [nameById.get(String(w.animal_id)), w.weighed_on, w.weight_g, w.notes])]),
    "", "給餌", csv([["名前", "日時", "餌", "メモ"], ...(feedings ?? []).map((f) => [nameById.get(String(f.animal_id)), f.fed_at, f.food_name, f.notes])]),
  ].join("\n");
  return new Response("\uFEFF" + text, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="crested-note.csv"',
    },
  });
}
