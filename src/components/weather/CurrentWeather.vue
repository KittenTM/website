<script setup lang="ts">
import WeatherIcon from "./WeatherIcon.vue";
import { useCurrentWeather } from "./CurrentWeather.js";
import type { ForecastResponse } from "../../types/weather";
import type { WeatherDescription } from "../../weather/description";

defineProps<{
  forecast: ForecastResponse | null;
  selectedDay: number;
  locationLabel: string;
  currentWeather: WeatherDescription;
  isLoading: boolean;
  formatDate: (date: string) => string;
}>();
const { t } = useCurrentWeather();
</script>

<template>
  <aside v-if="forecast" class="panel current-panel">
    <div class="panel-heading">
      <div>
        <h2>{{ t("weatherForecast") }}</h2>
        <p>{{ locationLabel }}, {{ t("weatherJapan") }}</p>
      </div>
      <span class="current-time">{{ formatDate(forecast.daily.time[selectedDay]) }}</span>
    </div>

    <div class="current-summary">
      <span class="current-icon">
        <WeatherIcon :type="currentWeather.icon" />
      </span>
      <div class="current-reading">
        <strong>
          {{ forecast.daily.temperature_2m_max[selectedDay] === null ? "--" : Math.round(forecast.daily.temperature_2m_max[selectedDay]) }}°
        </strong>
        <span>{{ currentWeather.label }}</span>
      </div>
    </div>

    <dl class="weather-details">
      <div>
        <dt>{{ t("weatherCurrentHigh") }}</dt>
        <dd>
          {{ forecast.daily.temperature_2m_max[selectedDay] === null ? "--" : Math.round(forecast.daily.temperature_2m_max[selectedDay]) }}°C
        </dd>
      </div>
      <div>
        <dt>{{ t("weatherCurrentLow") }}</dt>
        <dd>
          {{ forecast.daily.temperature_2m_min[selectedDay] === null ? "--" : Math.round(forecast.daily.temperature_2m_min[selectedDay]) }}°C
        </dd>
      </div>
      <div>
        <dt>{{ t("weatherRainChance") }}</dt>
        <dd>
          {{ forecast.daily.precipitation_probability_max[selectedDay] === null ? "--" : forecast.daily.precipitation_probability_max[selectedDay] }}%
        </dd>
      </div>
    </dl>
  </aside>
  <section v-else class="panel current-panel">
    <div class="panel-heading">
      <div>
        <h2>{{ t("weatherForecast") }}</h2>
        <p>{{ locationLabel }}, {{ t("weatherJapan") }}</p>
      </div>
    </div>
    <p class="loading-message">
      {{ isLoading ? t("weatherLoadingLocal") : t("weatherLocalUnavailable") }}
    </p>
  </section>
</template>
