import { PAGE_SIZE } from "./config.js";
import { indexCatalog, isAvailable, loadCatalog, loadRecent } from "./data.js";
import {
  displayName,
  formatReleaseInfo,
  genreNames,
  matchesQuery,
  metaIdFor,
  normalizeText,
  stremioType,
} from "./normalize.js";

const CATALOG_IDS = new Set([
  "ara-series",
  "ara-originals",
  "ara-programs",
  "ara-movies",
  "ara-recent-series",
  "ara-recent-movies",
]);

export function parseExtra(extraSegment) {
  if (!extraSegment) return { search: "", genre: "", skip: 0 };
  let decoded = extraSegment;
  try {
    decoded = decodeURIComponent(extraSegment);
  } catch {
    decoded = extraSegment;
  }
  const params = new URLSearchParams(decoded);
  const skipRaw = Number.parseInt(params.get("skip") || "0", 10);
  return {
    search: params.get("search") || "",
    genre: params.get("genre") || "",
    skip: Number.isFinite(skipRaw) && skipRaw > 0 ? skipRaw : 0,
  };
}

function sortTitles(titles) {
  return [...titles].sort((a, b) => {
    const yearA = Number(a.year) || 0;
    const yearB = Number(b.year) || 0;
    if (yearA !== yearB) return yearB - yearA;
    return displayName(a).localeCompare(displayName(b), "ar");
  });
}

function matchesGenre(title, genre) {
  if (!genre) return true;
  const needle = normalizeText(genre);
  return genreNames(title.genres).some((item) => normalizeText(item) === needle);
}

function catalogFilter(catalogId, title) {
  const type = String(title.type || "").toUpperCase();
  switch (catalogId) {
    case "ara-series":
      return type === "SERIES";
    case "ara-programs":
      return type === "PROGRAM";
    case "ara-movies":
      return type === "MOVIE";
    case "ara-originals":
      return Boolean(title.shahid_original) && (type === "SERIES" || type === "PROGRAM");
    default:
      return false;
  }
}

export function toPreview(title) {
  const preview = {
    id: metaIdFor(title),
    type: stremioType(title.type),
    name: displayName(title),
    poster: title.poster || undefined,
    posterShape: "poster",
    background: title.backdrop || undefined,
    logo: title.logo_png || title.logo || undefined,
    releaseInfo: formatReleaseInfo(title),
    genres: genreNames(title.genres),
  };
  if (title.description_ar || title.description_en || title.description) {
    preview.description = title.description_ar || title.description_en || title.description;
  }
  return preview;
}

async function recentTitles(kind) {
  const [catalog, recent] = await Promise.all([loadCatalog(), loadRecent()]);
  const { byId } = indexCatalog(catalog.titles);
  const wanted =
    kind === "movie"
      ? (type) => type === "MOVIE"
      : (type) => type === "SERIES" || type === "PROGRAM";

  const seen = new Set();
  const titles = [];
  for (const item of recent.items) {
    if (item?.kind && item.kind !== "title") continue;
    const id = String(item.id);
    if (seen.has(id)) continue;
    const title = byId.get(id);
    if (!title || !isAvailable(title)) continue;
    if (!wanted(String(title.type || item.type || "").toUpperCase())) continue;
    seen.add(id);
    titles.push(title);
  }
  return titles;
}

export async function getCatalog(type, catalogId, extra = {}) {
  if (!CATALOG_IDS.has(catalogId)) return null;
  if (catalogId === "ara-movies" || catalogId === "ara-recent-movies") {
    if (type !== "movie") return { metas: [] };
  } else if (type !== "series") {
    return { metas: [] };
  }

  const { search = "", genre = "", skip = 0 } = extra;
  let titles;

  if (catalogId === "ara-recent-series") {
    titles = await recentTitles("series");
  } else if (catalogId === "ara-recent-movies") {
    titles = await recentTitles("movie");
  } else {
    const catalog = await loadCatalog();
    titles = sortTitles(catalog.titles.filter((title) => isAvailable(title) && catalogFilter(catalogId, title)));
  }

  if (genre) titles = titles.filter((title) => matchesGenre(title, genre));
  if (search) titles = titles.filter((title) => matchesQuery(title, search));

  const page = titles.slice(skip, skip + PAGE_SIZE).map(toPreview);
  return { metas: page };
}
