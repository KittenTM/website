import type { SplatoonApiError } from "../../types/splatoon";
import { PRIVATE_CACHE_HEADERS, SPLATOON_CACHE_HEADERS } from "../shared";
import {
  parseSplatoonRotations,
  serializeSplatoonRotations,
} from "./one";
import {
  parseSplatoonTwoRotations,
  serializeSplatoonTwoRotations,
} from "./two";
import { parseSplatoonUpstreamError } from "./shared";

const SPLATOON_PHASES_API_URL =
  "https://splatoon.oatmealdome.me/api/v1/one/versus/pretendo/phases";
const SPLATOON_TWO_PHASES_API_URL =
  "https://splatoon.oatmealdome.me/api/v1/two/versus/phases";

function getUnavailableError(game: 1 | 2): SplatoonApiError {
  return {
    error: "rotations_unavailable",
    message: `Splatoon ${game} rotations are unavailable.`,
  };
}

export async function getSplatoonRotations(): Promise<Response> {
  try {
    const response = await fetch(SPLATOON_PHASES_API_URL);
    if (!response.ok) {
      const upstreamError: unknown = await response.json();
      const details = parseSplatoonUpstreamError(upstreamError);
      console.error("OatmealDome rotation request failed.", {
        status: response.status,
        ...details,
      });
      return Response.json(
        getUnavailableError(1),
        { status: 502, headers: PRIVATE_CACHE_HEADERS },
      );
    }

    const rotations = parseSplatoonRotations(await response.json());
    if (!rotations) {
      throw new Error("OatmealDome returned invalid or incomplete rotation data.");
    }

    return Response.json(serializeSplatoonRotations(rotations), {
      headers: SPLATOON_CACHE_HEADERS,
    });
  } catch (error) {
    console.error("Splatoon 1 rotation request failed.", error);
    return Response.json(
      getUnavailableError(1),
      { status: 502, headers: PRIVATE_CACHE_HEADERS },
    );
  }
}

export async function getSplatoonTwoRotations(): Promise<Response> {
  try {
    const response = await fetch(SPLATOON_TWO_PHASES_API_URL);
    if (!response.ok) {
      const upstreamError: unknown = await response.json();
      const details = parseSplatoonUpstreamError(upstreamError);
      console.error("OatmealDome Splatoon 2 rotation request failed.", {
        status: response.status,
        ...details,
      });
      return Response.json(
        getUnavailableError(2),
        { status: 502, headers: PRIVATE_CACHE_HEADERS },
      );
    }

    const rotations = parseSplatoonTwoRotations(await response.json());
    if (!rotations) {
      throw new Error(
        "OatmealDome returned invalid or incomplete Splatoon 2 rotation data.",
      );
    }

    return Response.json(serializeSplatoonTwoRotations(rotations), {
      headers: SPLATOON_CACHE_HEADERS,
    });
  } catch (error) {
    console.error("Splatoon 2 rotation request failed.", error);
    return Response.json(
      getUnavailableError(2),
      { status: 502, headers: PRIVATE_CACHE_HEADERS },
    );
  }
}

export async function getSplatoonRotationBundle(): Promise<Response> {
  const [oneResponse, twoResponse] = await Promise.all([
    getSplatoonRotations(),
    getSplatoonTwoRotations(),
  ]);
  const [one, two] = await Promise.all([
    oneResponse.json(),
    twoResponse.json(),
  ]);
  const headers =
    oneResponse.ok && twoResponse.ok
      ? SPLATOON_CACHE_HEADERS
      : PRIVATE_CACHE_HEADERS;

  return Response.json(
    {
      one: { status: oneResponse.status, data: one },
      two: { status: twoResponse.status, data: two },
    },
    { headers },
  );
}
