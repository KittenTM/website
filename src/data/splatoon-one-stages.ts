import { getSplatoonWikiUrl } from "./splatoon-wiki";

export interface SplatoonOneStage {
  id: number;
  name: string;
  imageUrl: string;
  isFallback: boolean;
  wikiUrl: string | null;
}

const STAGE_IMAGE_BASE = "/images/splatoon/stages";

export const UNKNOWN_STAGE_IMAGE = "/icons/splatoon-stage-unknown.svg";

const STAGES: Readonly<
  Record<number, Omit<SplatoonOneStage, "id" | "isFallback" | "wikiUrl">>
> = {
  0: {
    name: "Urchin Underpass",
    imageUrl: `${STAGE_IMAGE_BASE}/urchin-underpass.png`,
  },
  1: {
    name: "Walleye Warehouse",
    imageUrl: `${STAGE_IMAGE_BASE}/walleye-warehouse.png`,
  },
  2: {
    name: "Saltspray Rig",
    imageUrl: `${STAGE_IMAGE_BASE}/saltspray-rig.png`,
  },
  3: {
    name: "Arowana Mall",
    imageUrl: `${STAGE_IMAGE_BASE}/arowana-mall.png`,
  },
  4: {
    name: "Blackbelly Skatepark",
    imageUrl: `${STAGE_IMAGE_BASE}/blackbelly-skatepark.png`,
  },
  5: {
    name: "Camp Triggerfish",
    imageUrl: `${STAGE_IMAGE_BASE}/camp-triggerfish.png`,
  },
  6: {
    name: "Port Mackerel",
    imageUrl: `${STAGE_IMAGE_BASE}/port-mackerel.png`,
  },
  7: {
    name: "Kelp Dome",
    imageUrl: `${STAGE_IMAGE_BASE}/kelp-dome.png`,
  },
  8: {
    name: "Moray Towers",
    imageUrl: `${STAGE_IMAGE_BASE}/moray-towers.png`,
  },
  9: {
    name: "Bluefin Depot",
    imageUrl: `${STAGE_IMAGE_BASE}/bluefin-depot.png`,
  },
  10: {
    name: "Hammerhead Bridge",
    imageUrl: `${STAGE_IMAGE_BASE}/hammerhead-bridge.png`,
  },
  11: {
    name: "Flounder Heights",
    imageUrl: `${STAGE_IMAGE_BASE}/flounder-heights.png`,
  },
  12: {
    name: "Museum d'Alfonsino",
    imageUrl: `${STAGE_IMAGE_BASE}/museum-dalfonsino.png`,
  },
  13: {
    name: "Ancho-V Games",
    imageUrl: `${STAGE_IMAGE_BASE}/ancho-v-games.png`,
  },
  14: {
    name: "Piranha Pit",
    imageUrl: `${STAGE_IMAGE_BASE}/piranha-pit.png`,
  },
  15: {
    name: "Mahi-Mahi Resort",
    imageUrl: `${STAGE_IMAGE_BASE}/mahi-mahi-resort.png`,
  },
};

export function getSplatoonOneStage(stageId: number): SplatoonOneStage {
  const stage = STAGES[stageId];
  if (!stage) {
    return {
      id: stageId,
      name: `Unknown stage (${stageId})`,
      imageUrl: UNKNOWN_STAGE_IMAGE,
      isFallback: true,
      wikiUrl: null,
    };
  }

  return {
    id: stageId,
    ...stage,
    isFallback: false,
    wikiUrl: getSplatoonWikiUrl(stage.name),
  };
}
