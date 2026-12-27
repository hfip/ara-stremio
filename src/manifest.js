import {
  ADDON_ID,
  ADDON_NAME,
  ADDON_VERSION,
  FALLBACK_GENRES,
} from "./config.js";
import { loadCatalog, topGenres } from "./data.js";

function extraFor({ search = false, genre = false, skip = true, genres = [] } = {}) {
  const extra = [];
  if (search) extra.push({ name: "search", isRequired: false });
  if (genre) extra.push({ name: "genre", isRequired: false, options: genres });
  if (skip) extra.push({ name: "skip", isRequired: false });
  return extra;
}

function extraSupported({ search = false, genre = false, skip = true } = {}) {
  const extraSupported = [];
  if (search) extraSupported.push("search");
  if (genre) extraSupported.push("genre");
  if (skip) extraSupported.push("skip");
  return extraSupported;
}

export async function buildManifest() {
  let genres = FALLBACK_GENRES;
  try {
    const catalog = await loadCatalog();
    const dynamic = topGenres(catalog.titles);
    if (dynamic.length) genres = dynamic;
  } catch (error) {
    console.error("Unable to load catalog genres for manifest", error);
  }

  const catalogs = [
    {
      type: "series",
      id: "ara-series",
      name: "Arabic Series / مسلسلات",
      extra: extraFor({ search: true, genre: true, genres }),
      extraSupported: extraSupported({ search: true, genre: true }),
    },
    {
      type: "series",
      id: "ara-originals",
      name: "Originals / أعمال أصلية",
      extra: extraFor({ search: true }),
      extraSupported: extraSupported({ search: true }),
    },
    {
      type: "series",
      id: "ara-programs",
      name: "Programs / برامج",
      extra: extraFor({ search: true, genre: true, genres }),
      extraSupported: extraSupported({ search: true, genre: true }),
    },
    {
      type: "movie",
      id: "ara-movies",
      name: "Arabic Movies / أفلام",
      extra: extraFor({ search: true, genre: true, genres }),
      extraSupported: extraSupported({ search: true, genre: true }),
    },
    {
      type: "series",
      id: "ara-recent-series",
      name: "Recently Added Series / أحدث المسلسلات",
      extra: extraFor({}),
      extraSupported: extraSupported({}),
    },
    {
      type: "movie",
      id: "ara-recent-movies",
      name: "Recently Added Movies / أحدث الأفلام",
      extra: extraFor({}),
      extraSupported: extraSupported({}),
    },
  ];

  return {
    id: ADDON_ID,
    version: ADDON_VERSION,
    name: ADDON_NAME,
    description:
      "Catalog and metadata addon for Arabic and English movies, series, and programs. Provides posters, artwork, and episode listings. Does not host or provide video streams.",
    resources: ["catalog", "meta"],
    types: ["series", "movie"],
    idPrefixes: ["ara:", "tt"],
    catalogs,
    behaviorHints: {
      configurable: false,
      configurationRequired: false,
    },
  };
}
