import { UNKNOWN_STAGE_IMAGE } from "./splatoon-one-stages";
import { getSplatoonWikiUrl } from "./splatoon-wiki";

export interface SplatoonTwoStage {
  id: number;
  name: string;
  imageUrl: string;
  wikiUrl: string | null;
}

const STAGE_IMAGE_BASE =
  "/images/splatoon-two/stages";

const STAGES: Readonly<
  Record<number, Omit<SplatoonTwoStage, "id" | "wikiUrl">>
> = {
  0: { name: "The Reef", imageUrl: `${STAGE_IMAGE_BASE}/Ditch02.jpg` },
  1: {
    name: "Musselforge Fitness",
    imageUrl: `${STAGE_IMAGE_BASE}/Unduck00.jpg`,
  },
  2: {
    name: "Starfish Mainstage",
    imageUrl: `${STAGE_IMAGE_BASE}/Venue02.jpg`,
  },
  3: {
    name: "Sturgeon Shipyard",
    imageUrl: `${STAGE_IMAGE_BASE}/Nagasaki00.jpg`,
  },
  4: {
    name: "Inkblot Art Academy",
    imageUrl: `${STAGE_IMAGE_BASE}/Upland00.jpg`,
  },
  5: {
    name: "Humpback Pump Track",
    imageUrl: `${STAGE_IMAGE_BASE}/Wave00.jpg`,
  },
  6: { name: "Manta Maria", imageUrl: `${STAGE_IMAGE_BASE}/Pillar00.jpg` },
  7: { name: "Port Mackerel", imageUrl: `${STAGE_IMAGE_BASE}/Amida01.jpg` },
  8: { name: "Moray Towers", imageUrl: `${STAGE_IMAGE_BASE}/Tuzura00.jpg` },
  9: { name: "Snapper Canal", imageUrl: `${STAGE_IMAGE_BASE}/Kawa00.jpg` },
  10: { name: "Kelp Dome", imageUrl: `${STAGE_IMAGE_BASE}/Maze02.jpg` },
  11: {
    name: "Blackbelly Skatepark",
    imageUrl: `${STAGE_IMAGE_BASE}/SkatePark02.jpg`,
  },
  12: {
    name: "Shellendorf Institute",
    imageUrl: `${STAGE_IMAGE_BASE}/Tunnel02.jpg`,
  },
  13: { name: "MakoMart", imageUrl: `${STAGE_IMAGE_BASE}/Line00.jpg` },
  14: {
    name: "Walleye Warehouse",
    imageUrl: `${STAGE_IMAGE_BASE}/Warehouse01.jpg`,
  },
  15: { name: "Arowana Mall", imageUrl: `${STAGE_IMAGE_BASE}/UpDown01.jpg` },
  16: {
    name: "Camp Triggerfish",
    imageUrl: `${STAGE_IMAGE_BASE}/Athletic01.jpg`,
  },
  17: { name: "Piranha Pit", imageUrl: `${STAGE_IMAGE_BASE}/Quarry01.jpg` },
  18: { name: "Goby Arena", imageUrl: `${STAGE_IMAGE_BASE}/Court00.jpg` },
  19: {
    name: "New Albacore Hotel",
    imageUrl: `${STAGE_IMAGE_BASE}/Nakasu02.jpg`,
  },
  20: { name: "Wahoo World", imageUrl: `${STAGE_IMAGE_BASE}/Carousel00.jpg` },
  21: { name: "Ancho-V Games", imageUrl: `${STAGE_IMAGE_BASE}/Office01.jpg` },
  22: { name: "Skipper Pavilion", imageUrl: `${STAGE_IMAGE_BASE}/Mirror00.jpg` },
  23: {
    name: "Blackbelly Skatepark",
    imageUrl: `${STAGE_IMAGE_BASE}/SkatePark02.jpg`,
  },
  24: { name: "Kelp Dome", imageUrl: `${STAGE_IMAGE_BASE}/Maze02.jpg` },
};

export function getSplatoonTwoStage(stageId: number): SplatoonTwoStage {
  const stage = STAGES[stageId];
  return stage
    ? { id: stageId, ...stage, wikiUrl: getSplatoonWikiUrl(stage.name) }
    : {
        id: stageId,
        name: `Unknown stage (${stageId})`,
        imageUrl: UNKNOWN_STAGE_IMAGE,
        wikiUrl: null,
      };
}

export function getSplatoonTwoStageName(stageId: number): string {
  return getSplatoonTwoStage(stageId).name;
}
