import { describe, expect, it, spyOn } from "bun:test";
import worker from "../src/index";
import { JAPAN_WEATHER_REGIONS } from "../src/data/regions";

type Region = (typeof JAPAN_WEATHER_REGIONS)[number];

const env = {
  GRAVATAR_PROFILE_ID: "inquisitively2d112596c9",
  ASSETS: {
    fetch: async (request: Request): Promise<Response> =>
      new Response(`asset:${new URL(request.url).pathname}`),
  },
};

const forecastDays = [
  "2026-12-01",
  "2026-12-02",
  "2026-12-03",
  "2026-12-04",
  "2026-12-05",
  "2026-12-06",
  "2026-12-07",
];

function request(path: string, method = "GET"): Request {
  return new Request(`https://example.com${path}`, { method });
}

function makeSplatoonRotation(
  phaseId: string,
  startTime: string,
  endTime: string,
): Record<string, unknown> {
  return {
    phaseId,
    startTime,
    endTime,
    Regular: { rule: "Paint", stages: [4, 7] },
    Gachi: { rule: "Area", stages: [6, 14] },
  };
}

function makeSplatoonTwoRotation(
  phaseId: string,
  startTime: string,
  endTime: string,
): Record<string, unknown> {
  return {
    phaseId,
    startTime,
    endTime,
    Regular: { rule: "Paint", stages: [0, 15] },
    Gachi: { rule: "Clam", stages: [1, 21] },
    league: { rule: "Area", stages: [5, 8] },
  };
}

function makeJmaForecast(region: Region): unknown[] {
  const weeklyDates = forecastDays.map((date) => `${date}T00:00:00+09:00`);

  return [
    {
      timeSeries: [
        {
          timeDefines: [
            `${forecastDays[0]}T05:00:00+09:00`,
            `${forecastDays[0]}T12:00:00+09:00`,
          ],
          areas: [
            {
              area: {
                name: region.city,
                code: region.precipitationAreaCode ?? region.weatherAreaCode,
              },
              weatherCodes: ["100", "100"],
              pops: ["10", "20"],
            },
          ],
        },
        {
          timeDefines: forecastDays.map((date) => `${date}T12:00:00+09:00`),
          areas: [
            {
              area: { name: region.city, code: region.weatherAreaCode },
              pops: ["", "20", "30", "40", "50", "60", "70"],
            },
          ],
        },
        {
          timeDefines: [
            `${forecastDays[0]}T09:00:00+09:00`,
            `${forecastDays[0]}T00:00:00+09:00`,
            `${forecastDays[1]}T00:00:00+09:00`,
            `${forecastDays[1]}T09:00:00+09:00`,
          ],
          areas: [
            {
              area: { name: region.temperatureAreaName, code: "station" },
              temps: ["18", "19", "8", "20"],
            },
          ],
        },
      ],
    },
    {
      timeSeries: [
        {
          timeDefines: weeklyDates,
          areas: [
            {
              area: { name: region.admin1, code: region.weatherAreaCode },
              weatherCodes: ["100", "201", "300", "400", "101", "200", "203"],
              pops: ["", "20", "30", "40", "50", "60", "70"],
            },
          ],
        },
        {
          timeDefines: weeklyDates,
          areas: [
            {
              area: { name: region.temperatureAreaName, code: "station" },
              tempsMin: ["", "8", "9", "10", "11", "12", "13"],
              tempsMax: ["", "20", "21", "22", "23", "24", "25"],
            },
          ],
        },
      ],
    },
  ];
}

