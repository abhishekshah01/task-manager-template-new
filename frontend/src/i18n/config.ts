/**
 * i18n setup — language registration and detection config.
 *
 * AGENT CONVERSION GUIDE:
 * - The locale JSON files (en.json, es.json, etc.) contain ALL user-facing text.
 *   When converting domains, update the JSON files — not this config file.
 * - To add/remove a language: add/remove the import, the resources entry,
 *   the supportedLngs entry, AND the availableLanguages entry below.
 * - fallbackLng "en" means English is always the safety net.
 * - Detection order: localStorage first (remembers user choice), then browser lang.
 */
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

// -- Each import maps to a locale JSON file in ./locales/ --
import en from "./locales/en.json";
import es from "./locales/es.json";
import fr from "./locales/fr.json";
import de from "./locales/de.json";
import zh from "./locales/zh.json";

// -- Register each locale under its language code --
const resources = {
  en: { translation: en },
  es: { translation: es },
  fr: { translation: fr },
  de: { translation: de },
  zh: { translation: zh },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: "en",
    supportedLngs: ["en", "es", "fr", "de", "zh"], // must match resources keys
    interpolation: {
      escapeValue: false, // React already escapes
    },
    detection: {
      order: ["localStorage", "navigator", "htmlTag"],
      caches: ["localStorage"],
      lookupLocalStorage: "i18nextLng",
    },
  });

export default i18n;

// -- Language switcher options: code must match a key in resources above --
export const availableLanguages = [
  { code: "en", label: "English" },
  { code: "es", label: "Espanol" },
  { code: "fr", label: "Francais" },
  { code: "de", label: "Deutsch" },
  { code: "zh", label: "Chinese" },
] as const;
