import { CACHE_CONTROL } from "./config.js";

export const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "*",
};

export function corsHeaders(extra = {}) {
  return {
    ...CORS_HEADERS,
    "Cache-Control": CACHE_CONTROL,
    "CDN-Cache-Control": CACHE_CONTROL,
    "Vercel-CDN-Cache-Control": CACHE_CONTROL,
    ...extra,
  };
}

export function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: corsHeaders({
      "Content-Type": "application/json; charset=utf-8",
      ...extraHeaders,
    }),
  });
}

export function htmlResponse(html, status = 200) {
  return new Response(html, {
    status,
    headers: corsHeaders({
      "Content-Type": "text/html; charset=utf-8",
    }),
  });
}

export function emptyResponse(status = 204) {
  return new Response(null, {
    status,
    headers: corsHeaders({
      "Cache-Control": "no-store",
    }),
  });
}

export function notFound(message = "Not found") {
  return jsonResponse({ error: message }, 404);
}

export function methodNotAllowed() {
  return jsonResponse({ error: "Method not allowed" }, 405);
}

export function serverError(error) {
  console.error(error);
  return jsonResponse({ error: "Internal server error" }, 500);
}
