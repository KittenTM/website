import { ref, watch } from "vue";
import { en, type LocaleKey, type LocaleMessages } from "./en";
import { ja } from "./ja";

export type LocaleCode = "en" | "ja";

const STORAGE_KEY = "cubexmine:locale";
const messages: Record<LocaleCode, LocaleMessages> = { en, ja };

function isLocaleCode(value: string | null): value is LocaleCode {
  return value === "en" || value === "ja";
}

function getInitialLocale(): LocaleCode {
  if (typeof window !== "undefined") {
    try {
      const savedLocale = window.localStorage.getItem(STORAGE_KEY);
      if (isLocaleCode(savedLocale)) return savedLocale;
    } catch (error) {
      console.warn("Unable to read the saved language preference.", error);
    }

    return window.navigator.language.toLowerCase().startsWith("ja")
      ? "ja"
      : "en";
  }

  return "en";
}

const locale = ref<LocaleCode>(getInitialLocale());

function updateDocumentLocale(value: LocaleCode): void {
  if (typeof document === "undefined") return;

  document.documentElement.lang = value;
}

updateDocumentLocale(locale.value);
watch(locale, updateDocumentLocale);

export function useLocale() {
  function t(
    key: LocaleKey,
    values: Record<string, string | number> = {},
  ): string {
    return messages[locale.value][key].replace(/\{(\w+)\}/g, (placeholder, name: string) => {
      const value = values[name];
      return value === undefined ? placeholder : String(value);
    });
  }

  function setLocale(nextLocale: LocaleCode): void {
    locale.value = nextLocale;
    try {
      window.localStorage.setItem(STORAGE_KEY, nextLocale);
    } catch (error) {
      console.warn("Unable to save the language preference.", error);
    }
  }

  return { locale, setLocale, t };
}
