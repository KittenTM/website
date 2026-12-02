<script setup lang="ts">
import { useForecastMessages } from "./ForecastMessages.js";

defineProps<{
  error: string;
  isLoading: boolean;
  hasForecast: boolean;
  regionalError: string;
}>();
const { t } = useForecastMessages();
</script>

<template>
  <p v-if="error" class="message error-message" role="alert">{{ error }}</p>
  <p v-else-if="isLoading && !hasForecast" class="message loading-message" role="status">
    {{ t("weatherLatestLoading") }}
  </p>
  <p v-if="regionalError" class="message error-message" role="alert">
    {{ regionalError }}
  </p>
</template>
