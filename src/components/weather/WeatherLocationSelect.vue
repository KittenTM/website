<script setup lang="ts">
import { useWeatherLocationSelect } from "./WeatherLocationSelect.js";
import type { WeatherLocation } from "../../types/weather";

const props = defineProps<{
  locations: WeatherLocation[];
  selectedLocationId: string;
}>();

const emit = defineEmits<{
  "choose-location": [location: WeatherLocation];
}>();

const { locale, t, chooseLocation, getLocationName } =
  useWeatherLocationSelect(props, (location) =>
    emit("choose-location", location)
  );
</script>

<template>
  <div class="location-select">
    <label for="forecast-location">{{ t("weatherForecastCity") }}</label>
    <select
      id="forecast-location"
      :value="selectedLocationId"
      @change="chooseLocation"
    >
      <option
        v-for="location in locations"
        :key="location.id"
        :value="location.id"
      >
        {{ getLocationName(location) }}
      </option>
    </select>
  </div>
</template>
