<script setup lang="ts">
import { useSplatoonTwoRotations } from "./SplatoonTwoRotations.js";

const {
  locale,
  t,
  MODES,
  RULE_NAMES,
  rotations,
  now,
  isLoading,
  error,
  currentRotation,
  nextRotation,
  countdownTarget,
  countdownLabel,
  countdown,
  formatTime,
  getDisplayStages,
  useFallbackImage,
  loadRotations,
} = useSplatoonTwoRotations();
</script>

<template>
  <section
    id="splatoon-two"
    class="splatoon-rotations"
    aria-labelledby="splatoon-two-rotations-title"
  >
    <header class="splatoon-rotations-heading">
      <div>
        <h2 id="splatoon-two-rotations-title">{{ t("splatoonTwoTitle") }}</h2>
      </div>
      <div v-if="countdown" class="splatoon-countdown">
        <span>{{ countdownLabel }}</span>
        <strong>{{ countdown }}</strong>
      </div>
    </header>

    <p v-if="isLoading && rotations.length === 0" class="splatoon-status" role="status">
      {{ t("splatoonTwoLoading") }}
    </p>
    <p v-else-if="error && rotations.length === 0" class="splatoon-refresh-error" role="alert">
      <span class="splatoon-error-icon" aria-hidden="true">!</span>
      <span>{{ error }}</span>
    </p>
    <template v-else>
      <p v-if="error" class="splatoon-refresh-error" role="status">
        <span class="splatoon-error-icon" aria-hidden="true">!</span>
        <span>{{ t("couldNotRefresh", { error }) }}</span>
      </p>
      <div class="splatoon-rotation-grid">
        <article
          class="splatoon-rotation-card splatoon-rotation-card--current"
          :class="{ 'splatoon-rotation-card--empty': !currentRotation }"
        >
          <template v-if="currentRotation">
            <header class="splatoon-rotation-card-heading">
              <div>
                <span class="splatoon-rotation-label">{{ t("currentRotation") }}</span>
                <h3>{{ t("nowPlaying") }}</h3>
              </div>
              <time :datetime="currentRotation.endTime">
                {{ t("rotationEndsAt", { time: formatTime(currentRotation.endTime) }) }}
              </time>
            </header>
            <div class="splatoon-mode-list">
              <section v-for="mode in MODES" :key="mode.key" class="splatoon-mode">
                <h4>
                  <img class="splatoon-mode-logo" :src="mode.logo" :alt="t(mode.altKey)">
                  <span v-if="currentRotation[mode.key].rule !== 'Paint'">
                    {{ t(RULE_NAMES[currentRotation[mode.key].rule]) }}
                  </span>
                </h4>
                <div class="splatoon-stage-list">
                  <a
                    v-for="stage in getDisplayStages(currentRotation[mode.key].stages)"
                    :key="stage.id"
                    class="splatoon-stage"
                    :href="stage.wikiUrl ?? stage.imageUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    :aria-label="
                      stage.wikiUrl
                        ? t('stageWikiLink', { stage: stage.name })
                        : t('stageImageLink', { stage: stage.name })
                    "
                    :title="
                      stage.wikiUrl
                        ? t('stageWikiLink', { stage: stage.name })
                        : stage.name
                    "
                  >
                    <img
                      :src="stage.imageUrl"
                      alt=""
                      width="160"
                      height="90"
                      loading="lazy"
                      decoding="async"
                      @error="useFallbackImage"
                    >
                    <span>{{ stage.name }}</span>
                  </a>
                </div>
              </section>
            </div>
          </template>
          <template v-else>
            <span class="splatoon-rotation-label">{{ t("currentRotation") }}</span>
            <h3>{{ t("noActiveRotation") }}</h3>
            <p>
              {{ t("noActiveRotationDetails") }}
            </p>
          </template>
        </article>

        <article
          class="splatoon-rotation-card splatoon-rotation-card--next"
          :class="{ 'splatoon-rotation-card--empty': !nextRotation }"
        >
          <template v-if="nextRotation">
            <header class="splatoon-rotation-card-heading">
              <div>
                <span class="splatoon-rotation-label">{{ t("upNext") }}</span>
                <h3>{{ t("nextRotation") }}</h3>
              </div>
              <time :datetime="nextRotation.startTime">
                {{ t("rotationStartsAt", { time: formatTime(nextRotation.startTime) }) }}
              </time>
            </header>
            <div class="splatoon-mode-list">
              <section v-for="mode in MODES" :key="mode.key" class="splatoon-mode">
                <h4>
                  <img class="splatoon-mode-logo" :src="mode.logo" :alt="t(mode.altKey)">
                  <span v-if="nextRotation[mode.key].rule !== 'Paint'">
                    {{ t(RULE_NAMES[nextRotation[mode.key].rule]) }}
                  </span>
                </h4>
                <div class="splatoon-stage-list">
                  <a
                    v-for="stage in getDisplayStages(nextRotation[mode.key].stages)"
                    :key="stage.id"
                    class="splatoon-stage"
                    :href="stage.wikiUrl ?? stage.imageUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    :aria-label="
                      stage.wikiUrl
                        ? t('stageWikiLink', { stage: stage.name })
                        : t('stageImageLink', { stage: stage.name })
                    "
                    :title="
                      stage.wikiUrl
                        ? t('stageWikiLink', { stage: stage.name })
                        : stage.name
                    "
                  >
                    <img
                      :src="stage.imageUrl"
                      alt=""
                      width="160"
                      height="90"
                      loading="lazy"
                      decoding="async"
                      @error="useFallbackImage"
                    >
                    <span>{{ stage.name }}</span>
                  </a>
                </div>
              </section>
            </div>
          </template>
          <template v-else>
            <span class="splatoon-rotation-label">{{ t("upNext") }}</span>
            <h3>{{ t("noUpcomingRotation") }}</h3>
            <p>
              {{ t("noUpcomingRotationDetails") }}
            </p>
          </template>
        </article>
      </div>
    </template>

    <p class="splatoon-attribution">
      {{ t("rotationDataFrom") }}
      <a
        href="https://splatoon.oatmealdome.me/two/versus"
        target="_blank"
        rel="noreferrer"
      >OatmealDome</a>.
    </p>
  </section>
</template>
