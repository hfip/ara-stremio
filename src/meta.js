import { indexCatalog, isAvailable, loadCatalog, loadTitle } from "./data.js";
import {
  displayDescription,
  displayName,
  formatReleaseInfo,
  formatRuntime,
  genreNames,
  metaIdFor,
  parseAraId,
  parseImdbId,
  personName,
  stremioType,
  toIsoDate,
} from "./normalize.js";

function peopleByRole(people, roles) {
  if (!Array.isArray(people)) return [];
  const wanted = new Set(roles);
  return people
    .filter((person) => wanted.has(String(person?.role || "").toLowerCase()))
    .map(personName)
    .filter(Boolean);
}

function artworkFrom(title, detail) {
  const art = detail?.artwork || {};
  return {
    poster: art.poster || title?.poster || undefined,
    background: art.backdrop || title?.backdrop || undefined,
    logo: art.logo_png || title?.logo_png || art.logo || title?.logo || undefined,
  };
}

function countryFrom(detail, title) {
  const dialectEn = String(detail?.dialect_en || "").trim();
  const dialectAr = String(detail?.dialect_ar || title?.dialect || "").trim();
  if (dialectEn && dialectEn.toLowerCase() !== "not applicable") return dialectEn;
  if (dialectAr && dialectAr !== "لا ينطبق") return dialectAr;
  return undefined;
}

function mapVideos(detail, metaId) {
  const seasons = Array.isArray(detail?.seasons) ? detail.seasons : [];
  const videos = [];
  for (const season of seasons) {
    const seasonNumber = Number.parseInt(season?.season_number, 10) || 0;
    const episodes = Array.isArray(season?.episodes) ? season.episodes : [];
    for (const episode of episodes) {
      const episodeNumber = Number.parseInt(episode?.number, 10) || 0;
      videos.push({
        id: `${metaId}:${seasonNumber}:${episodeNumber}`,
        title:
          String(episode?.title_ar || episode?.title_en || "").trim() ||
          `Episode ${episodeNumber}`,
        season: seasonNumber,
        episode: episodeNumber,
        thumbnail: episode?.thumbnail || undefined,
        overview:
          String(episode?.description_ar || episode?.description_en || "").trim() ||
          undefined,
        released: toIsoDate(episode?.release_date || episode?.created_date),
      });
    }
  }
  videos.sort((a, b) => a.season - b.season || a.episode - b.episode);
  return videos;
}

function toMeta(title, detail, requestedType) {
  const source = detail || title;
  const type = stremioType(source.type || title?.type);
  if (requestedType && requestedType !== type) {
    // Still return metadata when the id is valid; Stremio uses the catalog type.
  }
  const id = metaIdFor({ ...title, ...detail, id: source.id ?? title?.id });
  const art = artworkFrom(title, detail);
  const meta = {
    id,
    type,
    name: displayName(source),
    poster: art.poster,
    posterShape: "poster",
    background: art.background,
    logo: art.logo,
    description: displayDescription(detail || {}) || undefined,
    releaseInfo: formatReleaseInfo(source),
    genres: genreNames(source.genres || title?.genres),
    runtime: formatRuntime(source.duration ?? title?.duration),
    country: countryFrom(detail, title),
  };

  const cast = peopleByRole(detail?.people, ["cast", "presenter"]);
  const director = peopleByRole(detail?.people, ["director"]);
  if (cast.length) meta.cast = cast;
  if (director.length) meta.director = director;

  if (type === "series") {
    meta.videos = mapVideos(detail, id);
  }

  return meta;
}

async function resolveTitle(rawId) {
  const catalog = await loadCatalog();
  const { byId, byImdb } = indexCatalog(catalog.titles);
  const imdb = parseImdbId(rawId);
  if (imdb) {
    return byImdb.get(imdb) || null;
  }

  const araId = parseAraId(rawId);
  if (!araId) return null;
  return byId.get(String(araId)) || { id: araId };
}

export async function getMeta(type, rawId) {
  const title = await resolveTitle(rawId);
  if (!title?.id) return null;

  const detail = await loadTitle(title.id);
  if (!detail && !title.type) return null;
  if (title.type && !isAvailable(title) && !detail) return null;

  const sourceType = stremioType((detail || title).type);
  if (type && type !== sourceType && type !== "series" && type !== "movie") {
    return null;
  }

  return { meta: toMeta(title, detail, type) };
}
