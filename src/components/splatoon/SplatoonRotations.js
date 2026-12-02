import { computed, onMounted, onUnmounted, ref } from "vue";
import { useLocale } from "../../locales";
import { getSplatoonRotationBundle } from "./api.js";
import {
  getSplatoonOneStage,
  UNKNOWN_STAGE_IMAGE
} from "../../data/splatoon-one-stages";
function useSplatoonRotations() {
  const { locale, t } = useLocale();
  const RULE_NAMES = {
    Paint: "modeTurfWar",
    Area: "ruleSplatZones",
    Lift: "ruleTowerControl",
    Goal: "ruleRainmaker"
  };
  const MODES = [
    {
      key: "Regular",
      logo: "/icons/splatoon/turf-war.svg",
      logoLabelKey: "modeTurfWar"
    },
    {
      key: "Gachi",
      logo: "/icons/splatoon/ranked-battle.svg",
      logoLabelKey: "modeRankedBattle"
    }
  ];
  function isRecord(value) {
    return typeof value === "object" && value !== null;
  }
  function isSplatoonTimestamp(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value)) {
      return false;
    }
    const timestamp = Date.parse(value);
    return Number.isFinite(timestamp) && new Date(timestamp).toISOString().replace(".000Z", "Z") === value;
  }
  function isModeRotation(value, allowedRules) {
    return isRecord(value) && typeof value.rule === "string" && allowedRules.some((rule) => rule === value.rule) && Array.isArray(value.stages) && value.stages.length === 2 && value.stages.every(
      (stageId) => Number.isSafeInteger(stageId) && stageId >= 0
    ) && new Set(value.stages).size === value.stages.length;
  }
  function isSplatoonRotation(value) {
    if (!isRecord(value) || typeof value.phaseId !== "string" || value.phaseId.trim() === "" || !isSplatoonTimestamp(value.startTime) || !isSplatoonTimestamp(value.endTime)) {
      return false;
    }
    const startTime = Date.parse(value.startTime);
    const endTime = Date.parse(value.endTime);
    return Number.isFinite(startTime) && Number.isFinite(endTime) && startTime < endTime && isModeRotation(value.Regular, ["Paint"]) && isModeRotation(value.Gachi, ["Area", "Lift", "Goal"]);
  }
  function isSplatoonRotationList(value) {
    if (!Array.isArray(value) || value.length === 0 || !value.every(isSplatoonRotation)) {
      return false;
    }
    const phaseIds = value.map((rotation) => rotation.phaseId);
    if (new Set(phaseIds).size !== phaseIds.length) return false;
    for (let index = 1; index < value.length; index += 1) {
      if (Date.parse(value[index - 1].startTime) > Date.parse(value[index].startTime) || Date.parse(value[index - 1].endTime) > Date.parse(value[index].startTime)) {
        return false;
      }
    }
    return true;
  }
  function parsePublicMode(value) {
    if (!isRecord(value) || typeof value.rule !== "string" || !Array.isArray(value.stageIds)) {
      return null;
    }
    return { rule: value.rule, stages: value.stageIds };
  }
  function parsePublicRotation(value) {
    if (!isRecord(value) || !isRecord(value.modes)) return null;
    const Regular = parsePublicMode(value.modes.regular);
    const Gachi = parsePublicMode(value.modes.ranked);
    if (!Regular || !Gachi) return null;

    const rotation = {
      phaseId: value.id,
      startTime: value.startsAt,
      endTime: value.endsAt,
      Regular,
      Gachi
    };
    return isSplatoonRotation(rotation) ? rotation : null;
  }
  function parsePublicRotationList(value) {
    if (!isRecord(value) || value.game !== "splatoon-1" || !Array.isArray(value.schedules)) {
      return null;
    }
    const rotations = value.schedules.map(parsePublicRotation);
    return rotations.every(Boolean) && isSplatoonRotationList(rotations)
      ? rotations
      : null;
  }
  function getSplatoonErrorMessage(value) {
    if (!isRecord(value)) return t("splatoonOneUnavailable");
    if (value.error === "rotations_unavailable") {
      return t("splatoonOneUnavailable");
    }
    if (typeof value.message === "string" && value.message.trim()) {
      return value.message.trim();
    }
    return t("splatoonOneUnavailable");
  }
  const rotations = ref([]);
  const now = ref(Date.now());
  const isLoading = ref(true);
  const error = ref("");
  const currentRotation = computed(
    () => rotations.value.find((rotation) => {
      const start = Date.parse(rotation.startTime);
      const end = Date.parse(rotation.endTime);
      return start <= now.value && now.value < end;
    }) ?? null
  );
  const nextRotation = computed(
    () => rotations.value.find(
      (rotation) => Date.parse(rotation.startTime) > now.value
    ) ?? null
  );
  const countdownTarget = computed(() => {
    if (currentRotation.value) return Date.parse(currentRotation.value.endTime);
    if (nextRotation.value) return Date.parse(nextRotation.value.startTime);
    return null;
  });
  const countdownLabel = computed(
    () => currentRotation.value ? t("rotationEndsIn") : t("nextRotationStartsIn")
  );
  const countdown = computed(() => {
    if (countdownTarget.value === null) return null;
    const totalSeconds = Math.max(
      0,
      Math.ceil((countdownTarget.value - now.value) / 1e3)
    );
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor(totalSeconds % 3600 / 60);
    const seconds = totalSeconds % 60;
    return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
  });
  let clockInterval;
  let rotationTimeout;
  let requestId = 0;
  function getDisplayStages(stageIds) {
    return stageIds.map(getSplatoonOneStage);
  }
  function formatTime(value) {
    return new Intl.DateTimeFormat(locale.value === "ja" ? "ja-JP" : "en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit"
    }).format(new Date(value));
  }
  function formatRange(rotation) {
    return `${formatTime(rotation.startTime)} \u2013 ${formatTime(rotation.endTime)}`;
  }
  function useFallbackImage(event) {
    if (event.currentTarget instanceof HTMLImageElement) {
      event.currentTarget.onerror = null;
      event.currentTarget.src = UNKNOWN_STAGE_IMAGE;
    }
  }
  function scheduleRotationRefresh() {
    if (rotationTimeout !== void 0) window.clearTimeout(rotationTimeout);
    const target = currentRotation.value
      ? Date.parse(currentRotation.value.endTime)
      : nextRotation.value
        ? Date.parse(nextRotation.value.startTime)
        : null;
    if (target === null || target <= Date.now()) return;

    rotationTimeout = window.setTimeout(() => {
      now.value = Date.now();
      void loadRotations(true);
    }, target - Date.now());
  }
  async function loadRotations(refresh = false) {
    const currentRequestId = ++requestId;
    error.value = "";
    try {
      const bundle = await getSplatoonRotationBundle(refresh);
      if (!isRecord(bundle) || !isRecord(bundle.one)) {
        throw new Error(t("splatoonOneIncomplete"));
      }
      if (bundle.one.status !== 200) {
        throw new Error(getSplatoonErrorMessage(bundle.one.data));
      }
      const parsedRotations = parsePublicRotationList(bundle.one.data);
      if (!parsedRotations) {
        throw new Error(t("splatoonOneIncomplete"));
      }
      if (currentRequestId !== requestId) return;
      rotations.value = parsedRotations;
      scheduleRotationRefresh();
    } catch (reason) {
      if (currentRequestId === requestId) {
        error.value = reason instanceof Error ? reason.message : t("splatoonOneLoadError");
      }
    } finally {
      if (currentRequestId === requestId) isLoading.value = false;
    }
  }
  onMounted(() => {
    clockInterval = window.setInterval(() => {
      now.value = Date.now();
    }, 1e3);
    void loadRotations();
  });
  onUnmounted(() => {
    requestId += 1;
    if (clockInterval !== void 0) window.clearInterval(clockInterval);
    if (rotationTimeout !== void 0) window.clearTimeout(rotationTimeout);
  });
  return {
    locale,
    t,
    RULE_NAMES,
    MODES,
    rotations,
    now,
    isLoading,
    error,
    currentRotation,
    nextRotation,
    countdownTarget,
    countdownLabel,
    countdown,
    getDisplayStages,
    formatTime,
    formatRange,
    useFallbackImage,
    loadRotations
  };
}
export {
  useSplatoonRotations
};
