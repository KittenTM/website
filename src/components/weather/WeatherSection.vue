<script setup lang="ts">
import CurrentWeather from "./CurrentWeather.vue";
import ForecastMessages from "./ForecastMessages.vue";
import RegionalForecast from "./RegionalForecast.vue";
import WeatherAttribution from "./WeatherAttribution.vue";
import WeatherLocationSelect from "./WeatherLocationSelect.vue";
import WeeklyForecast from "./WeeklyForecast.vue";
import { useWeatherSection } from "./WeatherSection.js";
import type {
  ForecastResponse,
  JapanWeatherRegion,
  WeatherLocation,
} from "../../types/weather";
import type { WeatherDescription } from "../../weather/description";

defineProps<{
  locations: WeatherLocation[];
  selectedLocationId: string;
  error: string;
  isLoading: boolean;
  forecast: ForecastResponse | null;
  regionalError: string;
  regionalDates: string[];
  regionalForecasts: JapanWeatherRegion[];
  selectedRegionalDay: number;
  isLoadingRegional: boolean;
  locationLabel: string;
  currentWeather: WeatherDescription;
  formatDate: (date: string) => string;
  formatDay: (date: string, index: number) => string;
  formatWeekday: (date: string) => string;
  dailyWeather: (code: number) => WeatherDescription;
  weekendClass: (date: string) => string;
}>();
const { t } = useWeatherSection();

const emit = defineEmits<{
  "choose-location": [location: WeatherLocation];
  "select-day": [index: number];
}>();
</script>

<template>
  <section id="weather" class="weather-section" aria-labelledby="weather-title">
    <div class="weather-section-heading">
      <div>
        <h2 id="weather-title">{{ t("weatherTitle") }}</h2>
      </div>
      <WeatherLocationSelect
        :locations="locations"
        :selected-location-id="selectedLocationId"
        @choose-location="emit('choose-location', $event)"
      />
    </div>

    <ForecastMessages
      :error="error"
      :is-loading="isLoading"
      :has-forecast="Boolean(forecast)"
      :regional-error="regionalError"
    />

    <div class="forecast-layout">
      <RegionalForecast
        :dates="regionalDates"
        :forecasts="regionalForecasts"
        :selected-location-id="selectedLocationId"
        :is-loading="isLoadingRegional"
        :regional-error="regionalError"
        :selected-day="selectedRegionalDay"
        :format-date="formatDate"
        :format-weekday="formatWeekday"
        :weekend-class="weekendClass"
        @select-day="emit('select-day', $event)"
      />
      <div class="sidebar">
        <CurrentWeather
          :forecast="forecast"
          :selected-day="selectedRegionalDay"
          :location-label="locationLabel"
          :current-weather="currentWeather"
          :is-loading="isLoading"
          :format-date="formatDate"
        />
      </div>
    </div>

    <WeeklyForecast
      v-if="forecast"
      :forecast="forecast"
      :location-label="locationLabel"
      :format-date="formatDate"
      :format-day="formatDay"
      :daily-weather="dailyWeather"
    />
    <WeatherAttribution />
  </section>
</template>
