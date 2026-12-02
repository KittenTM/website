<script setup lang="ts">
import WeatherIcon from "./WeatherIcon.vue";
import { useWeeklyForecast } from "./WeeklyForecast.js";
import type { ForecastResponse } from "../../types/weather";
import type { WeatherDescription } from "../../weather/description";

defineProps<{
  forecast: ForecastResponse;
  locationLabel: string;
  formatDate: (date: string) => string;
  formatDay: (date: string, index: number) => string;
  dailyWeather: (code: number) => WeatherDescription;
}>();
const { t } = useWeeklyForecast();
</script>

<template>
  <section id="forecast" class="panel weekly-panel">
    <div class="panel-heading">
      <div>
        <h2>{{ t("weatherSevenDay") }}</h2>
        <p>{{ locationLabel }} · {{ t("weatherDailyOutlook") }}</p>
      </div>
      <span class="panel-date">{{ formatDate(forecast.daily.time[0]) }}</span>
    </div>

    <div class="forecast-grid">
      <article
        v-for="(date, index) in forecast.daily.time"
        :key="date"
        class="forecast-day"
        :class="{ 'today-card': index === 0 }"
      >
        <strong class="day-name">{{ formatDay(date, index) }}</strong>
        <span class="day-date">{{ formatDate(date) }}</span>
        <span class="day-icon">
          <WeatherIcon :type="dailyWeather(forecast.daily.weather_code[index]).icon" />
        </span>
        <span class="day-condition">
          {{ dailyWeather(forecast.daily.weather_code[index]).label }}
        </span>
        <span class="day-temperatures">
          <strong>
            {{ forecast.daily.temperature_2m_max[index] === null ? "--" : Math.round(forecast.daily.temperature_2m_max[index]) }}°
          </strong>
          <span>
            {{ forecast.daily.temperature_2m_min[index] === null ? "--" : Math.round(forecast.daily.temperature_2m_min[index]) }}°
          </span>
        </span>
        <span class="rain-chance">
          <WeatherIcon type="rain" class="rain-chance-icon" />
          {{ forecast.daily.precipitation_probability_max[index] === null ? "--" : forecast.daily.precipitation_probability_max[index] }}%
        </span>
      </article>
    </div>

    <p class="temperature-key">
      {{ t("weatherCurrentHigh") }} <span>●</span>
      {{ t("weatherCurrentLow") }} <b>·</b> {{ t("weatherRainProbability") }}
    </p>
  </section>
</template>
