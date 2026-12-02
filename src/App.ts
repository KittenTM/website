import { computed, defineComponent, onMounted, ref, watch } from "vue";
import { useLocale } from "./locales";
import type { LocaleKey } from "./locales/en";
import SiteHeader from "./components/layout/SiteHeader.vue";
import SiteNavigation from "./components/layout/SiteNavigation.vue";
import ScreenBackground from "./components/layout/ScreenBackground.vue";
import SiteTicker from "./components/layout/SiteTicker.vue";
import NotFoundPage from "./components/pages/NotFoundPage.vue";
import GroupWallMessages from "./components/pages/GroupWallMessages.vue";
import ChristmasCountdown from "./components/holiday/ChristmasCountdown.vue";
import CozyCorner from "./components/holiday/CozyCorner.vue";
import ProfileHero from "./components/profile/ProfileHero.vue";
import SplatoonRotations from "./components/splatoon/SplatoonRotations.vue";
import SplatoonTwoRotations from "./components/splatoon/SplatoonTwoRotations.vue";
import Guestbook from "./components/guestbook/Guestbook.vue";
import WeatherSection from "./components/weather/WeatherSection.vue";
import { JAPAN_WEATHER_REGIONS } from "./data/regions";
import { describeWeather } from "./weather/description";
import type {
  DailyForecast,
  ForecastResponse,
  JapanWeatherRegion,
  WeatherLocation,
} from "./types/weather";
import type { WeatherDescription } from "./weather/description";
import type { GravatarAccount, GravatarProfile } from "./types/gravatar";
import { SITE_METADATA } from "./siteMetadata";

const WEATHER_LOCATION_KEYS: Record<string, LocaleKey> = {
  naha: "weatherLocationNaha",
  niigata: "weatherLocationNiigata",
  sapporo: "weatherLocationSapporo",
  kushiro: "weatherLocationKushiro",
  kanazawa: "weatherLocationKanazawa",
  hiroshima: "weatherLocationHiroshima",
  sendai: "weatherLocationSendai",
  fukuoka: "weatherLocationFukuoka",
  kagoshima: "weatherLocationKagoshima",
  kochi: "weatherLocationKochi",
  osaka: "weatherLocationOsaka",
  nagoya: "weatherLocationNagoya",
  tokyo: "weatherLocationTokyo",
};

const SNOWFALL_STORAGE_KEY = "cubexmine:snowfall:v2";

interface RegionalForecastResponse extends ForecastResponse {
  id: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((item) => typeof item === "string")
  );
}

function isNumberArray(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((item) => typeof item === "number" && Number.isFinite(item))
  );
}

function isNullableNumberArray(
  value: unknown,
  expectedLength: number,
): value is (number | null)[] {
  return (
    Array.isArray(value) &&
    value.length === expectedLength &&
    value.every(
      (item) =>
        item === null || (typeof item === "number" && Number.isFinite(item)),
    )
  );
}

function isDailyForecast(value: unknown): value is DailyForecast {
  if (!isRecord(value) || !("time" in value) || !isStringArray(value.time)) {
    return false;
  }

  const { time } = value;
  return (
    "weather_code" in value &&
    isNumberArray(value.weather_code) &&
    value.weather_code.length === time.length &&
    "temperature_2m_max" in value &&
    isNullableNumberArray(value.temperature_2m_max, time.length) &&
    "temperature_2m_min" in value &&
    isNullableNumberArray(value.temperature_2m_min, time.length) &&
    "precipitation_probability_max" in value &&
    isNullableNumberArray(value.precipitation_probability_max, time.length)
  );
}

function isForecastResponse(value: unknown): value is ForecastResponse {
  return isRecord(value) && "daily" in value && isDailyForecast(value.daily);
}

function isGravatarAccount(value: unknown): value is GravatarAccount {
  return (
    isRecord(value) &&
    typeof value.display === "string" &&
    typeof value.name === "string" &&
    typeof value.shortname === "string" &&
    isHttpsUrl(value.url)
  );
}

function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function isNullableString(value: unknown): value is string | null {
  return typeof value === "string" || value === null;
}

function isGravatarProfile(value: unknown): value is GravatarProfile {
  return (
    isRecord(value) &&
    typeof value.displayName === "string" &&
    isHttpsUrl(value.profileUrl) &&
    isHttpsUrl(value.avatarUrl) &&
    isNullableString(value.aboutMe) &&
    isNullableString(value.currentLocation) &&
    isNullableString(value.pronouns) &&
    Array.isArray(value.accounts) &&
    value.accounts.every(isGravatarAccount)
  );
}

function isRegionalForecastResponse(
  value: unknown,
): value is RegionalForecastResponse[] {
  return (
    Array.isArray(value) &&
    value.length === JAPAN_WEATHER_REGIONS.length &&
    value.every(
      (item, index) =>
        isRecord(item) &&
        item.id === JAPAN_WEATHER_REGIONS[index].id &&
        isForecastResponse(item),
    )
  );
}

