import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://jdddzowtuhrkxzgmbxbt.supabase.co";
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_SZz_WS3K2c7CSzig1JLsHg_lO6AS9-D";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface RegistrationRecord {
  id?: string;
  reg_id: string;
  full_name: string;
  gender: string;
  birth_date: string;
  age: string;
  address: string;
  whatsapp: string;
  status: string;
  institution?: string | null;
  motivation: string;
  registration_status?: string;
  created_at?: string;
}

export interface AdminUser {
  id: string;
  email: string;
  full_name?: string;
  role: "admin" | "superadmin" | "pelatih";
  created_at?: string;
}

export interface MemberRecord {
  id?: string;
  member_id?: string;
  full_name: string;
  belt_level: string; // e.g. "Sabuk Putih (Kyu 10)", "Sabuk Oranye (Kyu 9)", "Sabuk Biru (Kyu 7)", "Sabuk Biru Strip (Kyu 6)", "Sabuk Kuning (Kyu 5)", "Sabuk Kuning Strip (Kyu 4)", "Sabuk Hijau (Kyu 3)", "Sabuk Hijau Strip (Kyu 2)", "Sabuk Coklat (Kyu 2)", "Sabuk Coklat Strip (Kyu 1)", "Sabuk Hitam (Dan 1)"
  phone: string;
  dojo_branch: string;
  gender?: "Laki-laki" | "Perempuan" | string;
  age?: string;
  is_active: boolean;
  joined_date?: string;
  created_at?: string;
}

export interface AttendanceRecord {
  id?: string;
  member_id?: string;
  member_name: string;
  belt_level: string;
  dojo_branch: string;
  session_name: string;
  checkin_time: string; // e.g. "16:15:30"
  date_str: string; // e.g. "2026-09-19"
  status: "Hadir" | "Alpa" | "Izin" | "Sakit";
  distance_meters?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  notes?: string;
  created_at?: string;
}

export interface AttendanceSettings {
  id?: string;
  open_time: string; // e.g. "15:00"
  close_time: string; // e.g. "21:00"
  dojo_lat: number; // e.g. -5.147665 (Dojo Racing / Makassar / WITA default)
  dojo_lng: number; // e.g. 119.432731
  max_radius_meters: number; // default: 50
  is_gps_enabled: boolean;
  is_time_restriction_enabled: boolean;
  timezone_label: string; // "WITA"
}

// Standard Kyokushin Belt Hierarchy as requested
export const KYOKUSHIN_BELT_OPTIONS = [
  "Sabuk Putih (Kyu 10)",
  "Sabuk Oranye (Kyu 9)",
  "Sabuk Biru (Kyu 8)",
  "Sabuk Biru Strip (Kyu 7)",
  "Sabuk Kuning (Kyu 6)",
  "Sabuk Kuning Strip (Kyu 5)",
  "Sabuk Hijau (Kyu 4)",
  "Sabuk Hijau Strip (Kyu 3)",
  "Sabuk Coklat (Kyu 2)",
  "Sabuk Coklat Strip (Kyu 1)",
  "Sabuk Hitam (Dan 1)",
];

// Haversine formula to compute distance between 2 GPS coordinates in meters
export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3; // Earth radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
}

export const DEFAULT_ATTENDANCE_SETTINGS: AttendanceSettings = {
  open_time: "15:00",
  close_time: "21:00",
  dojo_lat: -5.140223,
  dojo_lng: 119.442611,
  max_radius_meters: 50,
  is_gps_enabled: true,
  is_time_restriction_enabled: true,
  timezone_label: "WITA",
};

/** Normalize settings rows from both custom and supabase_schema.sql column names. */
export function normalizeAttendanceSettings(
  raw: Record<string, any> | null | undefined,
  fallback: AttendanceSettings = DEFAULT_ATTENDANCE_SETTINGS
): AttendanceSettings {
  if (!raw || typeof raw !== "object") return fallback;

  return {
    id: raw.id ?? fallback.id,
    open_time: raw.open_time || raw.schedule_start || fallback.open_time,
    close_time: raw.close_time || raw.schedule_end || fallback.close_time,
    dojo_lat: typeof raw.dojo_lat === "number" ? raw.dojo_lat : fallback.dojo_lat,
    dojo_lng: typeof raw.dojo_lng === "number" ? raw.dojo_lng : fallback.dojo_lng,
    max_radius_meters:
      typeof raw.max_radius_meters === "number"
        ? raw.max_radius_meters
        : typeof raw.dojo_radius_meters === "number"
        ? raw.dojo_radius_meters
        : fallback.max_radius_meters,
    is_gps_enabled:
      typeof raw.is_gps_enabled === "boolean"
        ? raw.is_gps_enabled
        : typeof raw.is_strict_radius === "boolean"
        ? raw.is_strict_radius
        : fallback.is_gps_enabled,
    is_time_restriction_enabled:
      typeof raw.is_time_restriction_enabled === "boolean"
        ? raw.is_time_restriction_enabled
        : fallback.is_time_restriction_enabled,
    timezone_label: raw.timezone_label || fallback.timezone_label || "WITA",
  };
}

/** Check whether the given instant falls within openTime..closeTime in WITA (Asia/Makassar). */
export function isWithinWitaSession(
  openTime?: string,
  closeTime?: string,
  now: Date = new Date()
): boolean {
  if (!openTime || !closeTime) return true;
  const [openH, openM] = openTime.split(":").map(Number);
  const [closeH, closeM] = closeTime.split(":").map(Number);
  if (Number.isNaN(openH) || Number.isNaN(closeH)) return true;

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Makassar",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const hourPart = Number(parts.find((p) => p.type === "hour")?.value ?? now.getHours());
  const minPart = Number(parts.find((p) => p.type === "minute")?.value ?? now.getMinutes());
  const currentTotalMin = (hourPart % 24) * 60 + minPart;
  const openTotalMin = openH * 60 + (openM || 0);
  const closeTotalMin = closeH * 60 + (closeM || 0);

  if (openTotalMin <= closeTotalMin) {
    return currentTotalMin >= openTotalMin && currentTotalMin <= closeTotalMin;
  }
  return currentTotalMin >= openTotalMin || currentTotalMin <= closeTotalMin;
}
