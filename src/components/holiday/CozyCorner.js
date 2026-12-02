import {
  computed,
  defineComponent,
  nextTick,
  onUnmounted,
  ref,
} from "vue";
import COZY_CORNER_IDEAS from "../../data/cozyCornerIdeas.json";
import { useLocale } from "../../locales";

const ROLL_ROW_HEIGHT = 34;

export default defineComponent({
  setup() {
    const { locale, t } = useLocale();
    const selectedIdeaIndex = ref(null);
    const rollingCenterIndex = ref(null);
    const rollingDistance = ref(0);
    const isRolling = ref(false);
    const reelOffset = ref(0);
    const reelTransitionDuration = ref(0);
    const reelTransitionEnabled = ref(false);
    const selectedIdea = computed(() => {
      if (selectedIdeaIndex.value === null) return null;
      return COZY_CORNER_IDEAS[selectedIdeaIndex.value][locale.value];
    });
    const rollingIdeas = computed(() => {
      if (rollingCenterIndex.value === null) return [];
      const count = COZY_CORNER_IDEAS.length;
      return Array.from({ length: rollingDistance.value + 3 }, (_, offset) => {
        const index =
          (rollingCenterIndex.value + offset - 1 + count) % count;
        return {
          index,
          text: COZY_CORNER_IDEAS[index][locale.value],
        };
      });
    });
    const statusMessage = computed(
      () => selectedIdea.value || t("cozyCornerInitial"),
    );
    let rollTimeout;
    let finalIndex = null;
    let rollFrame;

    function pickIdea() {
      if (isRolling.value) return;

      const availableIndexes = COZY_CORNER_IDEAS.map((_, index) => index).filter(
        (index) => index !== selectedIdeaIndex.value,
      );
      finalIndex =
        availableIndexes[Math.floor(Math.random() * availableIndexes.length)] ??
        0;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        selectedIdeaIndex.value = finalIndex;
        return;
      }

      const count = COZY_CORNER_IDEAS.length;
      const startIndex =
        selectedIdeaIndex.value ?? Math.floor(Math.random() * count);
      const distance = (finalIndex - startIndex + count) % count;
      rollingDistance.value = distance < 25 ? distance + count : distance;
      const duration = Math.min(3_800, 1_800 + rollingDistance.value * 14);

      rollingCenterIndex.value = startIndex;
      isRolling.value = true;
      reelOffset.value = 0;
      reelTransitionDuration.value = duration;
      reelTransitionEnabled.value = false;
    }

    function startReel() {
      if (!isRolling.value) return;
      nextTick(() => {
        rollFrame = window.requestAnimationFrame(() => {
          rollFrame = undefined;
          if (!isRolling.value) return;
          reelTransitionEnabled.value = true;
          reelOffset.value = rollingDistance.value * ROLL_ROW_HEIGHT;
          rollTimeout = window.setTimeout(
            finishRoll,
            reelTransitionDuration.value + 150,
          );
        });
      });
    }

    function finishRoll(event) {
      if (event?.propertyName && event.propertyName !== "transform") return;
      if (!isRolling.value) return;

      if (rollTimeout !== undefined) window.clearTimeout(rollTimeout);
      selectedIdeaIndex.value = finalIndex;
      rollingCenterIndex.value = null;
      rollingDistance.value = 0;
      reelOffset.value = 0;
      reelTransitionEnabled.value = false;
      isRolling.value = false;
      rollTimeout = undefined;
    }

    onUnmounted(() => {
      if (rollTimeout !== undefined) window.clearTimeout(rollTimeout);
      if (rollFrame !== undefined) window.cancelAnimationFrame(rollFrame);
    });

    return {
      t,
      selectedIdea,
      rollingIdeas,
      statusMessage,
      isRolling,
      reelOffset,
      reelTransitionDuration,
      reelTransitionEnabled,
      finishRoll,
      pickIdea,
      startReel,
    };
  },
});
