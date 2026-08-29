import { cookies } from "next/headers";
import type { AdminSession, Session, StaffSession } from "@/types";
import { demoStore, isDemoMode } from "@/server/db/demo-store";
import { createClient, createServiceClient } from "@/lib/supabase/server";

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
    if (demoAdmin === "true") {
      return {
        type: "admin",
        userId: "demo-admin",
        organizationId: demoStore.organization.id,
        email: demoStore.adminEmail,
      };
    }
    return null;
  }

  try {
    const supabase = await createClient();
    if (!supabase) return null;

    const {
      data: { user },
    } = await withTimeout(Promise.resolve(supabase.auth.getUser()), 8_000);
    if (!user) return null;

    const service = createServiceClient();
    if (!service) return null;

    const { data: profile } = await withTimeout(
      Promise.resolve(
        service
          .from("admin_profiles")
          .select("organization_id")
          .eq("id", user.id)
          .single(),
      ) as Promise<{ data: { organization_id: string } | null }>,
      8_000,
    );

    if (!profile) return null;

    return {
      type: "admin",
      userId: user.id,
      organizationId: profile.organization_id,
      email: user.email ?? "",
    };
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

export async function setStaffSession(session: StaffSession) {
  const cookieStore = await cookies();
  cookieStore.set(STAFF_SESSION_COOKIE, JSON.stringify(session), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
}

export async function clearStaffSession() {
  const cookieStore = await cookies();
  cookieStore.delete(STAFF_SESSION_COOKIE);
}

export async function setDemoAdminSession() {
  const cookieStore = await cookies();
  cookieStore.set(DEMO_ADMIN_COOKIE, "true", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24,
  });
}

export async function clearDemoAdminSession() {
  const cookieStore = await cookies();
  cookieStore.delete(DEMO_ADMIN_COOKIE);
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
