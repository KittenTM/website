import { fetchAsset } from "./assets";
import { getGravatarProfile } from "./gravatar/route";
import { getDailyObservances } from "./observances/route";
import {
  createGuestbookEntry,
  deleteGuestbookEntry,
  getGuestbookEntries,
  purgeExpiredGuestbookIpAddresses,
  recoverGuestbookOwnership,
  updateGuestbookEntry,
} from "./guestbook/route";
import {
  getSplatoonRotationBundle,
  getSplatoonRotations,
  getSplatoonTwoRotations,
} from "./splatoon/routes";
import type { Env } from "./types";
import { getTickerData } from "./ticker/route";
import { getVisitorInformation } from "./visitor/route";
import { getForecast, getRegionalForecast } from "./weather/routes";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/guestbook") {
      if (request.method === "GET") return getGuestbookEntries(request, env);
      if (request.method === "POST") {
        return createGuestbookEntry(request, env);
      }
      return new Response("Method not allowed", {
        status: 405,
        headers: {
          Allow: "GET, POST",
          "Content-Type": "text/plain; charset=utf-8",
        },
      });
    }

    if (url.pathname === "/api/guestbook/recover") {
      if (request.method === "POST") {
        return recoverGuestbookOwnership(request, env);
      }
      return new Response("Method not allowed", {
        status: 405,
        headers: {
          Allow: "POST",
          "Content-Type": "text/plain; charset=utf-8",
        },
      });
    }

    if (url.pathname.startsWith("/api/guestbook/")) {
      const match = url.pathname.match(/^\/api\/guestbook\/(\d+)$/);
      const id = match ? Number(match[1]) : NaN;
      if (!Number.isSafeInteger(id) || id < 1) {
        return Response.json({ error: "Guestbook entry not found." }, { status: 404 });
      }
      if (request.method === "PATCH") {
        return updateGuestbookEntry(request, env, id);
      }
      if (request.method === "DELETE") {
        return deleteGuestbookEntry(request, env, id);
      }
      return new Response("Method not allowed", {
        status: 405,
        headers: {
          Allow: "PATCH, DELETE",
          "Content-Type": "text/plain; charset=utf-8",
        },
      });
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method not allowed", {
        status: 405,
        headers: {
          Allow: "GET, HEAD",
          "Content-Type": "text/plain; charset=utf-8",
        },
      });
    }

    if (url.pathname === "/health") {
      return Response.json({ status: "ok" });
    }

    if (url.pathname === "/api/visitor") {
      return getVisitorInformation(request, env);
    }

    if (url.pathname === "/api/gravatar") {
      return getGravatarProfile(env);
    }

    if (url.pathname === "/api/observance") {
      return getDailyObservances(request, url);
    }

    if (url.pathname === "/api/ticker") {
      return getTickerData(request, env, url);
    }

    if (url.pathname === "/api/splatoon") {
      return getSplatoonRotationBundle();
    }

    if (url.pathname === "/api/splatoon/rotations") {
      return getSplatoonRotations();
    }

    if (url.pathname === "/api/splatoon/two/rotations") {
      return getSplatoonTwoRotations();
    }

    if (url.pathname === "/api/forecast") {
      return getForecast(url);
    }

    if (url.pathname === "/api/regional") {
      return getRegionalForecast();
    }

    if (url.pathname.startsWith("/api/")) {
      return Response.json({ error: "API route not found." }, { status: 404 });
    }

    return fetchAsset(request, env);
  },
  async scheduled(
    _controller: { cron: string; scheduledTime: number },
    env: Env,
  ): Promise<void> {
    await purgeExpiredGuestbookIpAddresses(env);
  },
};
