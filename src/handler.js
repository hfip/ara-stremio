import { getCatalog, parseExtra } from "./catalog.js";
import {
  emptyResponse,
  htmlResponse,
  jsonResponse,
  methodNotAllowed,
  notFound,
  serverError,
} from "./http.js";
import { renderLanding } from "./landing.js";
import { buildManifest } from "./manifest.js";
import { getMeta } from "./meta.js";

function headerValue(headers, name) {
  if (!headers) return "";
  if (typeof headers.get === "function") return headers.get(name) || "";
  const key = Object.keys(headers).find((item) => item.toLowerCase() === name.toLowerCase());
  return key ? headers[key] : "";
}

export function resolvePathname(urlPath, headers = {}) {
  const url = new URL(urlPath || "/", "http://localhost");
  let pathname = url.pathname || "/";
  const rewrittenPath = url.searchParams.get("pathname");

  const forwarded =
    headerValue(headers, "x-forwarded-uri") ||
    headerValue(headers, "x-invoke-path") ||
    headerValue(headers, "x-matched-path");

  if (rewrittenPath) {
    pathname = rewrittenPath;
    if (!pathname.endsWith(".json") && pathname !== "/") {
      const leftover = [...url.searchParams.entries()]
        .filter(([key]) => key !== "pathname")
        .map(([key, value]) => `${key}=${value}`)
        .join("&");
      if (leftover) pathname = `${pathname}&${leftover}`;
    }
  } else if (
    pathname === "/api" ||
    pathname === "/api/" ||
    pathname === "/api/index" ||
    pathname === "/api/index.js"
  ) {
    if (forwarded) {
      pathname = new URL(forwarded, "http://localhost").pathname;
    } else {
      pathname = "/";
    }
  } else if (pathname.startsWith("/api/index/")) {
    pathname = pathname.slice("/api/index".length) || "/";
  }

  if (pathname.length > 1 && pathname.endsWith("/")) {
    pathname = pathname.slice(0, -1);
  }
  return { pathname, search: url.search };
}

function originFrom(requestUrl, headers = {}) {
  const host =
    headerValue(headers, "x-forwarded-host") ||
    headerValue(headers, "host") ||
    "localhost";
  const fallbackProto =
    host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https";
  const proto = headerValue(headers, "x-forwarded-proto") || fallbackProto;
  if (host) return `${proto}://${host}`;
  try {
    return new URL(requestUrl).origin;
  } catch {
    return "http://localhost";
  }
}

function parseCatalogPath(pathname, search = "") {
  const withExtra = pathname.match(/^\/catalog\/([^/]+)\/([^/]+)\/(.+)\.json$/);
  if (withExtra) {
    return { type: withExtra[1], id: withExtra[2], extra: withExtra[3] };
  }

  // Unencoded extras such as genre=Drama&skip=100.json are split by the URL parser.
  const splitExtra = pathname.match(/^\/catalog\/([^/]+)\/([^/]+)\/(.+)$/);
  if (splitExtra && search) {
    const extra = `${splitExtra[1] ? splitExtra[3] : ""}${search}`.replace(/\.json$/i, "");
    return { type: splitExtra[1], id: splitExtra[2], extra };
  }

  const plain = pathname.match(/^\/catalog\/([^/]+)\/([^/]+)\.json$/);
  if (plain) {
    return { type: plain[1], id: plain[2], extra: "" };
  }
  return null;
}

function parseMetaPath(pathname) {
  const match = pathname.match(/^\/meta\/([^/]+)\/(.+)\.json$/);
  if (!match) return null;
  return { type: match[1], id: decodeURIComponent(match[2]) };
}

export async function handleRequest(request) {
  const method = (request.method || "GET").toUpperCase();
  if (method === "OPTIONS") return emptyResponse(204);
  if (method !== "GET" && method !== "HEAD") return methodNotAllowed();

  try {
    const headers = request.headers;
    const { pathname, search } = resolvePathname(request.url, headers);
    const origin = originFrom(request.url, headers);

    if (pathname === "/" || pathname === "") {
      const html = await renderLanding(origin);
      return htmlResponse(html);
    }

    if (pathname === "/manifest.json") {
      return jsonResponse(await buildManifest());
    }

    const catalogPath = parseCatalogPath(pathname, search);
    if (catalogPath) {
      const extra = parseExtra(catalogPath.extra);
      const payload = await getCatalog(catalogPath.type, catalogPath.id, extra);
      if (!payload) return notFound("Unknown catalog");
      return jsonResponse(payload);
    }

    const metaPath = parseMetaPath(pathname);
    if (metaPath) {
      const payload = await getMeta(metaPath.type, metaPath.id);
      if (!payload) return notFound("Meta not found");
      return jsonResponse(payload);
    }

    return notFound();
  } catch (error) {
    return serverError(error);
  }
}

function nodeHeaders(req) {
  return req.headers || {};
}

async function readNodeBody() {
  return undefined;
}

export async function handleNodeRequest(req, res) {
  const proto = req.headers["x-forwarded-proto"] || "http";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "localhost";
  const url = `${proto}://${host}${req.url || "/"}`;
  await readNodeBody();
  const request = new Request(url, {
    method: req.method,
    headers: nodeHeaders(req),
  });
  const response = await handleRequest(request);
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });
  if (req.method === "HEAD" || response.status === 204) {
    res.end();
    return;
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  res.end(buffer);
}
