import assert from "node:assert/strict";
import http from "node:http";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { cacheClear } from "../src/cache.js";
import { handleNodeRequest } from "../src/handler.js";
import { normalizeText } from "../src/normalize.js";

function artwork(id) {
  return {
    poster: `https://example.test/poster-${id}.jpg`,
    logo: `https://example.test/logo-${id}.png`,
    logo_png: `https://example.test/logo-${id}.png?type=png`,
    backdrop: `https://example.test/backdrop-${id}.jpg`,
  };
}

function catalogTitle(partial) {
  const art = artwork(partial.id);
  return {
    type_ar: "",
    title_ar: "",
    title_en: "",
    year: 2020,
    genres: [],
    dialect: "مصري",
    shahid_original: false,
    explicit_content: false,
    available: true,
    poster: art.poster,
    logo: art.logo,
    logo_png: art.logo_png,
    backdrop: art.backdrop,
    has_poster: true,
    has_logo: true,
    has_backdrop: true,
    artwork_complete: true,
    season_count: 0,
    episode_count: 0,
    duration: null,
    tmdb_id: null,
    tmdb_matched: false,
    recent: false,
    ...partial,
  };
}

function buildFixtures() {
  const series = [];
  for (let i = 1; i <= 105; i += 1) {
    series.push(
      catalogTitle({
        id: 1000 + i,
        type: "SERIES",
        type_ar: "مسلسل",
        title_ar: i === 1 ? "أحمد والمارد" : `مسلسل ${i}`,
        title_en: i === 1 ? "Ahmed and the Genie" : `Series ${i}`,
        year: 2000 + (i % 20),
        genres: i % 2 === 0 ? ["كوميدي"] : ["دراما"],
        season_count: 1,
        episode_count: 2,
      }),
    );
  }

  const titles = [
    catalogTitle({
      id: 954142,
      type: "SERIES",
      type_ar: "مسلسل",
      title_ar: "!مجنونة بيك",
      title_en: "Magnouna Beek!",
      year: 2022,
      genres: ["دراما", "كوميدي", "عمل غنائي"],
      season_count: 1,
      episode_count: 2,
    }),
    catalogTitle({
      id: 916321,
      type: "SERIES",
      type_ar: "مسلسل",
      title_ar: "8 أيام",
      title_en: "8 Days",
      year: 2021,
      genres: ["دراما"],
      shahid_original: true,
      season_count: 1,
      episode_count: 1,
    }),
    catalogTitle({
      id: 1037929,
      type: "PROGRAM",
      type_ar: "برنامج",
      title_ar: "",
      title_en: "Pure Japan Season 1",
      year: 2014,
      genres: ["الطهي", "أسلوب حياة"],
      season_count: 1,
      episode_count: 2,
    }),
    catalogTitle({
      id: 49923958980664,
      type: "MOVIE",
      type_ar: "فيلم",
      title_ar: "0-400",
      title_en: "0-400",
      year: 2025,
      genres: ["سيرة ذاتية", "سعودي", "وثائقي"],
      duration: 854,
    }),
    catalogTitle({
      id: 2001,
      type: "MOVIE",
      type_ar: "فيلم",
      title_ar: "فيلم تجريبي",
      title_en: "Sample Movie",
      year: 2019,
      genres: ["وثائقي"],
      duration: 5400,
      imdb_id: "tt1234567",
    }),
    catalogTitle({
      id: 3001,
      type: "MOVIE",
      type_ar: "فيلم",
      title_ar: "فيلم مخفي",
      title_en: "Hidden Movie",
      year: 2018,
      available: false,
      genres: ["دراما"],
    }),
    ...series,
  ];

  const recent = {
    generated_at: "2026-12-27T05:14:57Z",
    count: 4,
    items: [
      {
        id: 954142,
        kind: "title",
        type: "SERIES",
        title_ar: "!مجنونة بيك",
        title_en: "Magnouna Beek!",
        detected_at: "2026-12-27T05:14:32Z",
      },
      {
        id: 1037929,
        kind: "title",
        type: "PROGRAM",
        title_ar: "",
        title_en: "Pure Japan Season 1",
        detected_at: "2026-12-27T05:14:32Z",
      },
      {
        id: 49923958980664,
        kind: "title",
        type: "MOVIE",
        title_ar: "0-400",
        title_en: "0-400",
        detected_at: "2026-12-27T05:14:32Z",
      },
      {
        id: 2001,
        kind: "title",
        type: "MOVIE",
        title_ar: "فيلم تجريبي",
        title_en: "Sample Movie",
        detected_at: "2026-12-27T05:10:00Z",
      },
    ],
  };

  const stats = {
    generated_at: "2026-12-27T05:14:57Z",
    last_updated: "2026-12-27T05:14:57Z",
    total_titles: titles.length,
    movies: 3,
    series: 107,
    programs: 1,
    episodes: 10,
    shahid_originals: 1,
  };

  const details = {
    954142: {
      id: 954142,
      type: "SERIES",
      title_ar: "!مجنونة بيك",
      title_en: "Magnouna Beek!",
      description_ar: "وصف عربي للمسلسل",
      description_en: "English series description",
      year: 2022,
      dialect_ar: "مصري",
      dialect_en: "Egyptian",
      genres: [
        { id: 1, title_ar: "دراما", title_en: "Drama" },
        { id: 2, title_ar: "كوميدي", title_en: "Comedy" },
      ],
      people: [
        { id: 1, name_ar: "مريم الخشت", name_en: "Mariam El Khosht", role: "cast" },
        { id: 2, name_ar: "جو بو عيد", name_en: "Joe Bou Eid", role: "director" },
      ],
      duration: null,
      seasons: [
        {
          season_number: "1",
          episodes: [
            {
              number: 2,
              title_ar: "الحلقة 2",
              title_en: null,
              description_ar: "وصف 2",
              description_en: "Overview 2",
              thumbnail: "https://example.test/ep2.jpg",
              created_date: "2022-10-06T21:00:00+0000",
              release_date: null,
            },
            {
              number: 1,
              title_ar: "الحلقة 1",
              title_en: null,
              description_ar: "وصف 1",
              description_en: "Overview 1",
              thumbnail: "https://example.test/ep1.jpg",
              created_date: "2022-10-05T21:00:00+0000",
              release_date: null,
            },
          ],
        },
      ],
      artwork: artwork(954142),
    },
    49923958980664: {
      id: 49923958980664,
      type: "MOVIE",
      title_ar: "0-400",
      title_en: "0-400",
      description_ar: "وصف الفيلم",
      description_en: "Movie description",
      year: 2025,
      dialect_ar: "السعودية",
      dialect_en: "Saudi",
      genres: [{ id: 3, title_ar: "وثائقي", title_en: "Documentary" }],
      people: [
        { id: 4, name_ar: "هتان العبادي", name_en: "Hattan Al Abbadi", role: "cast" },
        { id: 5, name_ar: "طه شهاب", name_en: "Taha Shehab", role: "director" },
      ],
      duration: 854,
      seasons: [],
      artwork: artwork(49923958980664),
    },
    1037929: {
      id: 1037929,
      type: "PROGRAM",
      title_ar: "",
      title_en: "Pure Japan Season 1",
      description_ar: "",
      description_en: "",
      year: 2014,
      dialect_ar: "لا ينطبق",
      dialect_en: "Not Applicable",
      genres: [{ id: 6, title_ar: "الطهي", title_en: "Cooking" }],
      people: [{ id: 7, name_ar: "اندريه شيانغ", name_en: "André Chiang", role: "presenter" }],
      duration: null,
      seasons: [
        {
          season_number: "1",
          episodes: [
            {
              number: 1,
              title_ar: "Pure Japan الموسم 1 الحلقة 1",
              description_ar: "",
              thumbnail: "https://example.test/p1.jpg",
              created_date: "2024-10-20T16:30:00+0000",
            },
          ],
        },
      ],
      artwork: artwork(1037929),
    },
    2001: {
      id: 2001,
      type: "MOVIE",
      title_ar: "فيلم تجريبي",
      title_en: "Sample Movie",
      description_ar: "وصف",
      description_en: "Desc",
      year: 2019,
      dialect_en: "Egyptian",
      genres: ["وثائقي"],
      people: [],
      duration: 5400,
      imdb_id: "tt1234567",
      seasons: [],
      artwork: artwork(2001),
    },
  };

  return {
    catalog: { generated_at: stats.generated_at, count: titles.length, titles },
    recent,
    stats,
    details,
  };
}

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve(server.address().port));
  });
}

