<script setup lang="ts">
import { useSiteTicker } from "./SiteTicker.js";

const { t, tickerMessage } = useSiteTicker();
</script>

<template>
  <div class="site-ticker" role="region" :aria-label="t('tickerLabel')">
    <div class="site-ticker-track">
      <span class="site-ticker-message">{{ tickerMessage }}</span>
      <span class="site-ticker-message" aria-hidden="true">{{ tickerMessage }}</span>
    </div>
  </div>
  <aside class="christmas-banner" role="note">
    <span aria-hidden="true">❄</span>
    <span>{{ t("holidayGreeting") }}</span>
    <span aria-hidden="true">❄</span>
  </aside>
</template>
