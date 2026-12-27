export const ADDON_ID = "org.hfip.arastremio";
export const ADDON_VERSION = "1.0.0";
export const ADDON_NAME = "Ara Stremio";
export const PAGE_SIZE = 100;
export const CACHE_TTL_MS = 30 * 60 * 1000;
export const CACHE_CONTROL = "public, s-maxage=1800, stale-while-revalidate=86400";

export const DEFAULT_DATA_BASE_URL =
  "https://raw.githubusercontent.com/hfip/Shahid-artwork-index/main/data";

export function getDataBaseUrl() {
  return (process.env.DATA_BASE_URL || DEFAULT_DATA_BASE_URL).replace(/\/+$/, "");
}

export const FALLBACK_GENRES = [
  "دراما",
  "وثائقي",
  "كوميدي",
  "أجنبي",
  "اجتماعي",
  "ترفيه",
  "رسوم متحركة",
  "عمل غنائي",
  "رياضة",
  "إثارة",
  "أكشن",
  "سعودي",
  "مغامرة",
  "برنامج حواري",
  "جريمة",
  "رومانسي",
  "مصري",
  "تاريخي",
  "عائلي",
  "سيرة ذاتية",
];
