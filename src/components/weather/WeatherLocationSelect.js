import { useLocale } from "../../locales";
function useWeatherLocationSelect(props, emitChooseLocation) {
  const { locale, t } = useLocale();
  const locationKeys = {
    naha: "weatherLocationNaha",
    niigata: "weatherLocationNiigata",
    sapporo: "weatherLocationSapporo",
    kushiro: "weatherLocationKushiro",
    kanazawa: "weatherLocationKanazawa",
    hiroshima: "weatherLocationHiroshima",
    sendai: "weatherLocationSendai",
    fukuoka: "weatherLocationFukuoka",
    kagoshima: "weatherLocationKagoshima",
    kochi: "weatherLocationKochi",
    osaka: "weatherLocationOsaka",
    nagoya: "weatherLocationNagoya",
    tokyo: "weatherLocationTokyo"
  };
  function chooseLocation(event) {
    if (!(event.currentTarget instanceof HTMLSelectElement)) return;
    const selectedId = event.currentTarget.value;
    const location = props.locations.find(
      (candidate) => candidate.id === selectedId
    );
    if (location) emitChooseLocation(location);
  }
  function getLocationName(location) {
    const key = locationKeys[location.id];
    if (locale.value === "ja" && key) return t(key);
    return location.admin1 !== location.name ? `${location.name}, ${location.admin1}` : location.name;
  }
  return { locale, t, chooseLocation, getLocationName };
}
export {
  useWeatherLocationSelect
};
