import type {
  SplatoonTwoModeRotation,
  SplatoonPublicScheduleResponse,
  SplatoonTwoRotation,
  SplatoonTwoRule,
} from "../../types/splatoon";
import { isRecord } from "../shared";
import {
  isSplatoonRule,
  isStageIdArray,
  parseSplatoonTimestamp,
} from "./shared";

function parseSplatoonTwoMode(
  value: unknown,
  allowedRules: readonly SplatoonTwoRule[],
): SplatoonTwoModeRotation | null {
  if (
    !isRecord(value) ||
    !isSplatoonRule(value.rule, allowedRules) ||
    !isStageIdArray(value.stages)
  ) {
    return null;
  }

  return { rule: value.rule, stages: value.stages };
}

function parseSplatoonTwoRotation(
  value: unknown,
): SplatoonTwoRotation | null {
  if (
    !isRecord(value) ||
    typeof value.phaseId !== "string" ||
    value.phaseId.trim() === "" ||
    typeof value.startTime !== "string" ||
    typeof value.endTime !== "string"
  ) {
    return null;
  }

  const startTime = parseSplatoonTimestamp(value.startTime);
  const endTime = parseSplatoonTimestamp(value.endTime);
  const Regular = parseSplatoonTwoMode(value.Regular, ["Paint"]);
  const Gachi = parseSplatoonTwoMode(value.Gachi, [
    "Area",
    "Lift",
    "Goal",
    "Clam",
  ]);
  const league = parseSplatoonTwoMode(value.league, [
    "Area",
    "Lift",
    "Goal",
    "Clam",
  ]);
  if (
    startTime === null ||
    endTime === null ||
    startTime >= endTime ||
    !Regular ||
    !Gachi ||
    !league
  ) {
    return null;
  }

  return {
    Regular,
    Gachi,
    league,
    phaseId: value.phaseId,
    startTime: value.startTime,
    endTime: value.endTime,
  };
}

export function parseSplatoonTwoRotations(
  value: unknown,
): SplatoonTwoRotation[] | null {
  if (
    !isRecord(value) ||
    !Array.isArray(value.normal) ||
    value.normal.length === 0
  ) {
    return null;
  }

  const parsed = value.normal.map(parseSplatoonTwoRotation);
  if (parsed.some((rotation) => rotation === null)) return null;

  const rotations = parsed.filter(
    (rotation): rotation is SplatoonTwoRotation => rotation !== null,
  );
  rotations.sort(
    (first, second) =>
      Date.parse(first.startTime) - Date.parse(second.startTime),
  );
  if (
    new Set(rotations.map((rotation) => rotation.phaseId)).size !==
    rotations.length
  ) {
    return null;
  }
  for (let index = 1; index < rotations.length; index += 1) {
    if (
      Date.parse(rotations[index - 1].endTime) >
      Date.parse(rotations[index].startTime)
    ) {
      return null;
    }
  }

  return rotations;
}

export function serializeSplatoonTwoRotations(
  rotations: SplatoonTwoRotation[],
): SplatoonPublicScheduleResponse {
  return {
    game: "splatoon-2",
    schedules: rotations.map((rotation) => ({
      id: rotation.phaseId,
      startsAt: rotation.startTime,
      endsAt: rotation.endTime,
      modes: {
        regular: {
          rule: rotation.Regular.rule,
          stageIds: rotation.Regular.stages,
        },
        ranked: {
          rule: rotation.Gachi.rule,
          stageIds: rotation.Gachi.stages,
        },
        league: {
          rule: rotation.league.rule,
          stageIds: rotation.league.stages,
        },
      },
    })),
  };
}
