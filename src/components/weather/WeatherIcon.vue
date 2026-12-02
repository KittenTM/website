<script setup lang="ts">
import type { WeatherIconType } from "../../types/weather";

defineProps<{ type: WeatherIconType }>();
</script>

<template>
  <img
    class="weather-icon-svg"
    :src="`/icons/weather/${type}.svg`"
    alt=""
    aria-hidden="true"
  >
</template>
