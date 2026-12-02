export type SplatoonRule = "Paint" | "Area" | "Lift" | "Goal";

export interface SplatoonModeRotation {
  rule: SplatoonRule;
  stages: number[];
}

export interface SplatoonRotation {
  Regular: SplatoonModeRotation;
  Gachi: SplatoonModeRotation;
  phaseId: string;
  startTime: string;
  endTime: string;
}

export type SplatoonTwoRule = SplatoonRule | "Clam";

export interface SplatoonTwoModeRotation {
  rule: SplatoonTwoRule;
  stages: number[];
}

export interface SplatoonTwoRotation {
  Regular: SplatoonTwoModeRotation;
  Gachi: SplatoonTwoModeRotation;
  league: SplatoonTwoModeRotation;
  phaseId: string;
  startTime: string;
  endTime: string;
}

export interface SplatoonPublicMode {
  rule: SplatoonTwoRule;
  stageIds: number[];
}

export interface SplatoonPublicSchedule {
  id: string;
  startsAt: string;
  endsAt: string;
  modes: {
    regular: SplatoonPublicMode;
    ranked: SplatoonPublicMode;
    league?: SplatoonPublicMode;
  };
}

export interface SplatoonPublicScheduleResponse {
  game: "splatoon-1" | "splatoon-2";
  schedules: SplatoonPublicSchedule[];
}

export interface SplatoonApiError {
  error: "rotations_unavailable";
  message: string;
}
