import { useLocale } from "../locales";
import type { WeatherIconType } from "../types/weather";

const { t } = useLocale();

export interface WeatherDescription {
  label: string;
  icon: WeatherIconType;
}

export function describeWeather(code: number): WeatherDescription {
  const category = Math.floor(code / 100);

  if (category === 1) {
    return code === 100
      ? { label: t("weatherClear"), icon: "clear" }
      : { label: t("weatherMostlyClear"), icon: "partly-cloudy" };
  }
  if (category === 2) return { label: t("weatherCloudy"), icon: "cloudy" };
  if (category === 3) {
    return code >= 350
      ? { label: t("weatherThunderstorms"), icon: "storm" }
      : { label: t("weatherRain"), icon: "rain" };
  }
  if (category === 4) return { label: t("weatherSnow"), icon: "snow" };
  return { label: t("weatherMixed"), icon: "partly-cloudy" };
}
