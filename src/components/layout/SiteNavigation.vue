<script setup lang="ts">
import { useSiteNavigation } from "./SiteNavigation.js";

const { t, homePrefix } = useSiteNavigation();
</script>

<template>
  <nav class="main-nav" :aria-label="t('navLabel')">
    <a :href="`${homePrefix}#home`">{{ t("navHome") }}</a>
    <a :href="`${homePrefix}#christmas`">{{ t("navChristmas") }}</a>
    <a :href="`${homePrefix}#cozy-corner`">{{ t("navCozyCorner") }}</a>
    <a :href="`${homePrefix}#links`">{{ t("navLinks") }}</a>
    <a :href="`${homePrefix}#group-wall`">{{ t("navGuestbook") }}</a>
    <a :href="`${homePrefix}#splatoon-one`">{{ t("navSplatoonOne") }}</a>
    <a :href="`${homePrefix}#splatoon-two`">{{ t("navSplatoonTwo") }}</a>
    <a :href="`${homePrefix}#weather`">{{ t("navWeather") }}</a>
  </nav>
</template>
