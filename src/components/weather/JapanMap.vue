<script setup lang="ts">
import WeatherIcon from "./WeatherIcon.vue";
import { useJapanMap } from "./JapanMap.js";
import type { JapanWeatherRegion } from "../../types/weather";

defineProps<{
  regions: JapanWeatherRegion[];
  selectedLocationId: string;
}>();
const { locale, t, describeWeather } = useJapanMap();
</script>

<template>
  <div class="japan-map-canvas">
    <img
      class="japan-map"
      src="/images/japan.webp"
      :alt="t('weatherMapAlt')"
    >
    <article
      v-for="region in regions"
      :key="region.id"
      class="map-weather-card"
      :class="{ 'is-selected': region.id === selectedLocationId }"
      :aria-current="region.id === selectedLocationId ? 'location' : undefined"
      :style="{ left: `${region.x}%`, top: `${region.y}%` }"
    >
      <strong class="map-city">{{ locale === "ja" ? region.city : region.name }}</strong>
      <WeatherIcon
        v-if="region.weatherCode !== null"
        class="map-weather-icon"
        :type="describeWeather(region.weatherCode).icon"
      />
      <span v-else class="map-weather-icon map-loading">···</span>
      <span class="map-temperatures">
        <strong>{{ region.high === null ? "--" : Math.round(region.high) }}°</strong>
        <span>{{ region.low === null ? "--" : Math.round(region.low) }}°</span>
      </span>
      <span class="map-rain">
        {{ region.rainProbability === null ? "--" : region.rainProbability }}%
      </span>
    </article>
  </div>
</template>