describe("web server", () => {
  it("passes page requests to the static asset binding", async () => {
    const result = await worker.fetch(request("/"), env);

    expect(result.status).toBe(200);
    expect(await result.text()).toBe("asset:/");
  });

  it("reports Worker HTML preparation time on document responses", async () => {
    const fetchSpy = spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({
        entry: [
          {
            displayName: "Kitten",
            aboutMe: "hiya, im kitten!",
            profileUrl: "https://gravatar.com/kitten",
            thumbnailUrl: "https://1.gravatar.com/avatar/kitten-pfp",
          },
        ],
      }),
    );
    const htmlEnv = {
      ...env,
      ASSETS: {
        fetch: async (): Promise<Response> =>
          new Response(
            '<!doctype html><!-- site-social-metadata --><div id="app"></div>',
            {
              headers: { "Content-Type": "text/html; charset=utf-8" },
            },
          ),
      },
    };
    try {
      const result = await worker.fetch(
        new Request("https://example.com/", {
          headers: { "User-Agent": "Discordbot/2.0" },
        }),
        htmlEnv,
      );

      expect(result.status).toBe(200);
      expect(result.headers.get("Server-Timing")).toMatch(
        /^html-response;dur=\d+(?:\.\d+)?$/,
      );
      const html = await result.text();
      expect(html).toContain(
        'property="og:url" content="https://example.com/"',
      );
      expect(html).toContain('property="og:site_name" content="Gravatar"');
      expect(html).toContain('property="og:title" content="Kitten"');
      expect(html).toContain(
        'property="og:description" content="hiya, im kitten!"',
      );
      expect(html).toContain(
        'property="og:image" content="https://1.gravatar.com/avatar/kitten-pfp?size=256"',
      );
      expect(html).toContain("<div id=\"app\"></div>");
      expect(fetchSpy).toHaveBeenCalledTimes(1);

      const browserResult = await worker.fetch(
        new Request("https://example.com/", {
          headers: { "User-Agent": "Mozilla/5.0" },
        }),
        htmlEnv,
      );
      const browserHtml = await browserResult.text();
      expect(browserHtml).toContain('property="og:title" content="Meow!"');
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("serves the SPA fallback with a 404 status for unknown document paths", async () => {
    const spaEnv = {
      ...env,
      ASSETS: {
        fetch: async (): Promise<Response> =>
          new Response("<!doctype html><div id=\"app\"></div>", {
            headers: { "Content-Type": "text/html; charset=utf-8" },
          }),
      },
    };
    const result = await worker.fetch(request("/missing-page"), spaEnv);

    expect(result.status).toBe(404);
    expect(result.headers.get("Content-Type")).toContain("text/html");
    expect(result.headers.get("Server-Timing")).toMatch(
      /^html-response;dur=\d+(?:\.\d+)?$/,
    );
    expect(await result.text()).toContain("<div id=\"app\"></div>");
  });

  it("returns a JSON health status", async () => {
    const result = await worker.fetch(request("/health"), env);

    expect(result.status).toBe(200);
    expect(result.headers.get("Content-Type")).toContain("application/json");
    expect(await result.json()).toEqual({ status: "ok" });
  });

  it("returns sorted, validated Splatoon 1 phases with short caching", async () => {
    let requestedUrl: URL | undefined;
    const fetchSpy = spyOn(globalThis, "fetch");
    fetchSpy.mockImplementation((input: RequestInfo | URL) => {
      requestedUrl = new URL(input instanceof Request ? input.url : input.toString());
      return Promise.resolve(
        Response.json([
          makeSplatoonRotation(
            "later",
            "2026-12-02T02:00:00Z",
            "2026-12-02T04:00:00Z",
          ),
          makeSplatoonRotation(
            "earlier",
            "2026-12-02T00:00:00Z",
            "2026-12-02T02:00:00Z",
          ),
        ]),
      );
    });

    try {
      const result = await worker.fetch(request("/api/splatoon/rotations"), env);
      const rotations = await result.json();

      expect(result.status).toBe(200);
      expect(result.headers.get("Cache-Control")).toBe("public, max-age=300");
      expect(requestedUrl?.href).toBe(
        "https://splatoon.oatmealdome.me/api/v1/one/versus/pretendo/phases",
      );
      expect(rotations).toEqual({
        game: "splatoon-1",
        schedules: [
          {
            id: "earlier",
            startsAt: "2026-12-02T00:00:00Z",
            endsAt: "2026-12-02T02:00:00Z",
            modes: {
              regular: { rule: "Paint", stageIds: [4, 7] },
              ranked: { rule: "Area", stageIds: [6, 14] },
            },
          },
          {
            id: "later",
            startsAt: "2026-12-02T02:00:00Z",
            endsAt: "2026-12-02T04:00:00Z",
            modes: {
              regular: { rule: "Paint", stageIds: [4, 7] },
              ranked: { rule: "Area", stageIds: [6, 14] },
            },
          },
        ],
      });
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("returns both Splatoon rotation lists from one endpoint", async () => {
    const fetchSpy = spyOn(globalThis, "fetch");
    fetchSpy.mockImplementation((input: RequestInfo | URL) => {
      const url = new URL(input instanceof Request ? input.url : input.toString());
      const isSplatoonTwo = url.pathname.includes("/two/");
      return Promise.resolve(
        Response.json(
          isSplatoonTwo
            ? {
                normal: [
                  makeSplatoonTwoRotation(
                    "two",
                    "2026-12-02T00:00:00Z",
                    "2026-12-02T02:00:00Z",
                  ),
                ],
              }
            : [
                makeSplatoonRotation(
                  "one",
                  "2026-12-02T00:00:00Z",
                  "2026-12-02T02:00:00Z",
                ),
              ],
        ),
      );
    });

    try {
      const result = await worker.fetch(request("/api/splatoon"), env);
      const bundle = await result.json();

      expect(result.status).toBe(200);
      expect(result.headers.get("Cache-Control")).toBe("public, max-age=300");
      expect(bundle.one.status).toBe(200);
      expect(bundle.two.status).toBe(200);
      expect(bundle.one.data.game).toBe("splatoon-1");
      expect(bundle.two.data.game).toBe("splatoon-2");
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("rejects malformed or incomplete Splatoon phase data", async () => {
    const incompleteRotation = makeSplatoonRotation(
      "incomplete",
      "2026-12-02T00:00:00Z",
      "2026-12-02T02:00:00Z",
    );
    delete incompleteRotation.Gachi;
    const malformedRotation = makeSplatoonRotation(
      "malformed",
      "2026-12-02T02:00:00Z",
      "2026-12-02T04:00:00Z",
    );
    malformedRotation.Regular = { rule: "Paint", stages: [4, 4] };
    const responses: unknown[][] = [
      [incompleteRotation],
      [malformedRotation],
    ];
    const fetchSpy = spyOn(globalThis, "fetch");
    const errorSpy = spyOn(console, "error").mockImplementation(() => {});
    fetchSpy.mockImplementation(() =>
      Promise.resolve(Response.json(responses.shift())),
    );

    try {
      for (let index = 0; index < 2; index += 1) {
        const result = await worker.fetch(
          request("/api/splatoon/rotations"),
          env,
        );
        expect(result.status).toBe(502);
        expect(await result.json()).toEqual({
          error: "rotations_unavailable",
          message: "Splatoon 1 rotations are unavailable.",
        });
      }
      expect(errorSpy).toHaveBeenCalledTimes(2);
    } finally {
      fetchSpy.mockRestore();
      errorSpy.mockRestore();
    }
  });

  it("returns sorted, validated Splatoon 2 phases with short caching", async () => {
    let requestedUrl: URL | undefined;
    const fetchSpy = spyOn(globalThis, "fetch");
    fetchSpy.mockImplementation((input: RequestInfo | URL) => {
      requestedUrl = new URL(input instanceof Request ? input.url : input.toString());
      return Promise.resolve(
        Response.json({
          normal: [
            makeSplatoonTwoRotation(
              "later",
              "2026-12-02T02:00:00Z",
              "2026-12-02T04:00:00Z",
            ),
            makeSplatoonTwoRotation(
              "earlier",
              "2026-12-02T00:00:00Z",
              "2026-12-02T02:00:00Z",
            ),
          ],
          fest: {},
        }),
      );
    });

    try {
      const result = await worker.fetch(
        request("/api/splatoon/two/rotations"),
        env,
      );

      expect(result.status).toBe(200);
      expect(result.headers.get("Cache-Control")).toBe("public, max-age=300");
      expect(requestedUrl?.href).toBe(
        "https://splatoon.oatmealdome.me/api/v1/two/versus/phases",
      );
      expect(await result.json()).toEqual({
        game: "splatoon-2",
        schedules: [
          {
            id: "earlier",
            startsAt: "2026-12-02T00:00:00Z",
            endsAt: "2026-12-02T02:00:00Z",
            modes: {
              regular: { rule: "Paint", stageIds: [0, 15] },
              ranked: { rule: "Clam", stageIds: [1, 21] },
              league: { rule: "Area", stageIds: [5, 8] },
            },
          },
          {
            id: "later",
            startsAt: "2026-12-02T02:00:00Z",
            endsAt: "2026-12-02T04:00:00Z",
            modes: {
              regular: { rule: "Paint", stageIds: [0, 15] },
              ranked: { rule: "Clam", stageIds: [1, 21] },
              league: { rule: "Area", stageIds: [5, 8] },
            },
          },
        ],
      });
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("rejects incomplete Splatoon 2 phase data", async () => {
    const incompleteRotation = makeSplatoonTwoRotation(
      "incomplete",
      "2026-12-02T00:00:00Z",
      "2026-12-02T02:00:00Z",
    );
    delete incompleteRotation.league;
    const fetchSpy = spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({ normal: [incompleteRotation], fest: {} }),
    );
    const errorSpy = spyOn(console, "error").mockImplementation(() => {});

    try {
      const result = await worker.fetch(
        request("/api/splatoon/two/rotations"),
        env,
      );
      expect(result.status).toBe(502);
      expect(await result.json()).toEqual({
        error: "rotations_unavailable",
        message: "Splatoon 2 rotations are unavailable.",
      });
      expect(errorSpy).toHaveBeenCalledTimes(1);
    } finally {
      fetchSpy.mockRestore();
      errorSpy.mockRestore();
    }
  });

  it("reports Splatoon upstream failures explicitly", async () => {
    const fetchSpy = spyOn(globalThis, "fetch");
    const errorSpy = spyOn(console, "error").mockImplementation(() => {});
    fetchSpy.mockResolvedValue(new Response(null, { status: 503 }));

    try {
      const result = await worker.fetch(
        request("/api/splatoon/rotations"),
        env,
      );

      expect(result.status).toBe(502);
      expect(await result.json()).toEqual({
        error: "rotations_unavailable",
        message: "Splatoon 1 rotations are unavailable.",
      });
    } finally {
      fetchSpy.mockRestore();
      errorSpy.mockRestore();
    }
  });

  it("hides provider error details from the public API", async () => {
    const fetchSpy = spyOn(globalThis, "fetch");
    const errorSpy = spyOn(console, "error").mockImplementation(() => {});
    fetchSpy.mockResolvedValue(
      Response.json(
        {
          status: 410,
          detail: "The Gambit servers are no longer available",
          traceId:
            "00-1f1b6a147269f8268327216020328747-98859623908cd069-00",
        },
        { status: 410 },
      ),
    );

    try {
      const result = await worker.fetch(
        request("/api/splatoon/rotations"),
        env,
      );

      expect(result.status).toBe(502);
      expect(result.headers.get("Cache-Control")).toBe("no-store");
      expect(await result.json()).toEqual({
        error: "rotations_unavailable",
        message: "Splatoon 1 rotations are unavailable.",
      });
      expect(errorSpy).toHaveBeenCalledWith(
        "OatmealDome rotation request failed.",
        {
          status: 410,
          detail: "The Gambit servers are no longer available",
          traceId:
            "00-1f1b6a147269f8268327216020328747-98859623908cd069-00",
        },
      );
    } finally {
      fetchSpy.mockRestore();
      errorSpy.mockRestore();
    }
  });

  it("returns the Cloudflare visitor location without caching it", async () => {
    const visitorRequest = Object.assign(request("/api/visitor"), {
      cf: { city: "London", region: "England", country: "GB" },
    });
    const fetchSpy = spyOn(globalThis, "fetch");

    try {
      const result = await worker.fetch(visitorRequest, {
        ...env,
        ENABLE_LOCAL_IP_GEOLOCATION: true,
      });

      expect(result.status).toBe(200);
      expect(result.headers.get("Cache-Control")).toBe("no-store");
      expect(await result.json()).toEqual({
        location: "London, England, GB",
        reason: null,
      });
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("combines visitor and observance data in one ticker response", async () => {
    const tickerRequest = Object.assign(
      request("/api/ticker?date=2026-12-01"),
      { cf: { city: "London", region: "England", country: "GB" } },
    );
    const fetchSpy = spyOn(globalThis, "fetch");
    fetchSpy.mockImplementation((input: RequestInfo | URL) => {
      const url = new URL(input instanceof Request ? input.url : input.toString());
      return Promise.resolve(
        url.hostname === "date.nager.at"
          ? Response.json([])
          : new Response(
              `<rss><channel><item><title>Today is World AIDS Day</title></item></channel></rss>`,
              { headers: { "Content-Type": "application/rss+xml" } },
            ),
      );
    });

    try {
      const result = await worker.fetch(tickerRequest, env);

      expect(result.status).toBe(200);
      expect(result.headers.get("Cache-Control")).toBe("private, max-age=300");
      expect(await result.json()).toEqual({
        location: "London, England, GB",
        locationError: null,
        observances: ["World AIDS Day"],
        observanceError: null,
      });
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("skips visitor geolocation when the browser already has a cached location", async () => {
    const fetchSpy = spyOn(globalThis, "fetch");
    fetchSpy.mockResolvedValue(
      new Response(
        "<rss><channel><item><title>Today is Test Day</title></item></channel></rss>",
        {
          headers: { "Content-Type": "application/rss+xml" },
        },
      ),
    );

    try {
      const result = await worker.fetch(
        request(
          "/api/ticker?date=2026-12-01&includeLocation=false",
        ),
        { ...env, ENABLE_LOCAL_IP_GEOLOCATION: true },
      );
      const data = await result.json();

      expect(result.status).toBe(200);
      expect(data.location).toBeNull();
      expect(data.locationError).toBeNull();
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("reports when Cloudflare visitor location is unavailable", async () => {
    const result = await worker.fetch(request("/api/visitor"), env);

    expect(result.status).toBe(200);
    expect(result.headers.get("Cache-Control")).toBe("no-store");
    expect(await result.json()).toEqual({
      location: null,
      reason:
        "Cloudflare geolocation metadata is unavailable; this commonly occurs on local development servers.",
    });
  });

  it("explains when Cloudflare provides no location fields", async () => {
    const visitorRequest = Object.assign(request("/api/visitor"), {
      cf: {},
    });
    const result = await worker.fetch(visitorRequest, env);

    expect(result.status).toBe(200);
    expect(await result.json()).toEqual({
      location: null,
      reason:
        "Cloudflare provided no city, region, or country metadata for this request.",
    });
  });

  it("uses ipapi.co to locate the local development server", async () => {
    let requestedUrl: URL | undefined;
    const fetchSpy = spyOn(globalThis, "fetch");
    fetchSpy.mockImplementation((input: RequestInfo | URL) => {
      requestedUrl = new URL(input instanceof Request ? input.url : input.toString());
      return Promise.resolve(
        Response.json({
          ip: "203.0.113.8",
          city: "Seattle",
          region: "Washington",
          country_name: "United States",
        }),
      );
    });

    try {
      const result = await worker.fetch(request("/api/visitor"), {
        ...env,
        ENABLE_LOCAL_IP_GEOLOCATION: true,
      });

      expect(result.status).toBe(200);
      expect(result.headers.get("Cache-Control")).toBe("no-store");
      expect(requestedUrl?.href).toBe("https://ipapi.co/json/");
      expect(await result.json()).toEqual({
        location: "Seattle, Washington, United States",
        reason: null,
      });
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("falls back to ipwho.is when ipapi.co is rate limited", async () => {
    const requestedUrls: string[] = [];
    const fetchSpy = spyOn(globalThis, "fetch");
    const warningSpy = spyOn(console, "warn").mockImplementation(() => {});
    fetchSpy.mockImplementation((input: RequestInfo | URL) => {
      const url = new URL(input instanceof Request ? input.url : input.toString());
      requestedUrls.push(url.href);
      return Promise.resolve(
        url.hostname === "ipapi.co"
          ? new Response(null, { status: 429 })
          : Response.json({
              success: true,
              city: "Seattle",
              region: "Washington",
              country: "United States",
            }),
      );
    });

    try {
      const result = await worker.fetch(request("/api/visitor"), {
        ...env,
        ENABLE_LOCAL_IP_GEOLOCATION: true,
      });

      expect(result.status).toBe(200);
      expect(requestedUrls).toEqual([
        "https://ipapi.co/json/",
        "https://ipwho.is/",
      ]);
      expect(await result.json()).toEqual({
        location: "Seattle, Washington, United States",
        reason: null,
      });
      expect(warningSpy).toHaveBeenCalledTimes(1);
    } finally {
      fetchSpy.mockRestore();
      warningSpy.mockRestore();
    }
  });

  it("explains when local IP geolocation fails", async () => {
    const fetchSpy = spyOn(globalThis, "fetch");
    const errorSpy = spyOn(console, "error").mockImplementation(() => {});
    const warningSpy = spyOn(console, "warn").mockImplementation(() => {});
    fetchSpy.mockResolvedValue(new Response(null, { status: 429 }));

    try {
      const result = await worker.fetch(request("/api/visitor"), {
        ...env,
        ENABLE_LOCAL_IP_GEOLOCATION: true,
      });

      expect(result.status).toBe(200);
      expect(await result.json()).toEqual({
        location: null,
        reason:
          "Local IP geolocation lookup failed: ipapi.co failed: ipapi.co returned HTTP 429.; ipwho.is failed: ipwho.is returned HTTP 429.",
      });
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    } finally {
      fetchSpy.mockRestore();
      errorSpy.mockRestore();
      warningSpy.mockRestore();
    }
  });

  it("fetches and sanitizes the public Gravatar profile", async () => {
    let requestedUrl: URL | undefined;
    let requestedHeaders: Headers | undefined;
    const fetchSpy = spyOn(globalThis, "fetch");
    fetchSpy.mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      requestedUrl = new URL(input instanceof Request ? input.url : input.toString());
      requestedHeaders = new Headers(init?.headers);
      return Promise.resolve(
        Response.json({
          entry: [
            {
              displayName: "Live profile name",
              profileUrl: "https://gravatar.com/public-profile",
              thumbnailUrl: "https://1.gravatar.com/avatar/profile-avatar",
              aboutMe: "Profile biography",
              pronouns: "They/Them",
              currentLocation: "Example City",
              emails: [{ value: "private@example.invalid" }],
              accounts: [
                {
                  display: "@live-name",
                  name: "X",
                  shortname: "twitter",
                  url: "https://x.com/live-name",
                  is_hidden: false,
                },
                {
                  display: "Private account",
                  name: "Private",
                  shortname: "private",
                  url: "https://example.com/private",
                  is_hidden: true,
                },
              ],
            },
          ],
        }),
      );
    });

    try {
      const result = await worker.fetch(request("/api/gravatar"), env);

      expect(result.status).toBe(200);
      expect(result.headers.get("Cache-Control")).toBe("public, max-age=300");
      expect(requestedUrl?.href).toBe(
        "https://en.gravatar.com/inquisitively2d112596c9.json",
      );
      expect(requestedHeaders?.get("User-Agent")).toBe(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:161.0) Gecko/20100101 Firefox/161.0",
      );
      expect(await result.json()).toEqual({
        aboutMe: "Profile biography",
        accounts: [
          {
            display: "@live-name",
            name: "X",
            shortname: "twitter",
            url: "https://x.com/live-name",
          },
        ],
        avatarUrl: "https://1.gravatar.com/avatar/profile-avatar?size=256",
        currentLocation: "Example City",
        displayName: "Live profile name",
        profileUrl: "https://gravatar.com/public-profile",
        pronouns: "They/Them",
      });
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("reports Gravatar service failures explicitly", async () => {
    const fetchSpy = spyOn(globalThis, "fetch");
    const errorSpy = spyOn(console, "error").mockImplementation(() => {});
    fetchSpy.mockResolvedValue(new Response(null, { status: 503 }));

    try {
      const result = await worker.fetch(request("/api/gravatar"), env);

      expect(result.status).toBe(502);
      expect(await result.json()).toEqual({
        error: "The Gravatar profile is unavailable.",
      });
    } finally {
      fetchSpy.mockRestore();
      errorSpy.mockRestore();
    }
  });

  it("combines national holidays and daily observances from their APIs", async () => {
    const observanceRequest = Object.assign(
      request("/api/observance?date=2026-12-01"),
      { cf: { country: "US" } },
    );
    const requestedUrls: URL[] = [];
    let observanceHeaders: Headers | undefined;
    const fetchSpy = spyOn(globalThis, "fetch");
    fetchSpy.mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(
        input instanceof Request ? input.url : input.toString(),
      );
      requestedUrls.push(url);
      if (url.hostname === "www.daysoftheyear.com") {
        observanceHeaders = new Headers(init?.headers);
      }
      if (url.hostname === "date.nager.at") {
        return Promise.resolve(
          Response.json([
            { date: "2026-12-01", name: "World AIDS Day" },
            { date: "2026-12-25", name: "Christmas Day" },
            { date: "2026-12-01", name: "Another observance" },
          ]),
        );
      }

      return Promise.resolve(
        new Response(
          `<rss><channel>
            <item><title>Today is National Mutt Day</title></item>
            <item><title>Today is World AIDS Day</title></item>
          </channel></rss>`,
          { headers: { "Content-Type": "application/rss+xml" } },
        ),
      );
    });

    try {
      const result = await worker.fetch(observanceRequest, env);

      expect(result.status).toBe(200);
      expect(result.headers.get("Cache-Control")).toBe("private, max-age=300");
      expect(requestedUrls.map((url) => url.href)).toContain(
        "https://date.nager.at/api/v3/PublicHolidays/2026/US",
      );
      expect(requestedUrls.map((url) => url.href)).toContain(
        "https://www.daysoftheyear.com/rss/",
      );
      expect(observanceHeaders?.get("User-Agent")).toBe(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:161.0) Gecko/20100101 Firefox/161.0",
      );
      expect(await result.json()).toEqual({
        observances: [
          "National Mutt Day",
          "World AIDS Day",
          "Another observance",
        ],
      });
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("returns non-national observances without visitor country metadata", async () => {
    const fetchSpy = spyOn(globalThis, "fetch");
    fetchSpy.mockResolvedValue(
      new Response(
        `<rss><channel>
          <item><title>Today is Play Basketball Day</title></item>
        </channel></rss>`,
        { headers: { "Content-Type": "application/rss+xml" } },
      ),
    );

    try {
      const result = await worker.fetch(
        request("/api/observance?date=2026-12-01"),
        env,
      );

      expect(result.status).toBe(200);
      expect(result.headers.get("Cache-Control")).toBe("private, max-age=300");
      expect(await result.json()).toEqual({
        observances: ["Play Basketball Day"],
      });
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("rejects invalid observance dates without calling Nager.Date", async () => {
    const observanceRequest = Object.assign(
      request("/api/observance?date=2026-02-30"),
      { cf: { country: "US" } },
    );
    const fetchSpy = spyOn(globalThis, "fetch");

    try {
      const result = await worker.fetch(observanceRequest, env);

      expect(result.status).toBe(400);
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("reports observance failures when all APIs are unavailable", async () => {
    const observanceRequest = Object.assign(
      request("/api/observance?date=2026-12-01"),
      { cf: { country: "US" } },
    );
    const fetchSpy = spyOn(globalThis, "fetch");
    const errorSpy = spyOn(console, "error").mockImplementation(() => {});
    fetchSpy.mockResolvedValue(new Response(null, { status: 503 }));

    try {
      const result = await worker.fetch(observanceRequest, env);

      expect(result.status).toBe(502);
      expect(await result.json()).toEqual({
        error: "Daily observance services are unavailable.",
      });
      expect(errorSpy).toHaveBeenCalledTimes(2);
    } finally {
      fetchSpy.mockRestore();
      errorSpy.mockRestore();
    }
  });

  it("rejects forecast requests for unsupported locations", async () => {
    const fetchSpy = spyOn(globalThis, "fetch");

    try {
      const result = await worker.fetch(request("/api/forecast?id=unknown"), env);

      expect(result.status).toBe(400);
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("normalizes the JMA weekly forecast for a supported location", async () => {
    const tokyo = JAPAN_WEATHER_REGIONS.find((region) => region.id === "tokyo");
    if (!tokyo) throw new Error("Tokyo region fixture is missing.");

    let requestedUrl: URL | undefined;
    const fetchSpy = spyOn(globalThis, "fetch");
    fetchSpy.mockImplementation((input: RequestInfo | URL) => {
      requestedUrl = new URL(input instanceof Request ? input.url : input.toString());
      return Promise.resolve(Response.json(makeJmaForecast(tokyo)));
    });

    try {
      const result = await worker.fetch(request("/api/forecast?id=tokyo"), env);
      const forecast = await result.json();

      expect(result.status).toBe(200);
      expect(requestedUrl?.href).toBe(
        "https://www.jma.go.jp/bosai/forecast/data/forecast/130000.json",
      );
      expect(forecast).toEqual({
        daily: {
          time: forecastDays,
          weather_code: [100, 201, 300, 400, 101, 200, 203],
          temperature_2m_max: [19, 20, 21, 22, 23, 24, 25],
          temperature_2m_min: [18, 8, 9, 10, 11, 12, 13],
          precipitation_probability_max: [20, 20, 30, 40, 50, 60, 70],
        },
      });
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("loads the 13 JMA areas for the regional map", async () => {
    const requestedCodes: string[] = [];
    const fetchSpy = spyOn(globalThis, "fetch");
    fetchSpy.mockImplementation((input: RequestInfo | URL) => {
      const url = new URL(input instanceof Request ? input.url : input.toString());
      const forecastCode = url.pathname.split("/").pop()?.replace(".json", "");
      const region = JAPAN_WEATHER_REGIONS.find(
        (candidate) => candidate.forecastCode === forecastCode,
      );
      if (!region) throw new Error("Unexpected JMA forecast location.");
      requestedCodes.push(region.forecastCode);
      return Promise.resolve(Response.json(makeJmaForecast(region)));
    });

    try {
      const result = await worker.fetch(request("/api/regional"), env);
      const forecasts = (await result.json()) as Array<{
        id: string;
        daily: {
          time: string[];
          temperature_2m_min: (number | null)[];
          precipitation_probability_max: (number | null)[];
        };
      }>;

      expect(result.status).toBe(200);
      expect(forecasts.map((forecast) => forecast.id)).toEqual(
        JAPAN_WEATHER_REGIONS.map((region) => region.id),
      );
      expect(forecasts[0].daily.time).toEqual(forecastDays);
      expect(
        forecasts.every(
          (forecast) =>
            forecast.daily.temperature_2m_min[0] !== null &&
            forecast.daily.precipitation_probability_max[0] !== null,
        ),
      ).toBe(true);
      expect(requestedCodes).toHaveLength(JAPAN_WEATHER_REGIONS.length);
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("reports JMA service errors explicitly", async () => {
    const fetchSpy = spyOn(globalThis, "fetch");
    const errorSpy = spyOn(console, "error").mockImplementation(() => {});
    fetchSpy.mockResolvedValue(new Response(null, { status: 503 }));

    try {
      const result = await worker.fetch(request("/api/forecast?id=tokyo"), env);

      expect(result.status).toBe(502);
      expect(await result.json()).toEqual({
        error: "The Japan Meteorological Agency forecast is unavailable.",
      });
    } finally {
      fetchSpy.mockRestore();
      errorSpy.mockRestore();
    }
  });

  it("reports upstream network failures instead of returning empty weather", async () => {
    const fetchSpy = spyOn(globalThis, "fetch");
    const errorSpy = spyOn(console, "error").mockImplementation(() => {});
    fetchSpy.mockRejectedValue(new Error("network unavailable"));

    try {
      const result = await worker.fetch(request("/api/forecast?id=tokyo"), env);

      expect(result.status).toBe(502);
      expect(await result.json()).toEqual({
        error: "The Japan Meteorological Agency forecast is unavailable.",
      });
    } finally {
      fetchSpy.mockRestore();
      errorSpy.mockRestore();
    }
  });

  it("passes app routes to the static asset binding for SPA fallback", async () => {
    const result = await worker.fetch(request("/missing"), env);

    expect(await result.text()).toBe("asset:/missing");
  });

  it("rejects unsupported methods", async () => {
    const result = await worker.fetch(request("/", "POST"), env);

    expect(result.status).toBe(405);
    expect(result.headers.get("Allow")).toBe("GET, HEAD");
  });
});
