import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useLocale } from "../../locales";
import { localizeVisitorLocation } from "../../locales/location";
import { pickDailyObservance } from "../../observances";
function isNavigationTiming(entry) {
  return entry.entryType === "navigation";
}
function getWorkerHtmlDuration() {
  const navigationTiming = performance.getEntriesByType("navigation").find(isNavigationTiming);
  const workerTiming = navigationTiming?.serverTiming.find(
    (timing) => timing.name === "html-response"
  );
  return workerTiming && Number.isFinite(workerTiming.duration) ? workerTiming.duration : null;
}
const OBSERVANCE_KEYS = {
  "New Year's Day": "observanceNewYear",
  "Valentine's Day": "observanceValentines",
  "Global Recycling Day": "observanceRecycling",
  "World Animal Day": "observanceAnimals",
  "World AIDS Day": "observanceAids",
  "International Day for the Abolition of Slavery": "observanceAbolition",
  "International Day of Persons with Disabilities": "observanceDisabilities",
  "World Soil Day": "observanceSoil",
  "Human Rights Day": "observanceHumanRights",
  "Christmas Day": "observanceChristmas"
};
function isRecord(value) {
  return typeof value === "object" && value !== null;
}
function isTickerData(value) {
  return isRecord(value) && "location" in value && (typeof value.location === "string" || value.location === null) && "locationError" in value && (typeof value.locationError === "string" || value.locationError === null) && Array.isArray(value.observances) && value.observances.every((observance) => typeof observance === "string") && "observanceError" in value && (typeof value.observanceError === "string" || value.observanceError === null);
}
function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}
function useSiteTicker() {
  const { locale, t } = useLocale();
  const now = ref(/* @__PURE__ */ new Date());
  const visitorLocation = ref(null);
  const isLoadingLocation = ref(true);
  const htmlServerDurationMs = ref(null);
  const apiObservance = ref(null);
  const locationMessage = computed(() => {
    if (visitorLocation.value) {
      return t("tickerLocation", {
        location: localizeVisitorLocation(visitorLocation.value, locale.value)
      });
    }
    return isLoadingLocation.value ? t("tickerLocationLoading") : t("tickerLocationUnavailable");
  });
  const tickerMessage = computed(() => {
    const hour = now.value.getHours();
    const greetingKey = hour < 12 ? "tickerMorning" : hour < 18 ? "tickerAfternoon" : "tickerEvening";
    const dateLocale = locale.value === "ja" ? "ja-JP" : "en-US";
    const greeting = t(greetingKey);
    const date = new Intl.DateTimeFormat(dateLocale, {
      weekday: "long",
      month: "long",
      day: "numeric"
    }).format(now.value);
    const time = new Intl.DateTimeFormat(dateLocale, {
      hour: "numeric",
      minute: "2-digit"
    }).format(now.value);
    const observance = apiObservance.value ? OBSERVANCE_KEYS[apiObservance.value] ? t(OBSERVANCE_KEYS[apiObservance.value]) : apiObservance.value : null;
    const observanceMessage = observance ? t("tickerObservance", { observance }) : "";
    const renderMessage = htmlServerDurationMs.value === null ? t("tickerServerTimeUnavailable") : t("tickerServerTime", {
      ms: htmlServerDurationMs.value.toFixed(2)
    });
    return `${t("tickerGreeting", { greeting })} ${t("tickerTodayAt", { date, time })}${observanceMessage} ${locationMessage.value} ${renderMessage}`;
  });
  let clockInterval;
  async function loadTickerData() {
    try {
      const cachedLocation = window.sessionStorage.getItem("visitor-location");
      if (cachedLocation?.trim()) visitorLocation.value = cachedLocation;
    } catch (error) {
      console.warn("Could not read the previous visitor location.", error);
    }
    try {
      apiObservance.value = null;
      const date = dateKey(now.value);
      const includeLocation = !visitorLocation.value;
      const response = await fetch(
        `/api/ticker?date=${encodeURIComponent(date)}&includeLocation=${includeLocation}`
      );
      if (!response.ok) {
        throw new Error(`Ticker data request failed with HTTP ${response.status}.`);
      }
      const result = await response.json();
      if (!isTickerData(result)) {
        throw new Error("Ticker data response was invalid.");
      }
      if (result.location) {
        visitorLocation.value = result.location;
        try {
          window.sessionStorage.setItem("visitor-location", result.location);
        } catch (error) {
          console.warn("Could not save the visitor location.", error);
        }
      } else if (result.locationError) {
        console.warn("Approximate location is unavailable:", result.locationError);
      }
      if (result.observanceError) {
        console.error("Could not load today's observances.", result.observanceError);
      } else {
        const storageKey = `daily-observance:${date}`;
        let previousObservance = null;
        try {
          previousObservance = window.sessionStorage.getItem(storageKey);
        } catch (error) {
          console.warn("Could not read the previous daily observance.", error);
        }
        apiObservance.value = pickDailyObservance(
          result.observances,
          previousObservance
        );
        if (apiObservance.value) {
          try {
            window.sessionStorage.setItem(storageKey, apiObservance.value);
          } catch (error) {
            console.warn("Could not save the selected daily observance.", error);
          }
        }
      }
    } catch (error) {
      console.error("Could not load ticker data.", error);
    } finally {
      isLoadingLocation.value = false;
    }
  }
  watch(
    () => dateKey(now.value),
    () => void loadTickerData()
  );
  onMounted(() => {
    htmlServerDurationMs.value = getWorkerHtmlDuration();
    clockInterval = window.setInterval(() => {
      now.value = /* @__PURE__ */ new Date();
    }, 3e4);
    void loadTickerData();
  });
  onUnmounted(() => {
    if (clockInterval !== void 0) window.clearInterval(clockInterval);
  });
  return { t, tickerMessage };
}
export {
  useSiteTicker
};
