import { Buffer } from "node:buffer";
import { readFileSync } from "node:fs";
import type { IncomingHttpHeaders } from "node:http";
import { fileURLToPath } from "node:url";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";
import * as vueCompiler from "vue/compiler-sfc";
import { getPlatformProxy } from "wrangler";
import worker from "./src/index";
import type { Env } from "./src/worker/types";
import {
  escapeHtml,
  renderDiscordMetadata,
  SITE_METADATA,
} from "./src/siteMetadata";

const copyrightLines = readFileSync(
  new URL("./copyright.txt", import.meta.url),
  "utf8",
)
  .replace(/\r\n?/g, "\n")
  .replace(/\n$/, "")
  .split("\n");
const copyrightHtmlComments = copyrightLines
  .map((line) => `<!-- ${line} -->`)
  .join("\n");
const copyrightCodeComments = copyrightLines
  .map((line) => `/* ${line} */`)
  .join("\n");

function toWebHeaders(headers: IncomingHttpHeaders): Headers {
  const result = new Headers();
  for (const [name, value] of Object.entries(headers)) {
    if (typeof value === "string") {
      result.set(name, value);
    } else if (value) {
      for (const item of value) result.append(name, item);
    }
  }
  return result;
}

async function readRequestBody(request: AsyncIterable<Buffer | string>) {
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

export default defineConfig({
  plugins: [
    vue({ compiler: vueCompiler }),
    {
      name: "site-metadata",
      transformIndexHtml(html, context) {
        const title = escapeHtml(SITE_METADATA.title);
        const localUrl = context.server?.resolvedUrls?.local?.[0];
        const socialMetadata = context.server
          ? renderDiscordMetadata(
              localUrl ? new URL(localUrl).origin : "http://localhost",
              null,
            )
          : "<!-- site-social-metadata -->";

        return html
          .replaceAll("__SITE_TITLE__", title)
          .replace("<!-- site-social-metadata -->", socialMetadata);
      },
    },
    {
      name: "browser-output-copyright",
      transformIndexHtml(html) {
        return `${copyrightHtmlComments}\n${html}`;
      },
      generateBundle(_options, bundle) {
        for (const output of Object.values(bundle)) {
          if (output.type === "chunk") {
            output.code = `${copyrightCodeComments}\n${output.code}`;
          } else if (
            output.fileName.endsWith(".css") &&
            typeof output.source === "string"
          ) {
            output.source = `${copyrightCodeComments}\n${output.source}`;
          }
        }
      },
    },
    {
      name: "worker-dev-routes",
      async configureServer(server) {
        const platform = await getPlatformProxy<Env>({
          configPath: fileURLToPath(new URL("./wrangler.jsonc", import.meta.url)),
          remoteBindings: false,
        });
        console.info(
          `Run \`bun run d1:migrate:local\` to initialize D1`,
        );
        const devEnv: Env = {
          ...platform.env,
          ENABLE_LOCAL_IP_GEOLOCATION: true,
          ASSETS: {
            fetch: async () => new Response("Not found", { status: 404 }),
          },
        };
        server.httpServer?.once("close", () => {
          void platform.dispose();
        });

        server.middlewares.use(async (request, response, next) => {
          try {
            const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);
            if (url.pathname !== "/health" && !url.pathname.startsWith("/api/")) {
              next();
              return;
            }

            const method = request.method ?? "GET";
            const init: RequestInit = {
              method,
              headers: toWebHeaders(request.headers),
            };
            if (method !== "GET" && method !== "HEAD") {
              init.body = new Uint8Array(await readRequestBody(request));
            }
            const result = await worker.fetch(
              new Request(url, init),
              devEnv,
            );
            response.statusCode = result.status;
            result.headers.forEach((value, key) => response.setHeader(key, value));
            response.end(await result.text());
          } catch (error) {
            next(error);
          }
        });

        server.middlewares.use((request, response, next) => {
          if (
            request.method !== "GET" ||
            !request.headers.accept?.includes("text/html")
          ) {
            next();
            return;
          }

          const startedAt = performance.now();
          const writeHead = response.writeHead.bind(response);
          response.writeHead = (...args) => {
            if (!response.headersSent) {
              response.setHeader(
                "Server-Timing",
                `html-response;dur=${(performance.now() - startedAt).toFixed(2)}`,
              );
            }
            return writeHead(...args);
          };
          next();
        });
      },
    },
  ],
});
