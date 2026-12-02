<script setup lang="ts">
import JapanMap from "./JapanMap.vue";
import { useRegionalForecast } from "./RegionalForecast.js";
import type { JapanWeatherRegion } from "../../types/weather";

defineProps<{
  dates: string[];
  forecasts: JapanWeatherRegion[];
  selectedLocationId: string;
  isLoading: boolean;
  regionalError: string;
  selectedDay: number;
  formatDate: (date: string) => string;
  formatWeekday: (date: string) => string;
  weekendClass: (date: string) => string;
}>();
const { t } = useRegionalForecast();

const emit = defineEmits<{
  "select-day": [index: number];
}>();
</script>

<template>
  <section class="panel map-panel" :aria-busy="isLoading">
    <nav
      v-if="dates.length"
      class="regional-day-tabs"
      :aria-label="t('weatherRegionalDays')"
    >
      <button
        v-for="(date, index) in dates"
        :key="date"
        type="button"
        class="regional-day-tab"
        :class="[weekendClass(date), { 'is-selected': index === selectedDay }]"
        :aria-pressed="index === selectedDay"
        @click="emit('select-day', index)"
      >
        <span class="day-tab-date">{{ formatDate(date) }}</span>
        <span class="day-tab-weekday">{{ formatWeekday(date) }}</span>
      </button>
    </nav>
    <div class="panel-heading">
      <div>
        <h2>{{ t("weatherRegionalTitle") }}</h2>
        <p v-if="!dates.length && regionalError">{{ t("weatherRegionalUnavailable") }}</p>
        <p v-else-if="!dates.length">{{ t("weatherRegionalLoading") }}</p>
      </div>
      <span class="panel-date">
        {{ t("weatherJapan").toUpperCase() }} ·
        {{ dates.length ? formatDate(dates[selectedDay]).toUpperCase() : t("weatherForecast").toUpperCase() }}
      </span>
    </div>
    <div class="map-body">
      <JapanMap
        :regions="forecasts"
        :selected-location-id="selectedLocationId"
      />
      <p class="map-caption">
        <span class="map-legend"></span>
        {{ t("weatherHighLow") }} <b>·</b> {{ t("weatherRainProbability") }}
      </p>
    </div>
  </section>
</template>
