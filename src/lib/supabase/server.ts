import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import {
  getSupabaseAnonKey,
  getSupabaseServiceKey,
  getSupabaseUrl,
  hasSupabaseConfig,
} from "@/lib/supabase/env";
import { persistentCookieOptions, SESSION_MAX_AGE_SECONDS } from "@/lib/session-cookie";

export async function createClient() {
  const url = getSupabaseUrl();
  const anonKey = getSupabaseAnonKey();
  if (!hasSupabaseConfig() || !url || !anonKey) return null;

  const cookieStore = await cookies();
  const cookieOptions = persistentCookieOptions();

  return createServerClient(url, anonKey, {
    cookieOptions: {
      path: cookieOptions.path,
      sameSite: cookieOptions.sameSite,
      secure: cookieOptions.secure,
      maxAge: SESSION_MAX_AGE_SECONDS,
    },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, {
              ...cookieOptions,
              ...options,
              maxAge: options.maxAge === 0 ? 0 : SESSION_MAX_AGE_SECONDS,
            }),
          );
        } catch {
          // Server component — ignore
        }
      },
    },
  });
}

export function createServiceClient() {
  const url = getSupabaseUrl();
  const serviceKey = getSupabaseServiceKey();
  if (!hasSupabaseConfig() || !url || !serviceKey) return null;

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { createClient: createSupabaseClient } = require("@supabase/supabase-js");
  return createSupabaseClient(url, serviceKey);
}
