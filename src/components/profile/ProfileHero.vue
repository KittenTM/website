<script setup lang="ts">
import SocialLinks from "./SocialLinks.vue";
import { useProfileHero } from "./ProfileHero.js";
import type { GravatarProfile } from "../../types/gravatar";

defineProps<{
  error: string;
  isLoading: boolean;
  profile: GravatarProfile | null;
}>();
const { t } = useProfileHero();
</script>

<template>
  <section id="home" class="profile-hero" :aria-label="t('gravatarProfile')">
    <template v-if="profile">
      <img
        class="profile-avatar"
        :src="profile.avatarUrl"
        :alt="t('profilePictureAlt', { name: profile.displayName })"
        width="84"
        height="84"
        decoding="async"
        fetchpriority="high"
        referrerpolicy="no-referrer"
      >
      <div class="profile-identity">
        <h1 id="profile-name">{{ profile.displayName }}</h1>
        <p v-if="profile.aboutMe" class="profile-bio">{{ profile.aboutMe }}</p>
        <p
          v-if="profile.pronouns || profile.currentLocation"
          class="profile-meta"
        >
          <span v-if="profile.pronouns">{{ profile.pronouns }}</span>
          <span
            v-if="profile.pronouns && profile.currentLocation"
            aria-hidden="true"
          >·</span>
          <span v-if="profile.currentLocation">{{ profile.currentLocation }}</span>
        </p>
        <a
          class="gravatar-source"
          :href="profile.profileUrl"
          target="_blank"
          rel="noreferrer"
        >{{ t("gravatarProfile") }}</a>
      </div>
      <SocialLinks :accounts="profile.accounts" />
    </template>
    <p v-else-if="isLoading" class="profile-status" role="status">
      {{ t("profileLoadingGravatar") }}
    </p>
    <p v-else class="profile-status" role="alert">
      {{ error || t("gravatarUnavailable") }}
    </p>
  </section>
</template>
