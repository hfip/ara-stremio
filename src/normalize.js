const ARABIC_DIACRITICS = /[\u064B-\u065F\u0670\u0640]/g;

export function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(ARABIC_DIACRITICS, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function matchesQuery(title, query) {
  const needle = normalizeText(query);
  if (!needle) return true;
  const haystacks = [title?.title_ar, title?.title_en, title?.name]
    .map(normalizeText)
    .filter(Boolean);
  return haystacks.some((haystack) => haystack.includes(needle));
}

export function displayName(title) {
  const arabic = String(title?.title_ar ?? "").trim();
  const english = String(title?.title_en ?? "").trim();
  return arabic || english || `Title ${title?.id ?? ""}`.trim();
}

export function displayDescription(title) {
  const arabic = String(title?.description_ar ?? "").trim();
  const english = String(title?.description_en ?? "").trim();
  return arabic || english || "";
}

export function genreNames(genres) {
  if (!Array.isArray(genres)) return [];
  return genres
    .map((genre) => {
      if (typeof genre === "string") return genre.trim();
      if (genre && typeof genre === "object") {
        return String(genre.title_ar || genre.title_en || genre.name || "").trim();
      }
      return "";
    })
    .filter(Boolean);
}

export function stremioType(sourceType) {
  return String(sourceType || "").toUpperCase() === "MOVIE" ? "movie" : "series";
}

export function metaIdFor(title) {
  const imdb = String(title?.imdb_id || title?.imdbId || "").trim();
  if (/^tt\d+$/i.test(imdb)) return imdb.toLowerCase();
  return `ara:${title.id}`;
}

export function parseImdbId(value) {
  const raw = String(value || "").trim();
  return /^tt\d+$/i.test(raw) ? raw.toLowerCase() : null;
}

export function parseAraId(value) {
  const raw = decodeURIComponent(String(value || "").trim());
  if (raw.startsWith("ara:")) {
    const id = raw.slice(4);
    return id || null;
  }
  if (/^\d+$/.test(raw)) return raw;
  return null;
}

export function formatRuntime(seconds) {
  const value = Number(seconds);
  if (!Number.isFinite(value) || value <= 0) return undefined;
  const minutes = Math.max(1, Math.round(value / 60));
  return `${minutes} min`;
}

export function formatReleaseInfo(title) {
  const year = title?.year;
  if (!year) return undefined;
  const type = String(title?.type || "").toUpperCase();
  if (type === "MOVIE") return String(year);
  return `${year}-`;
}

export function toIsoDate(value) {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toISOString();
}

export function personName(person) {
  return String(person?.name_ar || person?.name_en || person?.name || "").trim();
}
