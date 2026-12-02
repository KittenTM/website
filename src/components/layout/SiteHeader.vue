<script setup lang="ts">
import { useSiteHeader } from "./SiteHeader.js";
import type { GravatarProfile } from "../../types/gravatar";

const props = defineProps<{
  isLoading: boolean;
  profile: GravatarProfile | null;
  snowfallEnabled: boolean;
}>();
const emit = defineEmits<{
  "toggle-snowfall": [];
}>();
const { locale, t, changeLocale } = useSiteHeader();
</script>

<template>
  <header class="masthead">
    <a class="brand" href="/" :aria-label="t('siteHomeLabel')">
      <img
        v-if="props.profile"
        class="brand-avatar"
        :src="props.profile.avatarUrl"
        alt=""
        width="42"
        height="42"
        decoding="async"
        referrerpolicy="no-referrer"
      >
      <span class="brand-copy">
        <strong>{{
          props.profile?.displayName ??
          (props.isLoading ? t("profileLoading") : t("profileUnavailable"))
        }}</strong>
      </span>
    </a>
    <div class="site-header-tools">
      <label class="sr-only" for="site-locale">{{ t("localeLabel") }}</label>
      <select
        id="site-locale"
        class="locale-select"
        :value="locale"
        :aria-label="t('localeLabel')"
        @change="changeLocale"
      >
        <option value="en">{{ t("localeEnglish") }}</option>
        <option value="ja">{{ t("localeJapanese") }}</option>
      </select>
      <button
        class="snowfall-toggle"
        type="button"
        :aria-label="t('snowfallLabel')"
        :aria-pressed="props.snowfallEnabled"
        @click="emit('toggle-snowfall')"
      >
        <span aria-hidden="true">❄</span>
        {{ t("snowfallButton", {
          state: t(props.snowfallEnabled ? "snowfallOn" : "snowfallOff")
        }) }}
      </button>
      <span class="site-version">v1.2 · © 2019 CUBEXMINE</span>
    </div>
  </header>
</template>
