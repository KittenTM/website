<script setup lang="ts">
import { useScreenBackground } from "./ScreenBackground.js";

const { selectedBackground } = useScreenBackground();
</script>

<template>
  <div class="screen-background" aria-hidden="true">
    <img
      class="screen-background__image screen-background__image--left"
      :src="selectedBackground.src"
      :style="{ objectPosition: selectedBackground.leftPosition }"
      alt=""
      decoding="async"
      fetchpriority="low"
    >
    <img
      class="screen-background__image screen-background__image--right"
      :src="selectedBackground.src"
      :style="{ objectPosition: selectedBackground.rightPosition }"
      alt=""
      decoding="async"
      fetchpriority="low"
    >
  </div>
</template>
