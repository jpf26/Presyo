import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseAnonKey, getSupabaseUrl, hasSupabaseConfig } from "@/lib/supabase/env";
import { persistentCookieOptions, SESSION_MAX_AGE_SECONDS } from "@/lib/session-cookie";

export function createClient() {
  const url = getSupabaseUrl();
  const anonKey = getSupabaseAnonKey();
  if (!hasSupabaseConfig() || !url || !anonKey) return null;
  const cookieOptions = persistentCookieOptions();
  return createBrowserClient(url, anonKey, {
    cookieOptions: {
      path: cookieOptions.path,
      sameSite: cookieOptions.sameSite,
      secure: cookieOptions.secure,
      maxAge: SESSION_MAX_AGE_SECONDS,
    },
  });
}
