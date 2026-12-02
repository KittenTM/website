let cachedData;
let cachedUntil = 0;
let pendingRequest;

export function getSplatoonRotationBundle(refresh = false) {
  if (!refresh && cachedData && Date.now() < cachedUntil) {
    return Promise.resolve(cachedData);
  }
  if (pendingRequest) return pendingRequest;

  pendingRequest = (async () => {
    const response = await fetch(
      "/api/splatoon",
      refresh ? { cache: "no-store" } : undefined
    );
    const result = await response.json();
    if (!response.ok) {
      throw new Error(`Splatoon rotation bundle request failed with HTTP ${response.status}.`);
    }

    if (result?.one?.status === 200 && result?.two?.status === 200) {
      cachedData = result;
      cachedUntil = Date.now() + 300_000;
    }
    return result;
  })();

  return pendingRequest.finally(() => {
    pendingRequest = undefined;
  });
}