function getApiError(
  value: unknown,
  fallback: string,
  translate: (key: LocaleKey) => string,
): string {
  if (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof value.error === "string"
  ) {
    const apiErrorKeys: Record<string, LocaleKey> = {
      "The Japan Meteorological Agency forecast is unavailable.":
        "weatherForecastUnavailable",
      "JMA returned incomplete forecast data.": "weatherForecastIncomplete",
      "Choose a supported Japanese forecast location.":
        "weatherUnsupportedLocation",
      "The Gravatar profile is not configured.": "gravatarLoadError",
      "The Gravatar profile is unavailable.": "gravatarLoadError",
      "Gravatar returned incomplete profile data.": "gravatarIncomplete",
    };
    const key = apiErrorKeys[value.error];
    if (key) return translate(key);
    return value.error;
  }
  return fallback;
}

export default defineComponent({
  components: {
    ProfileHero,
    ScreenBackground,
    SiteHeader,
    SiteTicker,
    ChristmasCountdown,
    CozyCorner,
    NotFoundPage,
    GroupWallMessages,
    SiteNavigation,
    SplatoonRotations,
    SplatoonTwoRotations,
    Guestbook,
    WeatherSection,
  },
  setup() {
    const { locale, t } = useLocale();
    const snowfallEnabled = ref(true);
    try {
      snowfallEnabled.value =
        window.localStorage.getItem(SNOWFALL_STORAGE_KEY) !== "false";
    } catch (error) {
      console.warn("Unable to read the snowfall preference.", error);
    }

    function toggleSnowfall(): void {
      snowfallEnabled.value = !snowfallEnabled.value;
      try {
        window.localStorage.setItem(
          SNOWFALL_STORAGE_KEY,
          String(snowfallEnabled.value),
        );
      } catch (error) {
        console.warn("Unable to save the snowfall preference.", error);
      }
    }

    const isHomePage =
      window.location.pathname === "/" ||
      window.location.pathname === "/index.html";
    const isGroupWallMessages =
      window.location.pathname === "/group-wall/messages";
    const isNotFound = !isHomePage && !isGroupWallMessages;
    function updateDocumentTitle(): void {
      document.title = isGroupWallMessages
        ? t("groupWallArchiveTitle")
        : isNotFound
          ? t("notFoundDocumentTitle")
          : SITE_METADATA.title;
    }
    updateDocumentTitle();
    watch(locale, updateDocumentTitle);

    const defaultLocation = JAPAN_WEATHER_REGIONS.find(
      (region) => region.id === "tokyo",
    );
    if (!defaultLocation) {
      throw new Error(t("weatherLocationMissing"));
    }

    const selectedLocation = ref<WeatherLocation>(defaultLocation);
    const forecast = ref<ForecastResponse | null>(null);
    const regionalForecastData = ref<RegionalForecastResponse[]>([]);
    const selectedRegionalDay = ref(0);
    const regionalDates = computed(
      () => regionalForecastData.value[0]?.daily.time ?? [],
    );
    const regionalForecasts = computed<JapanWeatherRegion[]>(() =>
      JAPAN_WEATHER_REGIONS.map((region, index) => {
        const daily = regionalForecastData.value[index]?.daily;
        const day = selectedRegionalDay.value;
        return {
          ...region,
          weatherCode: daily?.weather_code[day] ?? null,
          high: daily?.temperature_2m_max[day] ?? null,
          low: daily?.temperature_2m_min[day] ?? null,
          rainProbability: daily?.precipitation_probability_max[day] ?? null,
        };
      }),
    );
    const gravatarProfile = ref<GravatarProfile | null>(null);
    const isLoadingProfile = ref(true);
    const profileError = ref("");
    const isLoading = ref(true);
    const isLoadingRegional = ref(true);
    const error = ref("");
    const regionalError = ref("");
    let forecastRequest = 0;

    const locationLabel = computed(() => {
      const locationKey = WEATHER_LOCATION_KEYS[selectedLocation.value.id];
      if (locale.value === "ja" && locationKey) return t(locationKey);
      const { name, admin1 } = selectedLocation.value;
      return admin1 && admin1 !== name ? `${name}, ${admin1}` : name;
    });
    const currentWeather = computed(() => {
      if (!forecast.value) {
        return { label: t("weatherLoadingLocal"), icon: "cloudy" as const };
      }
      const code =
        forecast.value.daily.weather_code[selectedRegionalDay.value] ??
        forecast.value.daily.weather_code[0];
      return describeWeather(code);
    });

    async function loadForecast(location: WeatherLocation): Promise<void> {
      const requestId = ++forecastRequest;
      selectedLocation.value = location;
      forecast.value = null;
      isLoading.value = true;
      error.value = "";

      try {
        const response = await fetch(
          `/api/forecast?id=${encodeURIComponent(location.id)}`,
        );
        const result: unknown = await response.json();
        if (!response.ok) {
          throw new Error(
            getApiError(result, t("weatherForecastUnavailable"), t),
          );
        }
        if (!isForecastResponse(result)) {
          throw new Error(t("weatherForecastIncomplete"));
        }
        if (requestId !== forecastRequest) return;
        forecast.value = result;
      } catch (reason) {
        if (requestId === forecastRequest) {
          error.value =
            reason instanceof Error ? reason.message : t("weatherLoadError");
        }
      } finally {
        if (requestId === forecastRequest) isLoading.value = false;
      }
    }

    async function loadRegionalForecast(): Promise<void> {
      isLoadingRegional.value = true;
      regionalError.value = "";

      try {
        const response = await fetch("/api/regional");
        const result: unknown = await response.json();
        if (!response.ok) {
          throw new Error(
            getApiError(result, t("weatherRegionalUnavailableError"), t),
          );
        }
        if (!isRegionalForecastResponse(result)) {
          throw new Error(t("weatherRegionalIncomplete"));
        }

        regionalForecastData.value = result;
        selectedRegionalDay.value = Math.min(
          selectedRegionalDay.value,
          result[0].daily.time.length - 1,
        );

        if (!forecast.value) {
          const selectedForecast = result.find(
            (item) => item.id === selectedLocation.value.id,
          );
          if (selectedForecast) {
            forecast.value = selectedForecast;
            isLoading.value = false;
            error.value = "";
          }
        }
      } catch (reason) {
        regionalError.value =
          reason instanceof Error
            ? reason.message
            : t("weatherRegionalLoadError");
      } finally {
        isLoadingRegional.value = false;
      }
    }

    function chooseLocation(location: WeatherLocation): void {
      selectedLocation.value = location;

      const regionalForecast = regionalForecastData.value.find(
        (item) => item.id === location.id,
      );
      if (regionalForecast) {
        forecastRequest += 1;
        forecast.value = regionalForecast;
        isLoading.value = false;
        error.value = "";
        return;
      }

      void loadForecast(location);
    }

    function selectRegionalDay(index: number): void {
      selectedRegionalDay.value = index;
    }

    function formatDay(date: string, index: number): string {
      if (index === 0) return t("weatherToday");
      if (index === 1) return t("weatherTomorrow");
      const dateLocale = locale.value === "ja" ? "ja-JP" : "en-US";
      return new Date(`${date}T12:00:00+09:00`).toLocaleDateString(dateLocale, {
        weekday: "short",
        timeZone: "Asia/Tokyo",
      });
    }

    function formatDate(date: string): string {
      const dateLocale = locale.value === "ja" ? "ja-JP" : "en-US";
      return new Date(`${date}T12:00:00+09:00`).toLocaleDateString(dateLocale, {
        month: "short",
        day: "numeric",
        timeZone: "Asia/Tokyo",
      });
    }

    function formatWeekday(date: string): string {
      const dateLocale = locale.value === "ja" ? "ja-JP" : "en-US";
      return new Date(`${date}T12:00:00+09:00`).toLocaleDateString(dateLocale, {
        weekday: "short",
        timeZone: "Asia/Tokyo",
      });
    }

    function weekendClass(date: string): string {
      const weekday = new Date(`${date}T12:00:00+09:00`).getDay();
      if (weekday === 0) return "sunday";
      if (weekday === 6) return "saturday";
      return "";
    }

    function dailyWeather(code: number): WeatherDescription {
      return describeWeather(code);
    }

    async function loadGravatarProfile(): Promise<void> {
      try {
        const response = await fetch("/api/gravatar");
        const result: unknown = await response.json();
        if (!response.ok) {
          throw new Error(getApiError(result, t("gravatarLoadError"), t));
        }
        if (!isGravatarProfile(result)) {
          throw new Error(t("gravatarIncomplete"));
        }

        gravatarProfile.value = result;
        if (isHomePage) document.title = SITE_METADATA.title;
      } catch (reason) {
        const message = reason instanceof Error ? reason.message : "";
        profileError.value =
          message === t("gravatarLoadError") ||
          message === t("gravatarIncomplete")
            ? message
            : t("gravatarRequestError");
      } finally {
        isLoadingProfile.value = false;
      }
    }

    onMounted(() => {
      void loadGravatarProfile();
      if (isHomePage) {
        if ("requestIdleCallback" in window) {
          window.requestIdleCallback(() => void loadRegionalForecast(), {
            timeout: 1200,
          });
        } else {
          window.setTimeout(() => void loadRegionalForecast(), 250);
        }
      }
    });

    return {
      currentWeather,
      dailyWeather,
      error,
      isNotFound,
      isGroupWallMessages,
      gravatarProfile,
      formatDate,
      formatDay,
      formatWeekday,
      forecast,
      profileError,
      isLoading,
      isLoadingProfile,
      isLoadingRegional,
      locationLabel,
      locations: JAPAN_WEATHER_REGIONS,
      snowfallEnabled,
      regionalDates,
      regionalError,
      regionalForecasts,
      selectRegionalDay,
      selectedRegionalDay,
      selectedLocation,
      chooseLocation,
      toggleSnowfall,
      weekendClass,
    };
  },
});
