import { onMounted, ref } from "vue";
import { useLocale } from "../../locales";
const RANDOM_CAT_API_URL = "https://api.thecatapi.com/v1/images/search?size=small&mime_types=jpg&limit=1";
function isRecord(value) {
  return typeof value === "object" && value !== null;
}
function useNotFoundPage() {
  const { t } = useLocale();
  const catImageUrl = ref("");
  const catImageUnavailable = ref(false);
  function handleCatImageError() {
    catImageUrl.value = "";
    catImageUnavailable.value = true;
  }
  async function loadRandomCat() {
    try {
      const response = await fetch(RANDOM_CAT_API_URL);
      if (!response.ok) {
        throw new Error(`TheCatAPI returned HTTP ${response.status}.`);
      }
      const result = await response.json();
      const imageUrl = Array.isArray(result) && isRecord(result[0]) ? result[0].url : null;
      if (typeof imageUrl !== "string") {
        throw new Error("TheCatAPI returned no cat image URL.");
      }
      const url = new URL(imageUrl);
      if (url.protocol !== "https:" || !url.hostname.endsWith(".thecatapi.com")) {
        throw new Error("TheCatAPI returned an invalid image URL.");
      }
      catImageUrl.value = url.href;
    } catch (error) {
      console.error("TheCatAPI random cat request failed.", error);
      catImageUnavailable.value = true;
    }
  }
  onMounted(() => {
    void loadRandomCat();
  });
  return { t, catImageUrl, catImageUnavailable, handleCatImageError };
}
export {
  useNotFoundPage
};
