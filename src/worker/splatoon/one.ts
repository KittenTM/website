import type {
  SplatoonModeRotation,
  SplatoonPublicScheduleResponse,
  SplatoonRotation,
  SplatoonRule,
} from "../../types/splatoon";
import { isRecord } from "../shared";
import {
  isSplatoonRule,
  isStageIdArray,
  parseSplatoonTimestamp,
} from "./shared";

function parseSplatoonMode(
  value: unknown,
  allowedRules: readonly SplatoonRule[],
): SplatoonModeRotation | null {
  if (
    !isRecord(value) ||
    !isSplatoonRule(value.rule, allowedRules) ||
    !isStageIdArray(value.stages)
  ) {
    return null;
  }

  return { rule: value.rule, stages: value.stages };
}

function parseSplatoonRotation(value: unknown): SplatoonRotation | null {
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
  const Regular = parseSplatoonMode(value.Regular, ["Paint"]);
  const Gachi = parseSplatoonMode(value.Gachi, ["Area", "Lift", "Goal"]);
  if (
    startTime === null ||
    endTime === null ||
    startTime >= endTime ||
    !Regular ||
    !Gachi
  ) {
    return null;
  }

  return {
    Regular,
    Gachi,
    phaseId: value.phaseId,
    startTime: value.startTime,
    endTime: value.endTime,
  };
}

export function parseSplatoonRotations(
  value: unknown,
): SplatoonRotation[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;

  const parsed = value.map(parseSplatoonRotation);
  if (parsed.some((rotation) => rotation === null)) return null;

  const rotations = parsed.filter(
    (rotation): rotation is SplatoonRotation => rotation !== null,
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

export function serializeSplatoonRotations(
  rotations: SplatoonRotation[],
): SplatoonPublicScheduleResponse {
  return {
    game: "splatoon-1",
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
      },
    })),
  };
}
