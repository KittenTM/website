import { useLocale } from "../../locales";
function useSiteHeader() {
  const { locale, setLocale, t } = useLocale();
  function changeLocale(event) {
    if (!(event.currentTarget instanceof HTMLSelectElement)) return;
    const nextLocale = event.currentTarget.value;
    if (nextLocale === "en" || nextLocale === "ja") setLocale(nextLocale);
  }
  return { locale, t, changeLocale };
}
export {
  useSiteHeader
};
