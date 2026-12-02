import { useLocale } from "../../locales";
import { describeWeather } from "../../weather/description";
function useJapanMap() {
  return { ...useLocale(), describeWeather };
}
export {
  useJapanMap
};
