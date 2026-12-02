<script setup lang="ts">
import { useSplatoonRotations } from "./SplatoonRotations.js";

const {
  locale,
  t,
  RULE_NAMES,
  MODES,
  rotations,
  now,
  isLoading,
  error,
  currentRotation,
  nextRotation,
  countdownTarget,
  countdownLabel,
  countdown,
  getDisplayStages,
  formatTime,
  formatRange,
  useFallbackImage,
  loadRotations,
} = useSplatoonRotations();
</script>

<template>
  <section
    id="splatoon-one"
    class="splatoon-rotations"
    aria-labelledby="splatoon-rotations-title"
  >
    <header class="splatoon-rotations-heading">
      <div>
        <h2 id="splatoon-rotations-title">{{ t("splatoonOneTitle") }}</h2>
      </div>
      <div v-if="countdown" class="splatoon-countdown">
        <span>{{ countdownLabel }}</span>
        <strong>{{ countdown }}</strong>
      </div>
      <div v-else-if="error" class="splatoon-countdown">
        <span>{{ t("rotationTimingUnavailable") }}</span>
        <strong>--:--:--</strong>
      </div>
    </header>

    <p v-if="isLoading && rotations.length === 0" class="splatoon-status" role="status">
      {{ t("splatoonOneLoading") }}
    </p>
    <template v-else-if="error && rotations.length === 0">
      <div class="splatoon-rotation-grid splatoon-rotation-grid--error">
        <div class="splatoon-status splatoon-error-alert" role="alert">
          <span class="splatoon-error-icon" aria-hidden="true">!</span>
          <p>{{ error }}</p>
        </div>
      </div>
    </template>
    <template v-else>
      <p v-if="error" class="splatoon-refresh-error" role="status">
        <span class="splatoon-error-icon" aria-hidden="true">!</span>
        <span>{{ t("couldNotRefresh", { error }) }}</span>
      </p>
      <div class="splatoon-rotation-grid">
        <article
          v-if="currentRotation"
          class="splatoon-rotation-card splatoon-rotation-card--current"
        >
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
            <section
              v-for="mode in MODES"
              :key="mode.key"
              class="splatoon-mode"
            >
              <h4>
                <img
                  class="splatoon-mode-logo"
                  :src="mode.logo"
                  :alt="t(mode.logoLabelKey)"
                  width="36"
                  height="32"
                >
                <span v-if="mode.key === 'Gachi'">
                  · {{ t(RULE_NAMES[currentRotation[mode.key].rule]) }}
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
        </article>
        <article
          v-else
          class="splatoon-rotation-card splatoon-rotation-card--current splatoon-rotation-card--empty"
        >
          <span class="splatoon-rotation-label">{{ t("currentRotation") }}</span>
          <h3>{{ t("noActiveRotation") }}</h3>
          <p>{{ t("noActiveRotationDetails") }}</p>
        </article>

        <article
          v-if="nextRotation"
          class="splatoon-rotation-card splatoon-rotation-card--next"
        >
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
            <section
              v-for="mode in MODES"
              :key="mode.key"
              class="splatoon-mode"
            >
              <h4>
                <img
                  class="splatoon-mode-logo"
                  :src="mode.logo"
                  :alt="t(mode.logoLabelKey)"
                  width="36"
                  height="32"
                >
                <span v-if="mode.key === 'Gachi'">
                  · {{ t(RULE_NAMES[nextRotation[mode.key].rule]) }}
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
        </article>
        <article
          v-else
          class="splatoon-rotation-card splatoon-rotation-card--next splatoon-rotation-card--empty"
        >
          <span class="splatoon-rotation-label">{{ t("upNext") }}</span>
          <h3>{{ t("noUpcomingRotation") }}</h3>
          <p>{{ t("noUpcomingRotationDetails") }}</p>
        </article>
      </div>
    </template>

    <p class="splatoon-attribution">
      {{ t("rotationDataFrom") }}
      <a
        href="https://splatoon.oatmealdome.me/one/pretendo/versus"
        target="_blank"
        rel="noreferrer"
      >OatmealDome</a>.
    </p>
  </section>
</template>
