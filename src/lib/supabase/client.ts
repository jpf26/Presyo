import { createBrowserClient } from "@supabase/ssr";
import { isDemoMode } from "@/server/db/demo-store";

export function createClient() {
  if (isDemoMode()) return null;
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
