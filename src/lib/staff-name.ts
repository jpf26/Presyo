import { z } from "zod";

/** Letters only — no numbers, spaces, or punctuation. Case is ignored when matching. */
export const STAFF_NAME_PATTERN = /^\p{L}+$/u;

export const staffNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a name")
  .regex(STAFF_NAME_PATTERN, "Letters only — no spaces, numbers, or symbols");

export function lettersOnly(value: string): string {
  return value.replace(/[^\p{L}]/gu, "");
}

export function sameStaffName(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase();
}
