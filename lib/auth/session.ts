import { cache } from "react";
import { unstable_cache } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { storedDisplayName } from "@/lib/community/album-comments";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { hasSupabaseAuthCookie } from "@/lib/auth/supabase-auth-cookie";
import { readVerifiedSessionUser } from "@/lib/auth/verified-request-user";

export type SessionUser = {
  id: string;
  email: string;
};

export const getSessionUser = cache(async function getSessionUser(): Promise<SessionUser | null> {
  const headerList = await headers();
  const verified = readVerifiedSessionUser(headerList);
  if (verified !== undefined) return verified;
  const cookieStore = await cookies();
  if (!hasSupabaseAuthCookie(cookieStore.getAll())) return null;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? "" };
});

export async function requireSessionUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

const readStoredDisplayName = unstable_cache(
  async (userId: string): Promise<string> => {
  const client = createAdminClient();
  const { data, error } = await client
    .from("profiles")
    .select("display_name")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error(`プロフィールを読めません: ${error.message}`);
    return storedDisplayName(String(data?.display_name ?? ""));
  },
  ["stored-display-name"],
  { revalidate: 300 },
);

export const getOwnStoredDisplayName = cache(readStoredDisplayName);

export async function requireAppUser(): Promise<SessionUser> {
  // Nickname gate lives in the app layout; re-checking here added a DB
  // round-trip to every save.
  return requireSessionUser();
}

export async function ensureProfile(user: SessionUser, displayName = "") {
  const client = createAdminClient();
  const { data: existing } = await client
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();
  if (existing?.id) return;
  const { error } = await client.from("profiles").upsert(
    {
      id: user.id,
      display_name: storedDisplayName(displayName),
      collection_name: "クレスノート",
      prefecture: "",
      public_by_default: false,
    },
    { onConflict: "id" },
  );
  if (error) {
    throw new Error(`プロフィールを作れません: ${error.message}`);
  }
}
