<script setup lang="ts">
import { useWeatherAttribution } from "./WeatherAttribution.js";

const { t } = useWeatherAttribution();
</script>

<template>
  <section id="about" class="about-panel">
    <h2>{{ t("weatherAbout") }}</h2>
    <p>
      {{ t("weatherDataProvided") }}
      <a href="https://www.jma.go.jp/bosai/forecast/" target="_blank" rel="noreferrer">
        {{ t("weatherAgency") }}
      </a>.
    </p>
  </section>
</template>
