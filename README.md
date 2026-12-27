# Ara Stremio

Ara Stremio is a Stremio catalog and metadata addon for Arabic and English movies, series, and programs. It reads the open JSON catalog published by [Shahid-artwork-index](https://github.com/hfip/Shahid-artwork-index) and exposes Stremio addon protocol v3 endpoints for discovery and title details.

The addon does **not** host, proxy, or provide video streams.

## Features

- Catalogs for series, originals, programs, movies, and recently added titles
- Search in Arabic and English, with Arabic letter normalization
- Genre filters and `skip` pagination (100 items per page)
- Full metadata pages with artwork, cast, and series episode listings
- In-memory TTL cache and CDN-friendly `Cache-Control` headers
- CORS enabled for Stremio clients

## Data source

By default the addon reads:

```text
https://raw.githubusercontent.com/hfip/Shahid-artwork-index/main/data
```

Override the base URL with the `DATA_BASE_URL` environment variable.

| File | Use |
| --- | --- |
| `catalog.json` | Title index, artwork, genres, and availability |
| `recent.json` | Recently added titles |
| `stats.json` | Landing-page counts |
| `titles/<id>.json` | Descriptions, people, seasons, and episodes |

Title identifiers use `imdb_id` (`tt…`) when the catalog provides one. Otherwise the addon uses `ara:<id>`.

## Endpoints

| Path | Description |
| --- | --- |
| `GET /` | Landing page with live counts and install actions |
| `GET /manifest.json` | Stremio addon manifest |
| `GET /catalog/:type/:id.json` | Catalog page |
| `GET /catalog/:type/:id/:extra.json` | Catalog page with `search`, `genre`, and/or `skip` |
| `GET /meta/:type/:id.json` | Title metadata (`ara:<id>` or `tt…`) |

## Local development

Requires Node.js 20 or newer.

```bash
npm start
```

Then open [http://127.0.0.1:7000](http://127.0.0.1:7000) or install `http://127.0.0.1:7000/manifest.json` in Stremio.

## Tests

```bash
npm test
```

The test suite uses Node's built-in test runner and local fixtures that match the live catalog schema.

## Deploy on Vercel

This repository is a Node.js serverless app. `vercel.json` rewrites Stremio routes to `/api/index`. Source files under `src/` are named so Vercel does not treat them as a framework entrypoint.

1. Import the GitHub repository into Vercel.
2. Keep the default Node.js runtime.
3. Optionally set `DATA_BASE_URL`.
4. Deploy, then install `https://<your-deployment>/manifest.json` in Stremio.

## Disclaimer & Licensing

This project is an independent, unofficial metadata catalog addon. It is not affiliated with, endorsed by, or sponsored by Stremio, Shahid, MBC, or any other streaming platform or media network.

The addon serves publicly available catalog metadata and artwork reference URLs only. It does not host, mirror, distribute, or provide access to video streams, audio files, DRM content, or image binaries.

All titles, descriptions, trademarks, logos, posters, and other artwork remain the exclusive property of their respective copyright and trademark owners.

The source code in this repository is released under the MIT license. Metadata and artwork are not covered by that license.

Takedown or removal requests will be honored promptly.
