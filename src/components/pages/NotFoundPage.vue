<script setup lang="ts">
import { useNotFoundPage } from "./NotFoundPage.js";

const { t, catImageUrl, catImageUnavailable, handleCatImageError } =
  useNotFoundPage();
</script>

<template>
  <section class="not-found-page" aria-labelledby="not-found-title">
    <div class="not-found-card">
      <div class="not-found-illustration">
        <div class="not-found-cat-frame">
          <img
            v-if="catImageUrl"
            class="not-found-cat-image"
            :src="catImageUrl"
            :alt="t('notFoundCatAlt')"
            width="320"
            height="220"
            decoding="async"
            @error="handleCatImageError"
          >
          <p v-else-if="catImageUnavailable" class="not-found-cat-message" role="status">
            {{ t("notFoundCatUnavailable") }}
          </p>
          <p v-else class="not-found-cat-message" role="status">
            {{ t("notFoundCatLoading") }}
          </p>
        </div>
        <img
          class="not-found-question-mark"
          src="/images/404-question-mark.svg"
          alt=""
          aria-hidden="true"
          width="100"
          height="140"
        >
      </div>
      <p class="not-found-attribution">
        {{ t("notFoundAttribution") }}
        <a href="https://thecatapi.com/en" target="_blank" rel="noreferrer">TheCatAPI</a>.
      </p>
      <p class="not-found-code">{{ t("notFoundErrorCode") }} 404</p>
      <h1 id="not-found-title">{{ t("notFoundTitle") }}</h1>
      <p class="not-found-message">
        {{ t("notFoundDescription") }}
      </p>
      <a class="not-found-home" href="/">{{ t("notFoundBackHome") }}</a>
    </div>
  </section>
</template>
