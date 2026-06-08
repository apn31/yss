import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, isValid, parseISO } from "date-fns";
import { DISTRICT_CODES, type District } from "@/types";

/** Merge Tailwind class names, resolving conflicts (clsx + tailwind-merge). */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Format a date (ISO string or Date) for display. Returns "" for null/invalid
 * input so pages never crash on missing data.
 */
export function formatDate(
  value?: string | Date | null,
  pattern = "dd MMM yyyy",
): string {
  if (!value) return "";
  const date = typeof value === "string" ? parseISO(value) : value;
  return isValid(date) ? format(date, pattern) : "";
}

/** Format a Postgres TIME value ("18:30:00") as "6:30 PM". */
export function formatTime(value?: string | null): string {
  if (!value) return "";
  const parsed = parseISO(`1970-01-01T${value}`);
  return isValid(parsed) ? format(parsed, "h:mm a") : "";
}

/** Format an integer rupee amount as Indian currency (₹1,200). */
export function formatCurrency(amount?: number | null): string {
  const value = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

/**
 * Build a member ID in the format YKS-<DISTRICT>-<YEAR>-<SEQUENCE>.
 * Example: generateMemberId("Malappuram", 42, 2024) -> "YKS-MLP-2024-0042".
 */
export function generateMemberId(
  district: District,
  sequence: number,
  year: number = new Date().getFullYear(),
): string {
  const code = DISTRICT_CODES[district] ?? "XXX";
  const seq = String(Math.max(0, Math.trunc(sequence)))
    .padStart(4, "0")
    .slice(-4);
  return `YKS-${code}-${year}-${seq}`;
}

/** Convert a name into a URL-safe slug (used for upasabha slugs). */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Up to two uppercase initials from a name (for avatars). Falls back to "?". */
export function getInitials(name?: string | null): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  const initials = parts.map((p) => p.charAt(0).toUpperCase()).join("");
  return initials || "?";
}

/** Normalise an Indian mobile number to 10 digits (strips +91 / spaces). */
export function normalisePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

/** Convert a 10-digit Indian mobile number to E.164 (+91XXXXXXXXXX). */
export function toE164(phone: string): string {
  const ten = normalisePhone(phone);
  return `+91${ten}`;
}

/** True when a date string/Date is today or in the future (ignores time). */
export function isUpcoming(value?: string | Date | null): boolean {
  if (!value) return false;
  const date = typeof value === "string" ? parseISO(value) : value;
  if (!isValid(date)) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date.getTime() >= today.getTime();
}
