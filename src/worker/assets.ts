import type { Env } from "./types";
import { resolveDiscordMetadata } from "../siteMetadata";
import { fetchGravatarProfile } from "./gravatar/route";

export async function fetchAsset(
  request: Request,
  env: Env,
): Promise<Response> {
  const startedAt = performance.now();
  const response = await env.ASSETS.fetch(request);
  const pathname = new URL(request.url).pathname;
  const isHtml =
    response.headers.get("Content-Type")?.toLowerCase().includes("text/html") ??
    false;
  const isDocumentFallback =
    response.ok &&
    pathname !== "/" &&
    pathname !== "/index.html" &&
    isHtml;
  if (!isHtml) return response;

  const headers = new Headers(response.headers);

  const canHaveBody =
    request.method !== "HEAD" &&
    response.status !== 204 &&
    response.status !== 304;
  const body = canHaveBody ? await response.text() : null;
  const origin = new URL(request.url).origin;
  let renderedBody = body;
  if (
    response.ok &&
    request.method === "GET" &&
    (pathname === "/" || pathname === "/index.html") &&
    renderedBody
  ) {
    renderedBody = renderedBody.replace(
      "<!-- site-social-metadata -->",
      await resolveDiscordMetadata(
        origin,
        request.headers.get("User-Agent") ?? "",
        () => fetchGravatarProfile(env),
      ),
    );
  }
  if (body !== renderedBody) {
    headers.delete("Content-Length");
    headers.delete("ETag");
  }
  headers.append(
    "Server-Timing",
    `html-response;dur=${(performance.now() - startedAt).toFixed(2)}`,
  );

  return new Response(renderedBody, {
    status: isDocumentFallback ? 404 : response.status,
    statusText: isDocumentFallback ? "Not Found" : response.statusText,
    headers,
  });
}
