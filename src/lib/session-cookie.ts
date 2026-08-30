/** Chrome caps persistent cookies at 400 days. */
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 400;

export function persistentCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}
