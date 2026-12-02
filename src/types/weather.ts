export type WeatherIconType =
  | "clear"
  | "partly-cloudy"
  | "cloudy"
  | "fog"
  | "rain"
  | "snow"
  | "storm"
  | "night";

export interface WeatherLocation {
  id: string;
  name: string;
  admin1: string;
  country: string;
  forecastCode: string;
}

export interface DailyForecast {
  time: string[];
  weather_code: number[];
  temperature_2m_max: (number | null)[];
  temperature_2m_min: (number | null)[];
  precipitation_probability_max: (number | null)[];
}

export interface ForecastResponse {
  daily: DailyForecast;
}

export interface JapanWeatherRegion extends WeatherLocation {
  city: string;
  weatherAreaCode: string;
  precipitationAreaCode?: string;
  temperatureAreaName: string;
  x: number;
  y: number;
  weatherCode: number | null;
  high: number | null;
  low: number | null;
  rainProbability: number | null;
}
