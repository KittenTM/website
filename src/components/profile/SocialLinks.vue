<script setup lang="ts">
import { useSocialLinks } from "./SocialLinks.js";
import type { GravatarAccount } from "../../types/gravatar";

const props = defineProps<{ accounts: GravatarAccount[] }>();
const { t, links } = useSocialLinks(props);
</script>

<template>
  <div id="links" class="profile-links">
    <h2>{{ t("findMeOnline") }}</h2>
    <div class="profile-link-list">
      <a
        v-for="link in links"
        :key="link.href"
        :href="link.href"
        target="_blank"
        rel="noreferrer"
      >
        <img
          v-if="link.icon"
          class="social-icon"
          :src="link.icon"
          alt=""
          aria-hidden="true"
          decoding="async"
        >
        <span>{{ link.label }}</span>
      </a>
    </div>
  </div>
</template>
