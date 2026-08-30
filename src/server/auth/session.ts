import { cookies } from "next/headers";
import type { AdminSession, Session, StaffSession } from "@/types";
import { demoStore, isDemoMode } from "@/server/db/demo-store";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { persistentCookieOptions } from "@/lib/session-cookie";

const STAFF_SESSION_COOKIE = "staff_session";
const DEMO_ADMIN_COOKIE = "demo_admin_session";

export async function getSession(): Promise<Session | null> {
  const cookieStore = await cookies();

  const staffCookie = cookieStore.get(STAFF_SESSION_COOKIE)?.value;
  if (staffCookie) {
    try {
      const session = JSON.parse(staffCookie) as StaffSession;
      if (session.type === "staff") return session;
    } catch {
      // ignore
    }
  }

  if (isDemoMode()) {
    const demoAdmin = cookieStore.get(DEMO_ADMIN_COOKIE)?.value;
    if (demoAdmin === "true") return demoAdminSession();
    return null;
  }

  try {
    const supabase = await createClient();
    if (!supabase) return null;

    const {
      data: { user },
    } = await withTimeout(Promise.resolve(supabase.auth.getUser()), 8_000);
    if (!user) return null;

    return loadAdminSession(user.id, user.email ?? "");
  } catch {
    return null;
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Timed out")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err: unknown) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

export function demoAdminSession(): AdminSession {
  return {
    type: "admin",
    userId: "demo-admin",
    organizationId: demoStore.organization.id,
    email: demoStore.adminEmail,
  };
}

export async function loadAdminSession(
  userId: string,
  email: string,
): Promise<AdminSession | null> {
  const service = createServiceClient();
  if (!service) return null;

  const { data: profile } = await service
    .from("admin_profiles")
    .select("organization_id")
    .eq("id", userId)
    .single();

  if (!profile) return null;

  return {
    type: "admin",
    userId,
    organizationId: profile.organization_id,
    email,
  };
}

export async function setStaffSession(session: StaffSession) {
  const cookieStore = await cookies();
  cookieStore.set(STAFF_SESSION_COOKIE, JSON.stringify(session), persistentCookieOptions());
}

export async function clearStaffSession() {
  const cookieStore = await cookies();
  cookieStore.set(STAFF_SESSION_COOKIE, "", { ...persistentCookieOptions(), maxAge: 0 });
}

export async function setDemoAdminSession() {
  const cookieStore = await cookies();
  cookieStore.set(DEMO_ADMIN_COOKIE, "true", persistentCookieOptions());
}

export async function clearDemoAdminSession() {
  const cookieStore = await cookies();
  cookieStore.set(DEMO_ADMIN_COOKIE, "", { ...persistentCookieOptions(), maxAge: 0 });
}

export function requireAdmin(session: Session | null): AdminSession {
  if (!session || session.type !== "admin") {
    throw new Error("Unauthorized");
  }
  return session;
}

export function requireStaff(session: Session | null): StaffSession {
  if (!session || session.type !== "staff") {
    throw new Error("Unauthorized");
  }
  return session;
}

export { STAFF_SESSION_COOKIE, DEMO_ADMIN_COOKIE };
