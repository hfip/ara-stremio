import { cached } from "./cache.js";
import { getDataBaseUrl } from "./config.js";
import { genreNames } from "./normalize.js";

async function fetchJson(path) {
  const url = `${getDataBaseUrl()}/${path.replace(/^\/+/, "")}`;
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "ara-stremio/1.0.0",
    },
  });
  if (!response.ok) {
    const error = new Error(`Failed to fetch ${url}: ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

export async function loadCatalog() {
  return cached("catalog.json", async () => {
    const payload = await fetchJson("catalog.json");
    const titles = Array.isArray(payload?.titles) ? payload.titles : [];
    return {
      generated_at: payload?.generated_at ?? null,
      count: payload?.count ?? titles.length,
      titles,
    };
  });
}

export async function loadRecent() {
  return cached("recent.json", async () => {
    const payload = await fetchJson("recent.json");
    const items = Array.isArray(payload?.items) ? payload.items : [];
    return {
      generated_at: payload?.generated_at ?? null,
      count: payload?.count ?? items.length,
      items,
    };
  });
}

export async function loadStats() {
  return cached("stats.json", async () => fetchJson("stats.json"));
}

export async function loadTitle(id) {
  const key = `titles/${id}.json`;
  return cached(key, async () => {
    try {
      return await fetchJson(key);
    } catch (error) {
      if (error.status === 404) return null;
      throw error;
    }
  });
}

export function indexCatalog(titles) {
  const byId = new Map();
  const byImdb = new Map();
  for (const title of titles) {
    if (title?.id == null) continue;
    byId.set(String(title.id), title);
    const imdb = String(title.imdb_id || title.imdbId || "").trim().toLowerCase();
    if (/^tt\d+$/.test(imdb)) byImdb.set(imdb, title);
  }
  return { byId, byImdb };
}

export function topGenres(titles, limit = 24) {
  const counts = new Map();
  for (const title of titles) {
    for (const genre of genreNames(title.genres)) {
      counts.set(genre, (counts.get(genre) || 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ar"))
    .slice(0, limit)
    .map(([genre]) => genre);
}

export function isAvailable(title) {
  return title && title.available !== false;
}
