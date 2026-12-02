<script lang="js" src="./CozyCorner.js"></script>

<template>
  <section
    id="cozy-corner"
    class="cozy-corner"
    aria-labelledby="cozy-corner-title"
  >
    <div class="cozy-corner__heading">
      <span class="cozy-corner__badge" aria-hidden="true">
        <img
          class="cozy-corner__badge-icon"
          src="/icons/holiday/star.svg"
          alt=""
          width="24"
          height="24"
        >
      </span>
      <div>
        <h2 id="cozy-corner-title">{{ t("cozyCornerTitle") }}</h2>
        <p>{{ t("cozyCornerSubtitle") }}</p>
      </div>
    </div>

    <div class="cozy-corner__idea">
      <Transition
        name="cozy-reel"
        mode="out-in"
        @after-enter="startReel"
      >
        <div v-if="isRolling" key="rolling" class="cozy-corner__reel" aria-hidden="true">
          <div
            class="cozy-corner__reel-track"
            :class="{ 'cozy-corner__reel-track--moving': reelTransitionEnabled }"
            :style="{
              transform: `translateY(-${reelOffset}px)`,
              transitionDuration: `${reelTransitionDuration}ms`,
            }"
            @transitionend="finishRoll"
          >
            <p
              v-for="idea in rollingIdeas"
              :key="idea.index"
              class="cozy-corner__reel-item"
            >
              <span>{{ idea.text }}</span>
            </p>
          </div>
        </div>
        <p v-else key="rest" class="cozy-corner__idea-text" aria-hidden="true">
          {{ selectedIdea || t("cozyCornerInitial") }}
        </p>
      </Transition>
      <p class="sr-only" role="status" aria-live="polite">{{ statusMessage }}</p>
    </div>

    <button
      class="cozy-corner__button"
      type="button"
      :disabled="isRolling"
      @click="pickIdea"
    >
      <img
        class="cozy-corner__button-icon"
        src="/icons/holiday/star.svg"
        alt=""
        width="14"
        height="14"
      >
      {{ t(isRolling ? "cozyCornerRolling" : "cozyCornerPickButton") }}
    </button>
  </section>
</template>
