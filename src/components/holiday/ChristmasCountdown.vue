<script lang="js" src="./ChristmasCountdown.js"></script>

<template>
  <section
    id="christmas"
    class="holiday-countdown"
    aria-labelledby="christmas-countdown-title"
  >
    <div class="holiday-countdown__main">
      <div class="holiday-countdown__heading">
        <span class="holiday-countdown__badge" aria-hidden="true">
          <img
            class="holiday-countdown__tree"
            src="/icons/holiday/christmas-tree.svg"
            alt=""
            width="42"
            height="42"
          >
        </span>
        <div>
          <h2 id="christmas-countdown-title">
            {{ t("holidayCountdownTitle") }}
          </h2>
          <p class="holiday-countdown__subtitle">
            {{ t("holidayCountdownSubtitle") }}
          </p>
        </div>
      </div>

      <div
        v-if="countdown.isChristmasDay"
        class="holiday-countdown__today"
        role="status"
      >
        <span aria-hidden="true">🎁</span>
        <div>
          <strong>{{ t("holidayCountdownToday") }}</strong>
          <p>{{ t("holidayCountdownTodayMessage") }}</p>
        </div>
      </div>

      <div
        v-else
        class="holiday-countdown__timer"
        role="timer"
        :aria-label="t('holidayCountdownTimerLabel')"
      >
        <div class="holiday-countdown__unit">
          <strong>{{ countdown.days }}</strong>
          <span>{{ t("holidayCountdownDays") }}</span>
        </div>
        <div class="holiday-countdown__unit">
          <strong>{{ countdown.hours }}</strong>
          <span>{{ t("holidayCountdownHours") }}</span>
        </div>
        <div class="holiday-countdown__unit">
          <strong>{{ countdown.minutes }}</strong>
          <span>{{ t("holidayCountdownMinutes") }}</span>
        </div>
      </div>
    </div>

    <div class="holiday-countdown__footer">
      <img
        class="holiday-countdown__star"
        src="/icons/holiday/star.svg"
        alt=""
        width="14"
        height="14"
      >
      <p>{{ t("holidayCountdownNote") }}</p>
      <img
        class="holiday-countdown__star"
        src="/icons/holiday/star.svg"
        alt=""
        width="14"
        height="14"
      >
    </div>
  </section>
</template>
