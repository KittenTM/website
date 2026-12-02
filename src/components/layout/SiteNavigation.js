import { useLocale } from "../../locales";
function useSiteNavigation() {
  const { t } = useLocale();
  const homePrefix =
    window.location.pathname === "/" ||
    window.location.pathname === "/index.html"
      ? ""
      : "/";
  return { t, homePrefix };
}
export {
  useSiteNavigation
};
