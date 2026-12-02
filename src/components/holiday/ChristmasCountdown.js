import { defineComponent, onMounted, onUnmounted, ref } from "vue";
import { useLocale } from "../../locales";

export function getChristmasCountdown(now) {
  const isChristmasDay = now.getMonth() === 11 && now.getDate() === 25;
  if (isChristmasDay) {
    return { isChristmasDay: true, days: 0, hours: "00", minutes: "00" };
  }

  const christmasThisYear = new Date(now.getFullYear(), 11, 25);
  const target =
    now < christmasThisYear
      ? christmasThisYear
      : new Date(now.getFullYear() + 1, 11, 25);
  const totalMinutes = Math.max(
    0,
    Math.floor((target.getTime() - now.getTime()) / 60_000),
  );
  const hours = Math.floor(totalMinutes / 60) % 24;

  return {
    isChristmasDay: false,
    days: Math.floor(totalMinutes / 1_440),
    hours: String(hours).padStart(2, "0"),
    minutes: String(totalMinutes % 60).padStart(2, "0"),
  };
}

export default defineComponent({
  setup() {
    const { t } = useLocale();
    const countdown = ref(getChristmasCountdown(new Date()));
    let updateInterval;

    onMounted(() => {
      updateInterval = window.setInterval(() => {
        countdown.value = getChristmasCountdown(new Date());
      }, 60_000);
    });

    onUnmounted(() => {
      if (updateInterval !== undefined) window.clearInterval(updateInterval);
    });

    return { countdown, t };
  },
});