async function get(base, path, options = {}) {
  const response = await fetch(`${base}${path}`, options);
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { response, text, json };
}

describe("arabic normalization", () => {
  test("unifies alef, taa marbuta, alef maqsura, and strips diacritics", () => {
    assert.equal(normalizeText("أإآ"), "ااا");
    assert.equal(normalizeText("مدرسة"), "مدرسه");
    assert.equal(normalizeText("على"), "علي");
    assert.equal(normalizeText("مَدْرَسَة"), "مدرسه");
  });
});

describe("stremio addon", () => {
  let dataServer;
  let appServer;
  let base;
  let dataDir;

  before(async () => {
    const fixtures = buildFixtures();
    dataDir = await mkdtemp(join(tmpdir(), "ara-stremio-"));
    await mkdir(join(dataDir, "titles"));
    await writeFile(join(dataDir, "catalog.json"), JSON.stringify(fixtures.catalog));
    await writeFile(join(dataDir, "recent.json"), JSON.stringify(fixtures.recent));
    await writeFile(join(dataDir, "stats.json"), JSON.stringify(fixtures.stats));
    for (const [id, detail] of Object.entries(fixtures.details)) {
      await writeFile(join(dataDir, "titles", `${id}.json`), JSON.stringify(detail));
    }

    dataServer = http.createServer((req, res) => {
      const relative = decodeURIComponent(req.url.split("?")[0]).replace(/^\/+/, "");
      const file = join(dataDir, relative);
      import("node:fs").then((fs) => {
        fs.readFile(file, (error, data) => {
          if (error) {
            res.statusCode = 404;
            res.end("missing");
            return;
          }
          res.setHeader("Content-Type", "application/json");
          res.end(data);
        });
      });
    });
    const dataPort = await listen(dataServer);
    process.env.DATA_BASE_URL = `http://127.0.0.1:${dataPort}`;
    cacheClear();

    appServer = http.createServer((req, res) => {
      handleNodeRequest(req, res);
    });
    const appPort = await listen(appServer);
    base = `http://127.0.0.1:${appPort}`;
  });

  after(async () => {
    await Promise.all([
      new Promise((resolve) => appServer.close(resolve)),
      new Promise((resolve) => dataServer.close(resolve)),
    ]);
  });

  test("serves a valid manifest with required catalogs and CORS", async () => {
    const { response, json } = await get(base, "/manifest.json");
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("access-control-allow-origin"), "*");
    assert.equal(response.headers.get("access-control-allow-methods"), "GET, OPTIONS");
    assert.equal(response.headers.get("access-control-allow-headers"), "*");
    assert.match(response.headers.get("cache-control"), /s-maxage=1800/);
    assert.match(response.headers.get("vercel-cdn-cache-control"), /s-maxage=1800/);
    assert.equal(json.id, "org.hfip.arastremio");
    assert.equal(json.version, "1.0.0");
    assert.equal(json.name, "Ara Stremio");
    assert.deepEqual(json.resources, ["catalog", "meta"]);
    assert.deepEqual(json.types, ["series", "movie"]);
    assert.deepEqual(json.idPrefixes, ["ara:", "tt"]);
    const ids = json.catalogs.map((catalog) => catalog.id);
    assert.deepEqual(ids, [
      "ara-series",
      "ara-originals",
      "ara-programs",
      "ara-movies",
      "ara-recent-series",
      "ara-recent-movies",
    ]);
    const series = json.catalogs.find((catalog) => catalog.id === "ara-series");
    assert.ok(series.extra.some((item) => item.name === "genre" && item.options.includes("دراما")));
  });

  test("handles CORS preflight with 204", async () => {
    const { response, text } = await get(base, "/manifest.json", { method: "OPTIONS" });
    assert.equal(response.status, 204);
    assert.equal(text, "");
    assert.equal(response.headers.get("access-control-allow-origin"), "*");
  });

  test("paginates catalogs 100 items at a time", async () => {
    const first = await get(base, "/catalog/series/ara-series.json");
    const second = await get(base, "/catalog/series/ara-series/skip=100.json");
    assert.equal(first.json.metas.length, 100);
    assert.ok(second.json.metas.length >= 1);
    assert.ok(second.json.metas.length <= 100);
    const firstIds = new Set(first.json.metas.map((item) => item.id));
    assert.equal(second.json.metas.some((item) => firstIds.has(item.id)), false);
    assert.ok(first.json.metas[0].poster);
    assert.ok(first.json.metas[0].background);
    assert.ok(first.json.metas[0].logo.includes("type=png"));
  });

  test("normalizes Arabic search across title_ar and title_en", async () => {
    const alef = await get(base, `/catalog/series/ara-series/${encodeURIComponent("search=احمد")}.json`);
    assert.equal(alef.json.metas.length, 1);
    assert.equal(alef.json.metas[0].name, "أحمد والمارد");

    const english = await get(
      base,
      `/catalog/series/ara-series/${encodeURIComponent("search=Magnouna")}.json`,
    );
    assert.equal(english.json.metas.some((item) => item.id === "ara:954142"), true);
  });

  test("filters by genre and combined extra segments", async () => {
    const genre = await get(
      base,
      `/catalog/series/ara-series/${encodeURIComponent("genre=كوميدي")}.json`,
    );
    assert.ok(genre.json.metas.length > 0);
    assert.equal(
      genre.json.metas.every((item) => item.genres.includes("كوميدي")),
      true,
    );

    const combined = await get(
      base,
      `/catalog/series/ara-series/${encodeURIComponent("genre=كوميدي&skip=10")}.json`,
    );
    assert.ok(combined.json.metas.length > 0);
    assert.notEqual(combined.json.metas[0].id, genre.json.metas[0].id);
  });

  test("maps movie and series metadata including episodes", async () => {
    const series = await get(base, "/meta/series/ara:954142.json");
    assert.equal(series.response.status, 200);
    assert.equal(series.json.meta.id, "ara:954142");
    assert.equal(series.json.meta.name, "!مجنونة بيك");
    assert.equal(series.json.meta.description, "وصف عربي للمسلسل");
    assert.deepEqual(series.json.meta.cast, ["مريم الخشت"]);
    assert.deepEqual(series.json.meta.director, ["جو بو عيد"]);
    assert.equal(series.json.meta.country, "Egyptian");
    assert.equal(series.json.meta.videos.length, 2);
    assert.equal(series.json.meta.videos[0].id, "ara:954142:1:1");
    assert.equal(series.json.meta.videos[1].id, "ara:954142:1:2");
    assert.equal(series.json.meta.videos[0].season, 1);
    assert.equal(series.json.meta.videos[0].episode, 1);

    const movie = await get(base, "/meta/movie/ara:49923958980664.json");
    assert.equal(movie.json.meta.type, "movie");
    assert.equal(movie.json.meta.runtime, "14 min");
    assert.equal(movie.json.meta.videos, undefined);

    const imdb = await get(base, "/meta/movie/tt1234567.json");
    assert.equal(imdb.json.meta.id, "tt1234567");
    assert.equal(imdb.json.meta.name, "فيلم تجريبي");
  });

  test("serves the landing page with live counts and install actions", async () => {
    const { response, text } = await get(base, "/");
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /text\/html/);
    assert.match(text, /Install in Stremio|تثبيت في Stremio/);
    assert.match(text, /manifest\.json/);
    assert.match(text, /stremio:\/\//);
    assert.equal(response.headers.get("access-control-allow-origin"), "*");
  });
});
