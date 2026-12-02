<script lang="ts" src="./App.ts"></script>

<template>
  <div class="page">
    <ScreenBackground />
    <div class="weather-site">
      <SiteHeader
        :profile="gravatarProfile"
        :is-loading="isLoadingProfile"
        :snowfall-enabled="snowfallEnabled"
        @toggle-snowfall="toggleSnowfall"
      />

      <template v-if="isNotFound">
        <main class="content">
          <NotFoundPage />
        </main>
      </template>
      <template v-else>
        <SiteTicker />
        <SiteNavigation />
        <main class="content">
          <GroupWallMessages v-if="isGroupWallMessages" />
          <template v-else>
            <ChristmasCountdown />
            <CozyCorner />
            <ProfileHero
              :profile="gravatarProfile"
              :is-loading="isLoadingProfile"
              :error="profileError"
            />
            <Guestbook />
            <SplatoonRotations />
            <SplatoonTwoRotations />
            <WeatherSection
              :locations="locations"
              :selected-location-id="selectedLocation.id"
              :error="error"
              :is-loading="isLoading"
              :forecast="forecast"
              :regional-error="regionalError"
              :regional-dates="regionalDates"
              :regional-forecasts="regionalForecasts"
              :selected-regional-day="selectedRegionalDay"
              :is-loading-regional="isLoadingRegional"
              :location-label="locationLabel"
              :current-weather="currentWeather"
              :format-date="formatDate"
              :format-day="formatDay"
              :format-weekday="formatWeekday"
              :daily-weather="dailyWeather"
              :weekend-class="weekendClass"
              @choose-location="chooseLocation"
              @select-day="selectRegionalDay"
            />
          </template>
        </main>
      </template>
    </div>
    <div v-if="snowfallEnabled" class="snowfall" aria-hidden="true"></div>
  </div>
</template>
